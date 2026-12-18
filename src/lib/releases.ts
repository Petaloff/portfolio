import { cacheLife } from "next/cache";
import { githubJson } from "./github";
import { getProjectList } from "./cms";
import { site } from "./site";

export type Release = {
  source: "modrinth" | "github";
  project: string;
  version: string;
  title: string;
  date: string;
  url: string;
  notes: string | null;
  // Minecraft versions and loaders for mods, empty for GitHub releases
  targets: string[];
};

async function getJson<T>(url: string, headers: HeadersInit = {}): Promise<T | null> {
  try {
    const res = await fetch(url, {
      headers: { "User-Agent": `${site.github}/portfolio`, ...headers },
      signal: AbortSignal.timeout(6000),
    });
    return res.ok ? ((await res.json()) as T) : null;
  } catch {
    return null;
  }
}

type ModrinthProject = { id: string; slug: string; title: string; versions: string[] };
type ModrinthVersion = {
  project_id: string;
  name: string;
  version_number: string;
  date_published: string;
  changelog: string | null;
  game_versions: string[];
  loaders: string[];
};
type GithubRepo = { full_name: string; name: string; fork: boolean; pushed_at: string };
type GithubRelease = {
  name: string | null;
  tag_name: string;
  published_at: string;
  html_url: string;
  body: string | null;
  draft: boolean;
};

// Strip markdown down to a short plain-text teaser
function teaser(text: string | null) {
  if (!text) return null;
  const plain = text
    .replace(/```[\s\S]*?```/g, "")
    .replace(/[#>*_`[\]]/g, "")
    .replace(/\(https?:[^)]+\)/g, "")
    .replace(/\s+/g, " ")
    .trim();
  return plain ? (plain.length > 180 ? `${plain.slice(0, 180)}…` : plain) : null;
}

async function modrinthReleases(): Promise<Release[] | null> {
  const projects = await getJson<ModrinthProject[]>(`https://api.modrinth.com/v2/user/${site.modrinth}/projects`);
  if (!projects) return null;
  const ids = projects.flatMap((p) => p.versions).slice(-100);
  if (!ids.length) return [];
  const versions = await getJson<ModrinthVersion[]>(
    `https://api.modrinth.com/v2/versions?ids=${encodeURIComponent(JSON.stringify(ids))}`,
  );
  const byId = new Map(projects.map((p) => [p.id, p]));
  if (!versions) return null;
  return versions.flatMap((v) => {
    const project = byId.get(v.project_id);
    if (!project) return [];
    return [
      {
        source: "modrinth" as const,
        project: project.title,
        version: v.version_number,
        title: v.name,
        date: v.date_published,
        url: `https://modrinth.com/project/${project.slug}/version/${v.version_number}`,
        notes: teaser(v.changelog),
        targets: [...v.loaders, ...v.game_versions.slice(-3)],
      },
    ];
  });
}

// Keep featured repos in the feed even if the user listing fails or a repo
// drops out of the eight most recently pushed projects.
async function githubReleases() {
  const [repos, projects] = await Promise.all([
    githubJson<GithubRepo[]>(`users/${site.github}/repos?per_page=100&sort=pushed`),
    getProjectList(),
  ]);
  const names = new Set<string>();
  const publicNames = new Map((repos ?? []).map((repo) => [repo.full_name.toLowerCase(), repo.name]));
  for (const { repo } of projects) {
    if (repo && /^[\w-]+\/[\w.-]+$/.test(repo) && repo.split("/")[0].toLowerCase() === site.github.toLowerCase())
      names.add(repo.toLowerCase());
  }
  for (const repo of repos ?? []) if (!repo.fork) names.add(repo.full_name.toLowerCase());

  let incomplete = !repos;
  const lists = await Promise.all(
    [...names].slice(0, 8).map(async (name) => {
      const releases = await githubJson<GithubRelease[]>(`repos/${name}/releases?per_page=5`, publicNames.has(name));
      if (!releases) {
        incomplete = true;
        // Last verified public release. Never override a successful (even empty) API response.
        if (name === "petaloff/petasorter")
          return [
            {
              source: "github" as const,
              project: "PetaSorter",
              version: "Beta",
              title: "PetaSorter-1.4.2-BETA",
              date: "2026-10-22T12:16:18Z",
              url: "https://github.com/Petaloff/PetaSorter/releases/tag/Beta",
              notes: null,
              targets: ["Fabric", "26.3"],
            },
          ];
        return [];
      }
      return releases
        .filter((r) => !r.draft)
        .map((r) => ({
          source: "github" as const,
          project: publicNames.get(name) ?? name.split("/")[1],
          version: r.tag_name,
          title: r.name || r.tag_name,
          date: r.published_at,
          url: r.html_url,
          notes: teaser(r.body),
          targets: [],
        }));
    }),
  );
  return { releases: lists.flat(), incomplete };
}

export async function getReleases() {
  "use cache";
  const [mods, github] = await Promise.all([modrinthReleases(), githubReleases()]);
  const incomplete = mods === null || github.incomplete;
  if (incomplete) cacheLife("minutes");
  else cacheLife("hours");
  const releases = [...(mods ?? []), ...github.releases].sort((a, b) => b.date.localeCompare(a.date)).slice(0, 50);
  return { releases, incomplete };
}
