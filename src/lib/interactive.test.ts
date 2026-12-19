import { beforeEach, expect, it, vi } from "vitest";
import { defaults, parseSettings } from "./settings";
import { detectFormat } from "./projectMedia";
import { interact } from "@/app/[locale]/guestbook/actions";
import { threads, type Entry } from "./guestbook";
import { publish, restore } from "./revisions";
import { observations } from "./status";
import { reorderProjects, saveSettings } from "@/app/[locale]/admin/actions";

const { auth, db, tx } = vi.hoisted(() => {
  const tx = {
    set: vi.fn().mockReturnThis(),
    del: vi.fn().mockReturnThis(),
    ltrim: vi.fn().mockReturnThis(),
    lpush: vi.fn().mockReturnThis(),
    hgetall: vi.fn().mockReturnThis(),
    exec: vi.fn(),
  };
  return {
    auth: vi.fn(),
    db: {
      lrange: vi.fn(),
      get: vi.fn(),
      set: vi.fn(),
      mget: vi.fn(),
      hset: vi.fn(),
      hdel: vi.fn(),
      multi: () => tx,
      pipeline: () => tx,
    },
    tx,
  };
});
vi.mock("@/lib/redis", () => ({ redis: db, storageEnabled: true }));
vi.mock("@/auth", () => ({ auth }));
vi.mock("next/cache", () => ({ cacheTag: vi.fn(), cacheLife: vi.fn(), updateTag: vi.fn(), revalidatePath: vi.fn() }));
vi.mock("@/lib/content", () => ({ getPostFileSlugs: () => [] }));
beforeEach(() => {
  vi.clearAllMocks();
  tx.exec.mockReset();
  auth.mockResolvedValue(null);
  db.lrange.mockResolvedValue([{ id: "first" }]);
  db.get.mockResolvedValue(null);
});

it("limits uploads to known raster images and video containers", () => {
  expect(detectFormat(Buffer.from("<svg>not an image</svg>"))).toBeNull();
  expect(detectFormat(Buffer.from("89504e470d0a1a0a0000000d", "hex"))).toBe("image/png");
  expect(detectFormat(Buffer.from("0000ftypisom"))).toBe("video/mp4");
});
it("validates links and separates language and page overrides", () => {
  const form = new FormData();
  form.set("contacts", "Home javascript:alert(1)");
  expect(parseSettings(form, defaults, "2026-12-19")).toBeNull();
  form.set("contacts", "GitHub https://github.com/Petaloff");
  form.set("now.ru", "Новая запись");
  form.set("show.terminal", "on");
  form.set("title.ru/uses", "Оборудование");
  const result = parseSettings(form, defaults, "2026-12-19")!;
  expect(result.now.ru.updated).toBe("2026-12-19");
  expect(result.now.en.updated).toBe("");
  expect(result.hidden).not.toContain("terminal");
  expect(result.hidden).toContain("blog");
  expect(result.seo["ru/uses"].title).toBe("Оборудование");
});
it("requires the owner even when submitting actions directly", async () => {
  auth.mockResolvedValue({ user: { id: "guest", admin: true, owner: false } });
  await expect(saveSettings(null, new FormData())).rejects.toThrow("Forbidden");
  await expect(reorderProjects([])).rejects.toThrow("Forbidden");
  expect(await interact("first", "pin", "yes")).toBe(false);
  expect(await interact("first", "reply", "reply")).toBe(false);
  expect(db.hset).not.toHaveBeenCalled();
});
it("only accepts a complete permutation of project slugs", async () => {
  auth.mockResolvedValue({ user: { owner: true } });
  db.get.mockResolvedValue([{ slug: "a" }, { slug: "b" }]);
  expect(await reorderProjects(["b", "b"])).toEqual({ error: "input" });
  expect(await reorderProjects(["b", "a"])).toEqual({ ok: true });
  expect(tx.set).toHaveBeenCalledWith("content:projects", [{ slug: "b" }, { slug: "a" }]);
});
it("stores one reaction per account and rejects unsupported symbols", async () => {
  expect(await interact("first", "vote", "♥")).toBe(false);
  auth.mockResolvedValue({ user: { id: "test" } });
  expect(await interact("first", "vote", "anything")).toBe(false);
  expect(await interact("first", "vote", "♥")).toBe(true);
  expect(db.hset).toHaveBeenCalledWith("guestbook:thread:first", { "vote:test": "♥" });
  expect(await interact("first", "vote", "")).toBe(true);
  expect(db.hdel).toHaveBeenCalledWith("guestbook:thread:first", "vote:test");
});
it("shows pinned entries first without sending voter IDs to clients", async () => {
  tx.exec.mockResolvedValueOnce([null, { pinned: true, reply: "Hi", "vote:one": "★", "vote:two": "★" }]);
  const rows = await threads([{ id: "first" }, { id: "second" }] as Entry[], "one");
  expect(rows[0]).toMatchObject({ entry: { id: "second" }, counts: [0, 2, 0], mine: "★", reply: "Hi" });
  expect(JSON.stringify(rows)).not.toContain("vote:");
});
it("keeps the previous state when restoring and refuses non-CMS keys", async () => {
  db.get.mockResolvedValue({ title: "current" });
  db.lrange.mockResolvedValue([{ id: "1", key: "content:settings", previous: { title: "old" } }]);
  expect(await restore("1")).toBe("settings");
  expect(tx.set).toHaveBeenCalledWith("content:settings", { title: "old" });
  expect(tx.lpush).toHaveBeenCalledWith("cms:revisions", expect.objectContaining({ previous: { title: "current" } }));
  await expect(publish("guestbook", [])).rejects.toThrow();
});
it("reports only observed hours and keeps current data when Redis is down", async () => {
  const sample = { time: 100000000, services: { GitHub: true } };
  db.mget.mockResolvedValue([null, { time: 96000000, services: { GitHub: false } }]);
  expect(await observations(sample)).toHaveLength(2);
  db.set.mockRejectedValueOnce(new Error("offline"));
  expect(await observations(sample)).toEqual([sample]);
});
