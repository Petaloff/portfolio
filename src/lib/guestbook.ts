import { cacheLife, cacheTag } from "next/cache";
import { redis } from "./redis";

export { storageEnabled } from "./redis";

export type Entry = {
  id: string;
  name: string;
  image: string | null;
  provider: "github" | "discord";
  text: string;
  at: number;
  role?: "owner" | "developer";
};

export const MAX_LENGTH = 280;
const KEY = "guestbook";
const KEEP = 200;

export async function getEntries(): Promise<Entry[]> {
  "use cache";
  cacheTag(KEY);
  cacheLife("minutes");
  if (!redis) return [];
  try {
    return await redis.lrange<Entry>(KEY, 0, KEEP - 1);
  } catch {
    return [];
  }
}

export async function addEntry(entry: Entry) {
  const expired = await redis!.lrange<Entry>(KEY, KEEP - 1, -1);
  const tx = redis!.multi();
  tx.lpush(KEY, entry).ltrim(KEY, 0, KEEP - 1);
  for (const row of expired) tx.del(threadKey(row.id));
  await tx.exec();
}

// One entry per visitor per minute
export async function allowPost(userId: string) {
  return (await redis!.set(`${KEY}:rate:${userId}`, 1, { nx: true, ex: 60 })) === "OK";
}

export async function removeEntry(id: string) {
  const entries = await redis!.lrange<Entry>(KEY, 0, KEEP - 1);
  const entry = entries.find((e) => e.id === id);
  if (entry) await redis!.multi().lrem(KEY, 1, entry).del(threadKey(id)).exec();
}

// Clears the whole board, rate limits are left to expire on their own
export async function clearEntries() {
  const entries = await redis!.lrange<Entry>(KEY, 0, -1);
  await redis!.del(KEY, ...entries.map((e) => threadKey(e.id)));
}

export const threadKey = (id: string) => "guestbook:thread:" + id;
export const symbols = ["♥", "★", "🔥"] as const;
export async function threads(entries: Entry[], user?: string) {
  if (!entries.length || !redis) return [];
  const pipe = redis.pipeline();
  entries.forEach((e) => pipe.hgetall(threadKey(e.id)));
  const rows = await pipe
    .exec<(Record<string, string> | null)[]>()
    .catch(() => [] as (Record<string, string> | null)[]);
  return entries
    .map((entry, i) => {
      const data = rows[i] ?? {};
      const values = Object.entries(data)
        .filter(([field]) => field.startsWith("vote:"))
        .map(([, value]) => value);
      return {
        entry,
        pinned: !!data.pinned,
        reply: data.reply ? String(data.reply) : "",
        mine: user ? data["vote:" + user] : undefined,
        counts: symbols.map((s) => values.filter((value) => value === s).length),
      };
    })
    .sort((a, b) => Number(b.pinned) - Number(a.pinned));
}
