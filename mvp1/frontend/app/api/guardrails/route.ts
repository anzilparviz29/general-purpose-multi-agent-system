import { NextResponse } from "next/server";
import { promises as fs } from "fs";
import path from "path";

const GUARDRAILS_PATH = path.join(process.cwd(), "..", "guardrails.json");

async function readGuardrails() {
  try {
    const raw = await fs.readFile(GUARDRAILS_PATH, "utf-8");
    return JSON.parse(raw);
  } catch (error) {
    console.error("[API] Failed to read guardrails:", error);
    throw error;
  }
}

export async function GET() {
  try {
    const data = await readGuardrails();
    return NextResponse.json(data);
  } catch (error) {
    return NextResponse.json({ error: "Unable to read guardrails" }, { status: 500 });
  }
}

export async function PUT(request: Request) {
  try {
    const body = await request.json();
    const serialized = JSON.stringify(body, null, 2);
    await fs.writeFile(GUARDRAILS_PATH, serialized, "utf-8");
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("[API] Failed to save guardrails:", error);
    return NextResponse.json({ error: "Unable to save guardrails" }, { status: 500 });
  }
}
