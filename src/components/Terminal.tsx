"use client";
import { useState } from "react";
import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { contacts } from "@/lib/site";

// Only these local commands are supported. Input is never evaluated or sent.
export function Terminal() {
  const t = useTranslations();
  const [command, setCommand] = useState("");
  const [result, setResult] = useState("");
  return (
    <div className="mt-6 text-sm">
      <form
        className="flex flex-wrap items-center gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          const value = command.trim().toLowerCase();
          setCommand("");
          setResult(value === "clear" ? "" : value);
        }}
      >
        <label htmlFor="terminal" className="text-muted">
          <span className="text-accent">petaloff@dev</span>:~$ <span className="sr-only">{t("contact.command")}</span>
        </label>
        <input
          id="terminal"
          value={command}
          onChange={(e) => setCommand(e.target.value)}
          autoComplete="off"
          autoCapitalize="none"
          spellCheck={false}
          placeholder="help"
          className="min-w-16 flex-1 border-b border-muted py-2 text-base focus:outline-accent"
        />
        <button type="submit" className="size-10 border border-line hover:border-accent" aria-label={t("contact.run")}>
          ↵
        </button>
      </form>
      <div role="status" className="mt-3 text-accent">
        {result === "help" ? (
          "help · whoami · projects · contact · clear"
        ) : result === "whoami" ? (
          t("meta.title")
        ) : result === "projects" ? (
          <Link className="underline" href="/#projects">
            {t("nav.projects")} ↑
          </Link>
        ) : result === "contact" ? (
          <a className="underline" href={contacts[0].href}>
            Discord ↗
          </a>
        ) : result ? (
          t("contact.unknown")
        ) : null}
      </div>
    </div>
  );
}
