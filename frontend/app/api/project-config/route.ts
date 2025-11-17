import { NextResponse } from "next/server";
import { promises as fs } from "fs";
import path from "path";

const CONFIG_PATH = path.join(process.cwd(), "..", "config", "project_default.json");

async function readProjectConfig() {
  try {
    const raw = await fs.readFile(CONFIG_PATH, "utf-8");
    return JSON.parse(raw);
  } catch (error) {
    console.error("[API] Failed to read project config:", error);
    return { name: "General Purpose Starter", charter: "", roles: {}, dag: {} };
  }
}

export async function GET() {
  try {
    const data = await readProjectConfig();
    return NextResponse.json(data);
  } catch (error) {
    return NextResponse.json({ error: "Unable to read project config" }, { status: 500 });
  }
}

export async function PUT(request: Request) {
  try {
    const body = await request.json();
    const serialized = JSON.stringify(body, null, 2);
    await fs.writeFile(CONFIG_PATH, serialized, "utf-8");
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("[API] Failed to save project config:", error);
    return NextResponse.json({ error: "Unable to save project config" }, { status: 500 });
  }
}
