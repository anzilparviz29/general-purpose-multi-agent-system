import { NextRequest, NextResponse } from "next/server";
import { OBSERVABILITY_ENV_KEYS, ObservabilityEnvKey } from "@/app/lib/observability";
import fs from "node:fs/promises";
import path from "node:path";

const ENV_PATH_CANDIDATES = [
  path.resolve(process.cwd(), "../.env"),
  path.resolve(process.cwd(), "../.env.local"),
  path.resolve(process.cwd(), ".env.local")
];

type EnvMap = Record<string, string>;

async function pickWritableEnvPath(): Promise<string> {
  for (const candidate of ENV_PATH_CANDIDATES) {
    try {
      await fs.access(candidate);
      return candidate;
    } catch {
      continue;
    }
  }
  // default to first candidate if none exist – file will be created.
  return ENV_PATH_CANDIDATES[0];
}

function parseEnv(content: string): EnvMap {
  const map: EnvMap = {};
  content
    .split(/\r?\n/)
    .map((line) => line.trim())
    .forEach((line) => {
      if (!line || line.startsWith("#")) return;
      const idx = line.indexOf("=");
      if (idx === -1) return;
      const key = line.slice(0, idx).trim();
      const value = line.slice(idx + 1).trim();
      map[key] = value;
    });
  return map;
}

function serializeEnv(existing: string, updates: EnvMap): string {
  const lines = existing.split(/\r?\n/);
  const seen = new Set<string>();
  const updatedLines = lines.map((line) => {
    const idx = line.indexOf("=");
    if (idx === -1) return line;
    const key = line.slice(0, idx).trim();
    if (key in updates) {
      seen.add(key);
      return `${key}=${updates[key] ?? ""}`;
    }
    return line;
  });

  const missingKeys = Object.keys(updates).filter((key) => !seen.has(key));
  if (missingKeys.length > 0) {
    updatedLines.push(
      "",
      "# Updated via Observability console",
      ...missingKeys.map((key) => `${key}=${updates[key] ?? ""}`)
    );
  }
  return updatedLines.join("\n");
}

async function loadEnvValues(): Promise<EnvMap> {
  const envPath = await pickWritableEnvPath();
  let fileContent = "";
  try {
    fileContent = await fs.readFile(envPath, "utf8");
  } catch {
    // ignore – file may not exist yet.
  }
  const fileMap = parseEnv(fileContent);
  const result: EnvMap = {};
  OBSERVABILITY_ENV_KEYS.forEach((key) => {
    result[key] = fileMap[key] ?? process.env[key] ?? "";
  });
  return result;
}

export async function GET() {
  const values = await loadEnvValues();
  return NextResponse.json({ success: true, values });
}

export async function POST(request: NextRequest) {
  const body = await request.json().catch(() => null);
  if (!body || typeof body !== "object") {
    return NextResponse.json({ success: false, error: "Invalid payload." }, { status: 400 });
  }
  const updates = body.updates as Record<string, unknown>;
  if (!updates || typeof updates !== "object") {
    return NextResponse.json({ success: false, error: "Missing updates object." }, { status: 400 });
  }

  const sanitized: EnvMap = {};
  (Object.keys(updates) as ObservabilityEnvKey[]).forEach((key) => {
    if (!OBSERVABILITY_ENV_KEYS.includes(key)) {
      return;
    }
    const value = updates[key];
    sanitized[key] = typeof value === "string" ? value : value == null ? "" : String(value);
  });

  const envPath = await pickWritableEnvPath();
  let current = "";
  try {
    current = await fs.readFile(envPath, "utf8");
  } catch {
    // file may not exist yet
  }
  const nextContent = serializeEnv(current, sanitized);
  await fs.writeFile(envPath, nextContent, "utf8");

  const merged = await loadEnvValues();
  return NextResponse.json({ success: true, values: merged });
}
