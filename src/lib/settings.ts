import type { Locale } from "@/i18n/routing";
import { contacts } from "./site";
export const sections = ["about", "projects", "activity", "stack", "minecraft", "blog", "terminal", "contact"] as const;
export type Section = (typeof sections)[number];
export type PageInfo = { title: string; description: string };
export type Settings = {
  hidden: Section[];
  contacts: typeof contacts;
  now: Record<Locale, { text: string; updated: string }>;
  setup: Record<Locale, string>;
  seo: Record<string, PageInfo>;
};
export const defaults: Settings = {
  hidden: [],
  contacts,
  now: { ru: { text: "", updated: "" }, en: { text: "", updated: "" } },
  setup: { ru: "", en: "" },
  seo: {},
};
export function parseSettings(form: FormData, old: Settings, today: string): Settings | null {
  const value = (name: string) => String(form.get(name) ?? "").trim();
  const next: Settings = {
    ...defaults,
    hidden: sections.filter((s) => !form.has("show." + s)),
    contacts: [],
    now: { ...old.now },
    setup: { ...old.setup },
    seo: {},
  };
  for (const locale of ["ru", "en"] as const) {
    const text = value("now." + locale);
    if (text.length > 10000 || value("setup." + locale).length > 6000) return null;
    if (text !== old.now[locale].text) next.now[locale] = { text, updated: today };
    next.setup[locale] = value("setup." + locale);
  }
  for (const line of value("contacts")
    .split(/\r?\n/)
    .filter((s) => s.trim())) {
    const [label, href, ...extra] = line.trim().split(/\s+/);
    if (
      !label ||
      label.length > 36 ||
      extra.length ||
      !href ||
      href.length > 500 ||
      !/^(https:\/\/|mailto:)/i.test(href) ||
      !URL.canParse(href) ||
      next.contacts.some((c) => c.label === label)
    )
      return null;
    next.contacts.push({ label, href });
  }
  if (!next.contacts.length || next.contacts.length > 16) return null;
  for (const [name] of form) {
    if (!name.startsWith("title.")) continue;
    const path = name.slice(6);
    if (!/^(ru|en)\/(?:[a-z0-9-]+(?:\/[a-z0-9-]+)?)?$/.test(path)) return null;
    const title = value(name),
      description = value("description." + path);
    if (title.length > 120 || description.length > 320) return null;
    if (title || description) next.seo[path] = { title, description };
  }
  return next;
}
