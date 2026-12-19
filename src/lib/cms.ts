import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { projects as defaultProjects, type Project } from "../../content/projects";
import type { Locale } from "@/i18n/routing";
import { applyOverrides, type FlatMessages, type MessageTree } from "./admin/messages";
import type { StoredPost } from "./admin/posts";
import { legalDefaults, type LegalDoc } from "./legal";
import { publish } from "./revisions";
import { defaults, type Settings } from "./settings";
import { redis } from "./redis";

// Content the owner edits in the admin panel. Each reader falls back to the
// files in the repo when Redis is not set up, empty or unreachable

export const TAGS = {
  settings: "settings",
  projects: "projects",
  posts: "posts",
  messages: "messages",
  legal: "legal",
} as const;

const keys = {
  projects: "content:projects",
  posts: "content:posts",
  messages: (locale: Locale) => `content:messages:${locale}`,
  legal: (doc: LegalDoc, locale: Locale) => `content:legal:${doc}:${locale}`,
};

async function read<T>(key: string): Promise<T | null> {
  if (!redis) return null;
  try {
    return await redis.get<T>(key);
  } catch {
    return null;
  }
}

export async function getProjectList(): Promise<Project[]> {
  "use cache";
  cacheTag(TAGS.projects);
  cacheLife("max");
  const saved = await read<Project[]>(keys.projects);
  return Array.isArray(saved) ? saved : defaultProjects;
}

export async function saveProjectList(list: Project[]) {
  await publish(keys.projects, list);
}

export async function resetProjectList() {
  await publish(keys.projects, null);
}

// Posts written in the admin panel, drafts included
export async function getStoredPosts(): Promise<StoredPost[]> {
  "use cache";
  cacheTag(TAGS.posts);
  cacheLife("max");
  const saved = await read<StoredPost[]>(keys.posts);
  return Array.isArray(saved) ? saved : [];
}

export async function saveStoredPosts(list: StoredPost[]) {
  if (list.length === 0) await publish(keys.posts, null);
  else await publish(keys.posts, list);
}

export async function defaultMessages(locale: Locale): Promise<MessageTree> {
  return (await import(`../../messages/${locale}.json`)).default;
}

export async function getMessageOverrides(locale: Locale): Promise<FlatMessages> {
  "use cache";
  cacheTag(TAGS.messages);
  cacheLife("max");
  const overrides = { ...(await read<FlatMessages>(keys.messages(locale))) };
  // Discard only the old launch placeholders. Leave later admin edits intact.
  for (const key of ["hero.lead", "about.body"]) {
    if (/^(?:soon[,\s.…]*)+$/i.test(overrides[key]?.trim() ?? "")) delete overrides[key];
  }
  if (/^Kotlin, kotlin, kotlin(?:…|\.\.\.)$/.test(overrides["hero.title"])) delete overrides["hero.title"];
  if (
    overrides["contact.lead"] ===
    "Есть идея, нашел баг, хочешь заказать разработку проекта или просто хочешь поболтать? Пиши в Discord или Telegram."
  )
    delete overrides["contact.lead"];
  return overrides;
}

export async function getMessages(locale: Locale): Promise<MessageTree> {
  return applyOverrides(await defaultMessages(locale), await getMessageOverrides(locale));
}

export async function saveMessageOverrides(locale: Locale, overrides: FlatMessages) {
  if (Object.keys(overrides).length === 0) await publish(keys.messages(locale), null);
  else await publish(keys.messages(locale), overrides);
}

export async function getLegal(doc: LegalDoc, locale: Locale): Promise<string> {
  "use cache";
  cacheTag(TAGS.legal);
  cacheLife("max");
  const saved = await read<string>(keys.legal(doc, locale));
  return typeof saved === "string" && saved.trim() ? saved : legalDefaults[doc][locale];
}

export async function saveLegal(doc: LegalDoc, locale: Locale, text: string) {
  if (!text.trim() || text === legalDefaults[doc][locale]) await publish(keys.legal(doc, locale), null);
  else await publish(keys.legal(doc, locale), text);
}

export async function getSettings(): Promise<Settings> {
  "use cache";
  cacheTag(TAGS.settings);
  cacheLife("max");
  return (await read<Settings>("content:settings")) ?? defaults;
}
