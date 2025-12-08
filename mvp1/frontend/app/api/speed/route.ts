import { NextResponse, NextRequest } from "next/server";

// Use the internal orchestrator base to avoid relative URL recursion.
const INTERNAL_API_BASE = (
  process.env.INTERNAL_API_BASE?.trim() || "http://127.0.0.1:8009"
).replace(/\/$/, "");

export async function GET(req: NextRequest) {
  try {
    // Grab ?id= from the incoming /api/speed request
    const id = req.nextUrl.searchParams.get("id");

    // Forward it to the internal service if present
    const upstreamUrl =
      INTERNAL_API_BASE + "/speed" + (id ? `?id=${encodeURIComponent(id)}` : "");

    const response = await fetch(upstreamUrl, { cache: "no-store" });

    if (!response.ok) {
      const body = await safeJson(response);
      return NextResponse.json(
        {
          success: false,
          error: `Upstream error ${response.status}`,
          body,
        },
        { status: 502 }
      );
    }

    // Assuming Flask still returns JSON like { "speed": 32, ... }
    const data = await response.json();

    if (typeof data === "object" && data && "speed" in data) {
      return new NextResponse(String((data as { speed?: unknown }).speed ?? ""), {
        status: 200,
        headers: { "Content-Type": "text/plain; charset=utf-8" },
      });
    }

    return new NextResponse("", { status: 204 });
  } catch (err) {
    return NextResponse.json(
      {
        success: false,
        error:
          err instanceof Error
            ? err.message
            : "Failed to reach speed service",
      },
      { status: 500 }
    );
  }
}

async function safeJson(response: Response) {
  try {
    return await response.json();
  } catch {
    try {
      return await response.text();
    } catch {
      return null;
    }
  }
}
