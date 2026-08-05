import { revalidatePath } from "next/cache";
import { timingSafeEqual } from "node:crypto";

/**
 * Lets the sync job tell the portal that public/data/projects.json changed, so
 * the server-rendered headline figures refresh immediately instead of waiting
 * for the hourly revalidate.
 *
 *   curl -X POST https://portal.example/api/revalidate \
 *     -H "x-revalidate-secret: $REVALIDATE_SECRET"
 */
export async function POST(request: Request) {
  const expected = process.env.REVALIDATE_SECRET;

  // Without a configured secret this endpoint stays shut rather than open.
  if (!expected) {
    return Response.json(
      { revalidated: false, error: "REVALIDATE_SECRET is not configured." },
      { status: 503 },
    );
  }

  const provided = request.headers.get("x-revalidate-secret") ?? "";
  if (!matches(provided, expected)) {
    return Response.json(
      { revalidated: false, error: "Invalid secret." },
      { status: 401 },
    );
  }

  revalidatePath("/");
  return Response.json({ revalidated: true, at: new Date().toISOString() });
}

/** Constant-time compare, length-safe. */
function matches(provided: string, expected: string): boolean {
  const a = Buffer.from(provided);
  const b = Buffer.from(expected);
  if (a.length !== b.length) return false;
  return timingSafeEqual(a, b);
}
