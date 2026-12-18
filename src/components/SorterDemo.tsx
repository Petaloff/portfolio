"use client";
import { useState } from "react";
import { useTranslations } from "next-intl";

const metals = ["iron", "gold"] as const;
type Metal = (typeof metals)[number];

export function SorterDemo() {
  const t = useTranslations("sorter");
  const [filter, setFilter] = useState<Metal>("iron");
  const other = filter === "iron" ? "gold" : "iron";
  function item(metal: Metal) {
    return (
      <span className="inline-flex items-center gap-2">
        <span aria-hidden className={metal === "gold" ? "size-3 bg-amber-300" : "size-3 bg-slate-300"} />
        {t(metal)}
      </span>
    );
  }
  return (
    <fieldset className="mb-10 min-w-0 border border-line bg-surface p-5 font-mono text-sm">
      <legend className="px-2 text-accent">{t("filter")}</legend>
      <div className="flex flex-wrap gap-3">
        {metals.map((m) => (
          <button
            type="button"
            key={m}
            aria-pressed={filter === m}
            onClick={() => setFilter(m)}
            className="border border-line bg-bg px-4 py-3 hover:border-muted aria-pressed:border-accent"
          >
            {item(m)}
          </button>
        ))}
      </div>
      <div aria-live="polite" aria-atomic className="mt-5 grid gap-4 border-t border-line pt-5 sm:grid-cols-2">
        <div>
          <p className="mb-1 text-muted">↓ {t("chest")}</p>
          {item(filter)}
        </div>
        <div>
          <p className="mb-1 text-muted">→ {t("stream")}</p>
          {item(other)}
        </div>
      </div>
    </fieldset>
  );
}
