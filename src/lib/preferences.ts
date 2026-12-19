"use client";
import { useSyncExternalStore } from "react";

export const themes = {
  emerald: "#7bd88f",
  obsidian: "#afcaff",
  amethyst: "#d3a5ff",
  redstone: "#ff8980",
  ender: "#52e5cf",
};
export type Theme = keyof typeof themes;
export const badges = ["hello", "explore", "coder", "cubes", "guest", "secret", "night", "all"] as const;
export type Badge = (typeof badges)[number];
type State = { theme: Theme; sound: boolean; earned: Badge[]; commands: string[] };
const initial: State = { theme: "emerald", sound: false, earned: [], commands: [] };
let current = initial;
const listeners = new Set<() => void>();
const subscribe = (fn: () => void) => {
  listeners.add(fn);
  return () => {
    listeners.delete(fn);
  };
};
export const usePreferences = () =>
  useSyncExternalStore(
    subscribe,
    () => current,
    () => initial,
  );
export function initPreferences() {
  try {
    const saved = JSON.parse(localStorage.getItem("petaloff-prefs") || "{}");
    current = {
      theme: Object.hasOwn(themes, saved.theme) ? saved.theme : "emerald",
      sound: saved.sound === true,
      earned: badges.filter((b) => Array.isArray(saved.earned) && saved.earned.includes(b)),
      commands: Array.isArray(saved.commands) ? saved.commands.slice(0, 5) : [],
    };
  } catch {}
  document.documentElement.dataset.theme = current.theme;
  listeners.forEach((fn) => fn());
}
export function change(patch: Partial<State>) {
  current = { ...current, ...patch };
  if (patch.theme) document.documentElement.dataset.theme = patch.theme;
  try {
    localStorage.setItem("petaloff-prefs", JSON.stringify(current));
  } catch {}
  listeners.forEach((fn) => fn());
}
export function unlock(badge: Badge) {
  if (current.earned.includes(badge)) return;
  change({ earned: [...current.earned, badge] });
  window.dispatchEvent(new CustomEvent("petaloff:badge", { detail: badge }));
  if (badge !== "all" && badges.slice(0, -1).every((b) => current.earned.includes(b))) unlock("all");
}
export function commandBadge(command: string) {
  if (current.commands.length >= 5 || current.commands.includes(command)) return;
  change({ commands: [...current.commands, command] });
  if (current.commands.length >= 5) unlock("coder");
}
let audio: AudioContext | undefined;
export function clickSound() {
  if (!current.sound || !window.AudioContext) return;
  try {
    audio ??= new AudioContext();
    if (audio.state === "suspended") void audio.resume().catch(() => {});
    const tone = audio.createOscillator(),
      gain = audio.createGain(),
      now = audio.currentTime;
    tone.type = "triangle";
    tone.frequency.setValueAtTime(660, now);
    tone.frequency.exponentialRampToValueAtTime(420, now + 0.065);
    gain.gain.setValueAtTime(0.035, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.075);
    tone.connect(gain).connect(audio.destination);
    tone.start();
    tone.stop(now + 0.08);
  } catch {}
}
