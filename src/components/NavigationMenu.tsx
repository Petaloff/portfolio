"use client";

import { useTranslations } from "next-intl";
import { useEffect, useRef, useState } from "react";
import { Link } from "@/i18n/navigation";
import { controlButton } from "./ui/Controls";

export function NavigationMenu({ links }: { links: { href: string; label: string }[] }) {
  const t = useTranslations("nav");
  const dialog = useRef<HTMLDialogElement>(null);
  const [query, setQuery] = useState("");
  const matches = links.filter((link) => link.label.toLowerCase().includes(query.trim().toLowerCase()));
  useEffect(() => {
    function shortcut(e: KeyboardEvent) {
      if (
        !(e.ctrlKey || e.metaKey) ||
        e.code !== "KeyK" ||
        e.altKey ||
        e.repeat ||
        document.documentElement.hasAttribute("data-intro")
      )
        return;
      e.preventDefault();
      if (dialog.current?.open) dialog.current.close();
      else dialog.current?.showModal();
    }
    window.addEventListener("keydown", shortcut);
    return () => window.removeEventListener("keydown", shortcut);
  }, []);
  return (
    <>
      <button
        type="button"
        className={controlButton}
        aria-haspopup="dialog"
        aria-keyshortcuts="Control+k Meta+k"
        aria-label={t("menu")}
        onClick={() => dialog.current?.showModal()}
      >
        <span className="lg:hidden">{t("menu")}</span>
        <kbd className="hidden lg:inline">Ctrl K</kbd>
      </button>
      <dialog
        ref={dialog}
        aria-label={t("menu")}
        data-lenis-prevent=""
        className="fixed inset-0 m-auto max-h-[85dvh] w-[min(90vw,28rem)] overscroll-contain border border-line bg-surface p-4 text-fg backdrop:bg-black/70"
        onClose={() => setQuery("")}
        onClick={(e) => {
          if (e.target !== e.currentTarget) return;
          const { left, right, top, bottom } = e.currentTarget.getBoundingClientRect();
          if (e.clientX < left || e.clientX > right || e.clientY < top || e.clientY > bottom) e.currentTarget.close();
        }}
      >
        <div className="flex items-center gap-2">
          <input
            type="search"
            value={query}
            aria-label={t("search")}
            placeholder={t("search")}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.nativeEvent.isComposing) {
                e.preventDefault();
                dialog.current?.querySelector("a")?.click();
              }
            }}
            className="min-w-0 flex-1 border border-muted bg-bg px-3 py-2 focus:outline-accent"
          />
          <button
            type="button"
            aria-label={t("close")}
            onClick={() => dialog.current?.close()}
            className="size-11 text-2xl hover:text-accent"
          >
            ×
          </button>
        </div>
        <nav className="mt-3 flex flex-col font-mono text-sm">
          {matches.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              onClick={() => dialog.current?.close()}
              className="px-3 py-3 hover:bg-bg hover:text-accent focus-visible:text-accent"
            >
              {link.label}
            </Link>
          ))}
          {!matches.length && (
            <p role="status" className="p-3 text-muted">
              {t("empty")}
            </p>
          )}
        </nav>
      </dialog>
    </>
  );
}
