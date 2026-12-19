"use client";
import { useEffect, useRef, useState } from "react";
import { useLocale } from "next-intl";
import { usePathname } from "@/i18n/navigation";
import { useCalm } from "@/lib/media";
import { useRenderMode } from "@/lib/store";
import {
  badges,
  change,
  clickSound,
  initPreferences,
  themes,
  unlock,
  usePreferences,
  type Theme,
  type Badge,
} from "@/lib/preferences";
import { controlButton } from "./ui/Controls";

const labels: Record<Badge, [string, string]> = {
  hello: ["Первый визит", "First visit"],
  explore: ["Все разделы главной", "All home sections"],
  coder: ["Пять разных команд", "Five different commands"],
  cubes: ["Включить 3D", "Enable 3D"],
  guest: ["Запись в гостевой", "Sign the guestbook"],
  secret: ["Найти пасхалку", "Find an Easter egg"],
  night: ["Зайти с 00 до 05", "Visit from midnight to 5 AM"],
  all: ["Собрать все достижения", "Unlock all achievements"],
};
export function Preferences() {
  const lang = useLocale() === "ru" ? 0 : 1;
  const { sound, theme, earned } = usePreferences();
  const dialog = useRef<HTMLDialogElement>(null);
  const title = lang ? "Appearance & achievements" : "Оформление и достижения";
  useEffect(() => {
    const open = () => dialog.current?.showModal();
    window.addEventListener("petaloff:settings", open);
    return () => window.removeEventListener("petaloff:settings", open);
  }, []);
  return (
    <>
      <button
        className={controlButton + " !px-2"}
        type="button"
        onClick={() => dialog.current?.showModal()}
        aria-haspopup="dialog"
        title={title}
        aria-label={title}
      >
        <svg width="18" height="18" viewBox="0 0 18 18" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden>
          <path d="M1 5h4m4 0h8M1 13h8m4 0h4" />
          <path stroke="var(--accent)" d="M5 3h4v4H5zM9 11h4v4H9z" />
        </svg>
      </button>
      <dialog
        ref={dialog}
        aria-label={title}
        data-lenis-prevent=""
        className="fixed inset-0 m-auto max-h-[88dvh] w-[min(94vw,31rem)] overscroll-contain border border-line bg-surface p-5 text-fg backdrop:bg-black/75"
      >
        <div className="flex items-center justify-between">
          <h2 className="font-semibold">{title}</h2>
          <button
            className="size-10 text-xl"
            aria-label={lang ? "Close" : "Закрыть"}
            onClick={() => dialog.current?.close()}
          >
            ×
          </button>
        </div>
        <div className="mt-4 flex flex-wrap gap-2">
          {(Object.keys(themes) as Theme[]).map((name) => (
            <button
              type="button"
              onClick={() => change({ theme: name })}
              key={name}
              aria-pressed={theme === name}
              className="flex items-center gap-2 border border-line bg-bg px-3 py-2 font-mono text-xs capitalize aria-pressed:border-accent"
            >
              <span className="size-3" style={{ background: themes[name] }} />
              {name}
            </button>
          ))}
        </div>
        <label className="my-5 flex items-center gap-3 text-sm">
          <input
            type="checkbox"
            className="size-4 accent-[var(--accent)]"
            checked={sound}
            onChange={() => {
              change({ sound: !sound });
              clickSound();
            }}
          />
          {lang ? "Interface sounds" : "Звуки интерфейса"}
        </label>
        <div className="border-t border-line pt-5 font-mono text-xs text-accent uppercase">
          {lang ? "Achievements" : "Достижения"} · {earned.length} / {badges.length}
        </div>
        <ol className="mt-3 space-y-2 text-sm">
          {badges.map((b) => (
            <li key={b} className={earned.includes(b) ? "text-fg" : "text-muted"}>
              <span className="mr-3 font-mono text-accent">{earned.includes(b) ? "[✓]" : "[ ]"}</span>
              {labels[b][lang]}
            </li>
          ))}
        </ol>
        <p className="mt-5 text-xs text-muted">
          {lang ? "Progress is saved in this browser." : "Прогресс сохраняется в этом браузере."}
        </p>
      </dialog>
    </>
  );
}
export function Experience() {
  const lang = useLocale() === "ru" ? 0 : 1;
  const pathname = usePathname();
  const mode = useRenderMode();
  const calm = useCalm();
  const { theme } = usePreferences();
  const [queue, setQueue] = useState<Badge[]>([]);
  const badge = queue[0];
  useEffect(() => {
    initPreferences();
    function earned(e: Event) {
      const id = (e as CustomEvent<Badge>).detail;
      setQueue((q) => [...q, id]);
    }
    function interact(e: MouseEvent) {
      if ((e.target as Element)?.closest("a,button")) clickSound();
    }
    window.addEventListener("petaloff:badge", earned);
    document.addEventListener("click", interact, true);
    unlock("hello");
    if (new Date().getHours() < 5) unlock("night");
    return () => {
      window.removeEventListener("petaloff:badge", earned);
      document.removeEventListener("click", interact, true);
    };
  }, []);
  useEffect(() => {
    if (!badge) return;
    const id = setTimeout(() => setQueue((q) => q.slice(1)), 2500);
    return () => clearTimeout(id);
  }, [badge]);
  useEffect(() => {
    if (mode === "full" && innerWidth >= 768) unlock("cubes");
  }, [mode]);
  useEffect(() => {
    if (pathname !== "/") return;
    const sections = Array.from(document.querySelectorAll("main section[id]"));
    const remaining = new Set(sections);
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) if (entry.isIntersecting) remaining.delete(entry.target);
        if (!remaining.size) unlock("explore");
      },
      { rootMargin: "-15% 0px" },
    );
    sections.forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, [pathname]);
  useEffect(() => {
    if (calm) return;
    const cubes = Array.from(document.querySelectorAll<HTMLElement>(".voxel-parallax"));
    let frame = 0;
    function move(e: PointerEvent) {
      if (e.pointerType !== "mouse") return;
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        for (const c of cubes) {
          const dx = c.offsetLeft + c.offsetWidth / 2 - e.clientX,
            dy = c.offsetTop + c.offsetHeight / 2 - e.clientY;
          const force = Math.max(0, 1 - Math.hypot(dx, dy) / 290) * 0.35;
          c.style.transform = "translate(" + dx * force + "px," + dy * force + "px)";
        }
      });
    }
    const reset = () => {
      cancelAnimationFrame(frame);
      cubes.forEach((c) => c.style.removeProperty("transform"));
    };
    window.addEventListener("pointermove", move);
    document.documentElement.addEventListener("pointerleave", reset);
    return () => {
      window.removeEventListener("pointermove", move);
      document.documentElement.removeEventListener("pointerleave", reset);
      reset();
    };
  }, [calm]);
  useEffect(() => {
    const link = document.createElement("link");
    link.rel = "icon";
    link.type = "image/svg+xml";
    document.head.append(link);
    let step = 0;
    const paint = () => {
      const y = calm ? 0 : [0, -2, -4, -2, 0, 0, 0, 0, 0, 0][step++ % 10];
      const svg =
        '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20"><path fill="' +
        themes[theme] +
        '" d="M2 3h11v3H6v3h7v3H6v7H2z"/><path fill="white" transform="translate(0 ' +
        y +
        ')" d="M13 6h4v4h-4z"/></svg>';
      link.href = "data:image/svg+xml," + encodeURIComponent(svg);
    };
    paint();
    const timer = calm ? undefined : setInterval(paint, 420);
    return () => {
      clearInterval(timer);
      link.remove();
    };
  }, [calm, theme]);
  return (
    <div role="status" className="pointer-events-none fixed top-20 right-4 z-50">
      {badge && (
        <div className="flex items-center gap-4 border border-accent/50 bg-bg p-4 shadow-xl">
          <span className="text-xl text-accent">◆</span>
          <div>
            <div className="font-mono text-[11px] tracking-widest text-accent uppercase">
              {lang ? "Unlocked" : "Достижение получено"}
            </div>
            <div className="text-sm">{labels[badge][lang]}</div>
          </div>
        </div>
      )}
    </div>
  );
}
