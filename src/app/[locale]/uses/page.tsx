import { getLocale, getTranslations } from "next-intl/server";
import { getSettings } from "@/lib/cms";
import type { Locale } from "@/i18n/routing";
import { pageMetadata } from "@/lib/seo";
import { stack } from "@/lib/site";
export async function generateMetadata() {
  const locale = (await getLocale()) as Locale,
    t = await getTranslations("nav");
  return pageMetadata({
    locale,
    path: "/uses",
    title: t("uses"),
    description: locale === "ru" ? "Инструменты Petaloff для разработки и 3D." : "Tools I use for development and 3D.",
  });
}
export default async function Uses() {
  const locale = (await getLocale()) as Locale,
    t = await getTranslations("nav");
  const personal = (await getSettings()).setup[locale];
  const tools = [
    ...stack,
    { group: "3D", items: ["Three.js", "React Three Fiber", "GSAP", "skinview3d"] },
    { group: locale === "ru" ? "Качество кода" : "Code quality", items: ["Vitest", "ESLint", "Prettier", "Husky"] },
  ];
  return (
    <article className="mx-auto max-w-3xl px-5 pt-32 pb-24">
      <div className="font-mono text-xs text-accent">/uses</div>
      <h1 className="mt-4 mb-10 text-5xl font-semibold tracking-tighter">{t("uses")}</h1>
      {personal && <p className="mb-10 text-lg leading-relaxed whitespace-pre-line">{personal}</p>}
      <dl className="divide-y divide-line border-y border-line">
        {tools.map((g) => (
          <div key={g.group} className="grid gap-3 py-6 sm:grid-cols-[1fr_2fr]">
            <dt className="font-mono text-sm text-accent">{g.group}</dt>
            <dd className="text-lg">{g.items.join(" · ")}</dd>
          </div>
        ))}
      </dl>
    </article>
  );
}
