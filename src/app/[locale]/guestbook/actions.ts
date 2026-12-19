"use server";

import { updateTag } from "next/cache";
import { redis } from "@/lib/redis";
import { getEntries, threadKey, symbols } from "@/lib/guestbook";
import { auth, signIn, signOut } from "@/auth";
import { addEntry, allowPost, MAX_LENGTH, removeEntry } from "@/lib/guestbook";

export type PostState = { error?: "empty" | "long" | "rate" | "auth" } | null;

export async function post(_: PostState, form: FormData): Promise<PostState> {
  const session = await auth();
  if (!session) return { error: "auth" };
  const text = String(form.get("text") ?? "")
    .replace(/\s+/g, " ")
    .trim();
  if (!text) return { error: "empty" };
  if (text.length > MAX_LENGTH) return { error: "long" };
  if (!(await allowPost(session.user.id))) return { error: "rate" };

  const { name, image, provider } = session.user;
  await addEntry({
    id: crypto.randomUUID(),
    name,
    image: image ?? null,
    provider,
    text,
    ...(session.user.owner ? { role: "owner" as const } : session.user.admin ? { role: "developer" as const } : {}),
    at: Date.now(),
  });
  updateTag("guestbook");
  return null;
}

export async function remove(id: string) {
  const session = await auth();
  if (!session?.user.admin) return;
  await removeEntry(id);
  updateTag("guestbook");
}

export async function login(provider: "github" | "discord", redirectTo: string) {
  await signIn(provider, { redirectTo });
}

export async function logout(redirectTo: string) {
  await signOut({ redirectTo });
}

export async function interact(id: string, kind: "vote" | "pin" | "reply", value: string) {
  const session = await auth();
  if (!session || !redis || typeof value !== "string" || !(await getEntries()).some((e) => e.id === id)) return false;
  const key = threadKey(id);
  if (kind === "vote") {
    if (value && !symbols.some((s) => s === value)) return false;
    const field = "vote:" + session.user.id;
    if (value) await redis.hset(key, { [field]: value });
    else await redis.hdel(key, field);
  } else {
    if (!session.user.owner) return false;
    if (kind === "pin") {
      if (value === "yes") await redis.hset(key, { pinned: true });
      else await redis.hdel(key, "pinned");
    } else if (kind === "reply" && value.length <= MAX_LENGTH) {
      if (value.trim()) await redis.hset(key, { reply: value.trim() });
      else await redis.hdel(key, "reply");
    } else return false;
  }
  updateTag("guestbook");
  return true;
}
