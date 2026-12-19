import "server-only";
import { redis } from "./redis";
const LOG = "cms:revisions";
const LIMIT = 30;
export type Revision = { id: string; key: string; at: number; previous: unknown };
const allowed = /^content:(projects|posts|settings|messages:(ru|en)|legal:(terms|privacy):(ru|en))$/;
export async function publish(key: string, value: unknown) {
  if (!redis || !allowed.test(key)) throw new Error("Cannot publish");
  const previous = await redis.get(key);
  const revision: Revision = { id: crypto.randomUUID(), key, previous, at: Date.now() };
  const tx = redis.multi();
  tx.lpush(LOG, revision).ltrim(LOG, 0, LIMIT - 1);
  if (value === null) tx.del(key);
  else tx.set(key, value);
  await tx.exec();
}
export async function history() {
  return redis ? redis.lrange<Revision>(LOG, 0, LIMIT - 1) : [];
}
export async function restore(id: string) {
  const entry = (await history()).find((item) => item.id === id);
  if (!entry || !allowed.test(entry.key)) return false;
  await publish(entry.key, entry.previous);
  return entry.key.split(":")[1];
}
