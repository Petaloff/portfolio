"use client";
import { usePathname } from "@/i18n/navigation";
import { useEffect, useRef } from "react";
import { useCalm } from "@/lib/media";

// Cover the outgoing page with staggered tiles, then pull the tiles apart on arrival.
export function PagePixels() {
  const path = usePathname();
  const last = useRef(path);
  const grid = useRef<HTMLDivElement>(null);
  const calm = useCalm();
  useEffect(() => {
    const node = grid.current;
    if (!node || calm) return;
    const tiles = Array.from(node.children);
    const play = (enter: boolean) => {
      tiles.forEach((tile, i) => {
        tile.getAnimations().forEach((a) => a.cancel());
        const delay = (i * 41) % 101;
        const hole = { opacity: 0, transform: "translateY(25%) scale(.25)" };
        const solid = { opacity: 1, transform: "translateY(0) scale(1)" };
        tile.animate(enter ? [solid, hole] : [hole, solid], {
          duration: 190,
          delay,
          fill: enter ? "backwards" : "forwards",
          easing: "ease-out",
        });
      });
    };
    if (last.current !== path) {
      last.current = path;
      play(true);
    }
    let timer = 0;
    function onClick(e: MouseEvent) {
      const a = (e.target as Element).closest("a");
      if (
        !a ||
        e.ctrlKey ||
        e.metaKey ||
        e.altKey ||
        e.shiftKey ||
        e.button !== 0 ||
        a.target ||
        a.download ||
        a.origin !== location.origin ||
        a.pathname === location.pathname ||
        a.pathname.startsWith("/api/")
      )
        return;
      play(false);
      clearTimeout(timer);
      timer = window.setTimeout(() => play(true), 650);
    }
    document.addEventListener("click", onClick, true);
    return () => {
      clearTimeout(timer);
      document.removeEventListener("click", onClick, true);
      tiles.forEach((tile) => tile.getAnimations().forEach((a) => a.cancel()));
    };
  }, [path, calm]);
  return (
    <div ref={grid} aria-hidden className="pointer-events-none fixed inset-0 z-[60] grid grid-cols-12 grid-rows-12">
      {Array.from({ length: 144 }, (_, i) => (
        <span key={i} className={((i * 13) % 17 === 1 ? "bg-accent" : "bg-surface") + " opacity-0"} />
      ))}
    </div>
  );
}
