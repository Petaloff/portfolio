import { cacheLife } from "next/cache";
import { githubJson } from "./github";
import { site } from "./site";

async function getJson<T>(url: string, headers: HeadersInit = {}): Promise<T | null> {
  try {
    const res = await fetch(url, {
      headers: { "User-Agent": `${site.github}/portfolio`, ...headers },
      signal: AbortSignal.timeout(5000),
    });
    if (!res.ok) return null;
    return (await res.json()) as T;
  } catch {
    return null;
  }
}

type GithubUser = { public_repos: number; followers: number };
type GithubRepo = { full_name: string; stargazers_count: number; fork: boolean };
type ModrinthProject = { slug: string; downloads: number };

export type LiveStats = {
  repos: number | null;
  followers: number | null;
  stars: number | null;
  downloads: number | null;
  repoStars: Record<string, number>;
  modDownloads: Record<string, number>;
};

// Refreshed at most once an hour; any failed source just shows as missing
export async function getLiveStats(): Promise<LiveStats> {
  "use cache";
  cacheLife("hours");

  const [user, repos, mods] = await Promise.all([
    githubJson<GithubUser>(`users/${site.github}`),
    githubJson<GithubRepo[]>(`users/${site.github}/repos?per_page=100`),
    getJson<ModrinthProject[]>(`https://api.modrinth.com/v2/user/${site.modrinth}/projects`),
  ]);

  const ownRepos = repos?.filter((r) => !r.fork) ?? null;

  return {
    repos: user?.public_repos ?? null,
    followers: user?.followers ?? null,
    stars: ownRepos ? ownRepos.reduce((sum, r) => sum + r.stargazers_count, 0) : null,
    downloads: mods?.length ? mods.reduce((sum, m) => sum + m.downloads, 0) : null,
    repoStars: Object.fromEntries((ownRepos ?? []).map((r) => [r.full_name.toLowerCase(), r.stargazers_count])),
    modDownloads: Object.fromEntries((mods ?? []).map((m) => [m.slug, m.downloads])),
  };
}
