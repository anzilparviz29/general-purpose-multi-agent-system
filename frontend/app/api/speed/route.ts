import { NextResponse } from "next/server";

const API_BASE =
  process.env.NEXT_PUBLIC_API_BASE?.replace(/\/$/, "") || "/api/orchestrator";

export async function GET() {
  try {
    const response = await fetch(`${API_BASE}/speed`, { cache: "no-store" });
    if (!response.ok) {
      const body = await safeJson(response);
      return NextResponse.json(
        {
          success: false,
          error: `Upstream error ${response.status}`,
          body
        },
        { status: 502 }
      );
    }
    const data = await response.json();
    return NextResponse.json({ success: true, ...data });
  } catch (err) {
    return NextResponse.json(
      { success: false, error: err instanceof Error ? err.message : "Failed to reach speed service" },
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
