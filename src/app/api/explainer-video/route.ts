import { EXPLAINER_VIDEO_BASE64 } from "@/data/explainer-video";

// Serves the bundled explainer MP4 with HTTP range support so the native
// player can seek. Decoded once per server instance.
let cached: Buffer | null = null;

function videoBuffer(): Buffer {
  if (!cached) cached = Buffer.from(EXPLAINER_VIDEO_BASE64, "base64");
  return cached;
}

export async function GET(request: Request) {
  const buffer = videoBuffer();
  const total = buffer.length;
  const range = request.headers.get("range");

  const headers: Record<string, string> = {
    "Content-Type": "video/mp4",
    "Accept-Ranges": "bytes",
    "Cache-Control": "public, max-age=31536000, immutable",
  };

  if (range) {
    const match = /bytes=(\d*)-(\d*)/.exec(range);
    if (match) {
      const start = match[1] ? parseInt(match[1], 10) : 0;
      const end = match[2] ? Math.min(parseInt(match[2], 10), total - 1) : total - 1;
      if (start <= end && start < total) {
        const chunk = buffer.subarray(start, end + 1);
        return new Response(new Uint8Array(chunk), {
          status: 206,
          headers: {
            ...headers,
            "Content-Range": `bytes ${start}-${end}/${total}`,
            "Content-Length": String(chunk.length),
          },
        });
      }
    }
  }

  return new Response(new Uint8Array(buffer), {
    status: 200,
    headers: { ...headers, "Content-Length": String(total) },
  });
}
