import { getTranslations } from "next-intl/server";
import { getSettings } from "@/lib/cms";

import { EditorWindow } from "./EditorWindow";

export async function Contact() {
  const { contacts } = await getSettings();
  const t = await getTranslations("contact");
  return (
    <EditorWindow id="contact" title={t("title")} className="pb-10 md:pb-16">
      <div className="font-mono">
        {contacts.some((c) => c.label === "Discord") && (
          <p className="mb-7 max-w-xl font-sans text-lg text-muted">{t("lead")}</p>
        )}
        <ul className="divide-y divide-line border-y border-line">
          {contacts.map((c) => (
            <li key={c.label}>
              {/* Hover-only URL hint: desktop only and kept on one line, so a long URL never wraps into an empty row */}
              <a
                href={c.href}
                target="_blank"
                rel="noreferrer"
                className="group flex items-baseline gap-x-3 py-4 text-xl transition-transform duration-300 hover:translate-x-2 md:text-3xl"
              >
                <span className="text-accent transition-transform group-hover:-translate-y-1">↗</span>
                <span className="font-sans font-semibold tracking-tight transition-colors group-hover:text-accent">
                  {c.label}
                </span>
                <span className="hidden min-w-0 -translate-x-2 truncate text-sm text-muted opacity-0 transition-[opacity,translate] duration-300 group-hover:translate-x-0 group-hover:opacity-100 md:block">
                  → {c.href.replace(/^(https?:\/\/|mailto:)/, "")}
                </span>
              </a>
            </li>
          ))}
        </ul>
      </div>
    </EditorWindow>
  );
}
