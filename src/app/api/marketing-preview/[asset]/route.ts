import { readFile } from "node:fs/promises";
import path from "node:path";
import { PREVIEW_ASSET_NAME } from "@/lib/content/marketing/preview";

export async function GET(request: Request, { params }: { params: Promise<{ asset: string }> }) {
  const { asset } = await params;
  const host = request.headers.get("host");
  if (process.env.NODE_ENV !== "development" || !PREVIEW_ASSET_NAME.test(asset) ||
      (host !== null && !/^(?:localhost|127\.0\.0\.1|\[::1\])(?::\d+)?$/.test(host))) {
    return new Response(null, { status: 404 });
  }

  try {
    const bytes = await readFile(path.join(process.cwd(), ".tmp", "marketing-preview", asset));
    return new Response(new Uint8Array(bytes), { headers: { "Content-Type": "image/webp", "Cache-Control": "private, no-store" } });
  } catch {
    return new Response(null, { status: 404 });
  }
}