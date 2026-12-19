import "server-only";
import { cacheLife } from "next/cache";
import { getServerStatus, serverAddress } from "./minecraft";
import { redis } from "./redis";
import { site } from "./site";

export type Sample = { time: number; services: Record<string, boolean | null> };
export async function checkServices(): Promise<Sample> {
  "use cache";
  cacheLife("minutes");
  const endpoints = {
    GitHub: "https://api.github.com/users/" + site.github,
    PetaSorter: "https://api.github.com/repos/Petaloff/PetaSorter/releases/latest",
    Modrinth: "https://api.modrinth.com/v2/user/" + site.modrinth + "/projects",
    "Discord · Lanyard": "https://api.lanyard.rest/v1/users/" + site.discordId,
  };
  const services: Sample["services"] = {};
  await Promise.all(
    Object.entries(endpoints).map(async ([name, url]) => {
      try {
        const r = await fetch(url, {
          headers: { "User-Agent": "Petaloff/portfolio" },
          signal: AbortSignal.timeout(4500),
        });
        services[name] = r.status === 429 || r.status === 403 ? null : r.ok;
      } catch {
        services[name] = false;
      }
    }),
  );
  if (serverAddress) services.Minecraft = (await getServerStatus()).state === "online";
  return { time: Date.now(), services };
}
// Only a runtime visit to /status records a sample. No scheduler or build writes.
export async function observations(sample: Sample) {
  if (!redis) return [sample];
  try {
    const hour = Math.floor(sample.time / 3600000);
    const key = (n: number) => "status:hour:" + n;
    await redis.set(key(hour), sample, { nx: true, ex: 86400 });
    const older = await redis.mget<(Sample | null)[]>(...Array.from({ length: 23 }, (_, i) => key(hour - 23 + i)));
    return [...older.filter((s): s is Sample => !!s), sample];
  } catch {
    return [sample];
  }
}
export async function integrations() {
  const { services } = await checkServices();
  let connected: boolean | null = null;
  if (redis)
    try {
      connected = (await redis.ping()) === "PONG";
    } catch {
      connected = false;
    }
  return { ...services, Redis: connected };
}
