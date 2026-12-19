"use client";
import { useLocale, useTranslations } from "next-intl";
import { useRef, useState, type ReactNode } from "react";
import { Link } from "@/i18n/navigation";
import { change, commandBadge, themes, usePreferences, type Theme } from "@/lib/preferences";
import { usePresence } from "@/lib/lanyard";
import { stack, site } from "@/lib/site";
const commands = [
  "help",
  "neofetch",
  "whoami",
  "skills",
  "experience",
  "projects",
  "github",
  "spotify",
  "contact",
  "theme",
  "achievements",
  "history",
  "ls",
  "cat about.md",
  "cd projects",
  "cd ..",
  "clear",
];
type Line = { cmd: string; dir: string; output: ReactNode };
export function Terminal({
  projects,
  contacts,
}: {
  projects: { slug: string; title: string; href: string }[];
  contacts: { href: string; label: string }[];
}) {
  const t = useTranslations();
  const en = useLocale() === "en";
  const { theme, earned } = usePreferences();
  const song = usePresence()?.spotify;
  const [lines, setLines] = useState<Line[]>([]);
  const [history, setHistory] = useState<string[]>([]);
  const [index, setIndex] = useState(0);
  const [input, setInput] = useState("");
  const [dir, setDir] = useState("~");
  const field = useRef<HTMLInputElement>(null);
  const log = useRef<HTMLDivElement>(null);
  const projectList = (
    <div className="flex flex-wrap gap-4">
      {projects.map((p) => (
        <a key={p.slug} href={p.href} className="underline">
          {p.title} ↗
        </a>
      ))}
    </div>
  );
  const details =
    "Petaloff · " + t("meta.jobTitle") + "\nNext.js / Three.js / Fabric\n" + theme + " · " + earned.length + "/8";
  function run(raw: string) {
    const cmd = raw.trim().toLowerCase().replace(/\s+/g, " ");
    if (!cmd) return;
    const list = [...history, cmd].slice(-60);
    setHistory(list);
    setIndex(list.length);
    setInput("");
    let output: ReactNode;
    let valid = true;
    switch (cmd) {
      case "help":
        output = commands.join("   ·   ");
        break;
      case "whoami":
        output = t("meta.title");
        break;
      case "neofetch":
        output = details;
        break;
      case "skills":
        output = stack.map((g) => g.group + " → " + g.items.join(", ")).join("\n");
        break;
      case "cat about.md":
      case "experience":
        output = t("about.body").replaceAll("**", "");
        break;
      case "github":
        output = (
          <a className="underline" href={"https://github.com/" + site.github}>
            github.com/{site.github} ↗
          </a>
        );
        break;
      case "spotify":
        output = song ? (
          <a className="underline" href={"https://open.spotify.com/track/" + song.trackId}>
            {song.artist} — {song.song} ↗
          </a>
        ) : (
          t("now.silence")
        );
        break;
      case "achievements":
        output = earned.length + " / 8";
        window.dispatchEvent(new Event("petaloff:settings"));
        break;
      case "history":
        output = list.map((c, i) => i + 1 + "  " + c).join("\n");
        break;
      case "ls":
        output = dir === "~" ? "about.md   projects/   contacts.md" : projectList;
        break;
      case "cd projects/":
      case "cd projects":
        setDir("~/projects");
        output = projectList;
        break;
      case "cd ..":
      case "cd":
        setDir("~");
        output = "~";
        break;
      case "projects":
        output = projectList;
        break;
      case "contact":
        output = (
          <div className="flex flex-wrap gap-4">
            {contacts.map((c) => (
              <a key={c.label} className="underline" href={c.href}>
                {c.label} ↗
              </a>
            ))}
          </div>
        );
        break;
      case "theme":
        output = "theme " + Object.keys(themes).join(" | ");
        break;
      case "clear":
        setLines([]);
        break;
      case "sudo":
        output = "Permission denied. Nice try.";
        break;
      case "rm -rf /":
        output = en ? "Nice try. Your files are safe." : "Ты правда хотел удалить моё портфолио?";
        break;
      case "minecraft":
      case "/give":
        window.dispatchEvent(new Event("petaloff:secret"));
        output = "Loading world… " + t("easter.given");
        break;
      default: {
        const name = cmd.slice(6);
        if (cmd.startsWith("theme ") && Object.hasOwn(themes, name)) {
          change({ theme: name as Theme });
          output = "✓ " + name;
        } else {
          valid = false;
          output = t("contact.unknown");
        }
      }
    }
    if (valid) commandBadge(cmd.startsWith("theme ") ? "theme" : cmd);
    if (cmd !== "clear") setLines((prev) => [...prev.slice(-29), { cmd, dir, output }]);
    requestAnimationFrame(() => {
      if (log.current) log.current.scrollTop = log.current.scrollHeight;
    });
  }
  return (
    <div className="overflow-hidden border border-line bg-bg font-mono text-sm">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line px-5 py-3 text-xs text-muted">
        <span>
          <span className="text-accent">●</span> petaloff@dev · bash
        </span>
        <span>{en ? "Browser simulation" : "Симуляция в браузере"}</span>
      </div>
      <div
        ref={log}
        data-lenis-prevent=""
        className="h-72 space-y-4 overflow-auto overscroll-contain p-3 leading-6 sm:p-5"
        role="log"
        aria-label={t("nav.terminal")}
      >
        {!lines.length && (
          <div className="flex items-center gap-3 py-3 md:gap-6">
            <pre aria-hidden className="text-[10px] leading-3 text-accent md:text-sm md:leading-4">
              {"██████╗\n██╔══██╗\n██████╔╝\n██╔═══╝\n██║\n╚═╝"}
            </pre>
            <div>
              <div className="mb-2 text-base font-semibold">
                Petaloff <span className="text-accent">/</span> shell
              </div>
              <div className="text-xs whitespace-pre-line text-muted">{details}</div>
            </div>
          </div>
        )}
        {!lines.length && (
          <p className="text-muted">
            {en
              ? "Type help for commands. Use ↑ and ↓ for history."
              : "Введи help для списка команд. ↑ и ↓ листают историю."}
          </p>
        )}
        {lines.map((l, i) => (
          <div key={i}>
            <p className="text-accent">
              {l.dir} $ {l.cmd}
            </p>
            <div className="whitespace-pre-wrap">{l.output}</div>
          </div>
        ))}
      </div>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          run(input);
        }}
        className="flex items-center gap-3 border-y border-line px-4 py-2"
      >
        <label htmlFor="shell-command" className="text-accent">
          {dir} $<span className="sr-only">{t("contact.command")}</span>
        </label>
        <input
          id="shell-command"
          ref={field}
          className="min-w-0 flex-1 p-2 text-base caret-accent focus:outline-accent"
          placeholder="help"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "ArrowUp" || e.key === "ArrowDown") {
              e.preventDefault();
              const next = Math.max(0, Math.min(history.length, index + (e.key === "ArrowUp" ? -1 : 1)));
              setIndex(next);
              setInput(history[next] ?? "");
            }
          }}
          autoComplete="off"
          autoCapitalize="none"
          maxLength={140}
          spellCheck={false}
        />
        <button className="size-10 border border-line text-accent hover:border-accent" aria-label={t("contact.run")}>
          ↵
        </button>
      </form>
      <div className="flex flex-wrap gap-2 p-4 text-xs">
        {["help", "projects", "skills", "spotify", "theme amethyst", "clear"].map((c) => (
          <button
            type="button"
            className="border border-line px-3 py-2 text-muted hover:text-accent"
            key={c}
            onClick={() => {
              run(c);
              field.current?.focus({ preventScroll: true });
            }}
          >
            {c}
          </button>
        ))}
        <Link href="/uses" className="p-2 text-accent">
          /uses ↗
        </Link>
      </div>
    </div>
  );
}
