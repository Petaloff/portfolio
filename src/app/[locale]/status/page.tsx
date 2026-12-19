import { Suspense } from "react";
import { connection } from "next/server";
import { getLocale, getTranslations } from "next-intl/server";
import { pageMetadata } from "@/lib/seo";
import type { Locale } from "@/i18n/routing";
import { checkServices, observations } from "@/lib/status";
export async function generateMetadata() {
  const locale = (await getLocale()) as Locale,
    t = await getTranslations("nav");
  return pageMetadata({
    locale,
    path: "/status",
    title: t("status"),
    description:
      locale === "ru" ? "Доступность сервисов и публичных API Petaloff." : "Petaloff service and API availability.",
  });
}
async function Checks() {
  await connection();
  const locale = await getLocale();
  const en = locale === "en";
  const sample = await checkServices(),
    records = await observations(sample);
  const label = (v: boolean | null) =>
    v == null
      ? en
        ? "Unknown"
        : "Нет данных"
      : v
        ? en
          ? "Available"
          : "Доступен"
        : en
          ? "Check failed"
          : "Сбой проверки";
  const date = (n: number) => new Date(n).toISOString().slice(0, 16).replace("T", " ") + " UTC";
  return (
    <>
      <p className="mb-6 font-mono text-xs text-muted">{date(sample.time)}</p>
      <ul className="divide-y divide-line border-y border-line">
        {Object.keys(sample.services)
          .sort()
          .map((key) => (
            <li className="py-6" key={key}>
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h2 className="text-xl">{key}</h2>
                <span
                  className={
                    sample.services[key] === null
                      ? "text-muted"
                      : sample.services[key]
                        ? "text-accent"
                        : "text-orange-300"
                  }
                >
                  ● {label(sample.services[key])}
                </span>
              </div>
              <div className="mt-4 flex gap-1">
                {Array.from({ length: 24 }, (_, i) => {
                  const slot = Math.floor(sample.time / 3600000) - 23 + i;
                  const row = records.find((r) => Math.floor(r.time / 3600000) === slot);
                  const v = row?.services[key] ?? null;
                  return (
                    <span
                      key={slot}
                      title={date(row?.time ?? slot * 3600000) + " · " + label(v)}
                      className={"h-6 flex-1 " + (v == null ? "bg-line" : v ? "bg-accent" : "bg-orange-300")}
                    />
                  );
                })}
              </div>
            </li>
          ))}
      </ul>
      <p className="mt-6 text-sm text-muted">
        {en
          ? "Last 24 hours. Samples are taken on page visits. Grey means no data. Checks reflect API availability, not Discord presence."
          : "Последние 24 часа. Проверки проходят при посещении страницы. Серые деления означают отсутствие данных. Проверяем доступность API, а не присутствие в Discord."}
      </p>
    </>
  );
}
export default async function Status() {
  const t = await getTranslations("nav");
  return (
    <article className="mx-auto max-w-3xl px-5 pt-32 pb-24">
      <div className="font-mono text-xs text-accent">/status</div>
      <h1 className="mt-4 mb-8 text-5xl font-semibold tracking-tighter">{t("status")}</h1>
      <Suspense fallback={<p role="status">…</p>}>
        <Checks />
      </Suspense>
    </article>
  );
}
