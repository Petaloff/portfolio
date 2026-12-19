import { redis } from "@/lib/redis";
import { formats } from "@/lib/projectMedia";
import { getProjectList } from "@/lib/cms";

export async function GET(request: Request, { params }: RouteContext<"/api/media/[id]">) {
  const { id } = await params;
  if (!redis || !/^[-a-f0-9]{36}$/.test(id) || !(await getProjectList()).some((p) => p.media?.id === id))
    return new Response(null, { status: 404 });
  const stored = await redis.get<{ type: string; data: string }>("media:" + id);
  if (!stored || !formats.includes(stored.type)) return new Response(null, { status: 404 });
  const data = Buffer.from(stored.data, "base64"),
    length = data.length;
  const headers = new Headers({
    "Content-Type": stored.type,
    "X-Content-Type-Options": "nosniff",
    "Content-Security-Policy": "default-src 'none'; sandbox",
    "Cache-Control": "public,max-age=3600",
    "Accept-Ranges": "bytes",
  });
  const range = request.headers.get("range")?.match(/^bytes=(\d+)-(\d*)$/);
  let start = 0,
    end = length - 1;
  if (range) {
    start = Number(range[1]);
    if (range[2]) end = Math.min(end, Number(range[2]));
    if (start > end) return new Response(null, { status: 416, headers: { "Content-Range": "bytes */" + length } });
    headers.set("Content-Range", "bytes " + start + "-" + end + "/" + length);
  }
  headers.set("Content-Length", String(end - start + 1));
  return new Response(new Uint8Array(data.subarray(start, end + 1)), { status: range ? 206 : 200, headers });
}
