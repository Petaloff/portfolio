import { afterEach, expect, it, vi } from "vitest";
import { publicProject, sorter } from "../content/projects";
import { getMessages } from "@/lib/cms";
import { getReleases } from "@/lib/releases";
import { githubJson } from "@/lib/github";
import ru from "../messages/ru.json";

const { get } = vi.hoisted(() => ({ get: vi.fn() }));
vi.mock("@/lib/redis", () => ({ redis: { get } }));
vi.mock("next/cache", () => ({ cacheLife: vi.fn(), cacheTag: vi.fn() }));

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  get.mockReset();
});

it("uses the real copy for old placeholders without dropping other CMS edits", async () => {
  const saved = {
    "hero.lead": "Soon,Soon,Soon...",
    "about.body": "Soon,Soon...\r\nSoon,Soon...",
    "hero.title": "Kotlin, kotlin, kotlin…",
    "nav.now": "Мои планы",
  };
  get.mockResolvedValue(saved);
  expect(await getMessages("ru")).toMatchObject({ hero: ru.hero, about: ru.about, nav: { now: "Мои планы" } });
  expect(saved["hero.lead"]).toBe("Soon,Soon,Soon...");
});

it("repairs only the retired PetaSorter listing and preserves a later story", () => {
  const old = {
    ...sorter,
    url: "https://modrinth.com/mod/petasorter",
    modrinth: "petasorter",
    story: { ru: "Мой текст", en: "My story" },
  };
  expect(publicProject(old)).toMatchObject({ url: sorter.url, caseStudy: true, story: old.story });
  expect(publicProject({ ...old, repo: "Petaloff/other" }).url).toBe(old.url);
});

it("retries a rejected token anonymously", async () => {
  vi.stubEnv("GITHUB_TOKEN", "test");
  const fetch = vi
    .fn()
    .mockResolvedValueOnce(new Response(null, { status: 401 }))
    .mockResolvedValueOnce(Response.json([]));
  vi.stubGlobal("fetch", fetch);
  expect(await githubJson("users/Petaloff/repos")).toEqual([]);
  expect(fetch.mock.calls[1][1].headers).not.toHaveProperty("Authorization");
});

it("retains a verified public release on API failure", async () => {
  vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new Error("offline")));
  const feed = await getReleases();
  expect(feed.incomplete).toBe(true);
  expect(feed.releases.map((r) => r.title)).toEqual(["PetaSorter-1.4.2-BETA"]);
});

it("does not reinsert a release if its repository reports no releases", async () => {
  vi.stubGlobal("fetch", async () => Response.json([]));
  expect(await getReleases()).toEqual({ incomplete: false, releases: [] });
});

it("finds featured releases when discovery fails, ignoring drafts", async () => {
  vi.stubGlobal("fetch", async (url: string) => {
    if (url.includes("/users/")) return new Response(null, { status: 503 });
    if (url.includes("/petasorter/"))
      return Response.json([
        { draft: true },
        {
          name: "Newest",
          tag_name: "v2",
          published_at: "2026-12-01",
          html_url: "https://github.com/Petaloff/PetaSorter/releases/tag/v2",
        },
      ]);
    return Response.json([]);
  });
  expect((await getReleases()).releases.map((r) => r.title)).toEqual(["Newest"]);
});
