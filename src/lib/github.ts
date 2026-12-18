import "server-only";
import { site } from "./site";

// These endpoints only require public data. A stale deployment token should
// not take down both the stats panel and the release feed.
export async function githubJson<T>(path: string, useToken = true): Promise<T | null> {
  const headers = { "User-Agent": site.github + "/portfolio" };
  const token = useToken && process.env.GITHUB_TOKEN;
  const signal = AbortSignal.timeout(6000);
  const url = "https://api.github.com/" + path;
  try {
    let res = await fetch(url, { headers: token ? { ...headers, Authorization: "Bearer " + token } : headers, signal });
    if (token && [401, 403, 429].includes(res.status)) res = await fetch(url, { headers, signal });
    if (!res.ok) return null;
    return (await res.json()) as T;
  } catch {
    return null;
  }
}
