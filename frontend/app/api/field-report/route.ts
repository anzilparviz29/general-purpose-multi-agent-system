import { NextRequest, NextResponse } from "next/server";

type StructuredFields = {
  site?: string;
  region?: string;
  component?: string;
  component_type?: string;
  issue?: string;
  priority?: string;
  recommendation?: string;
  latitude?: number;
  longitude?: number;
};

const GIS_API_BASE =
  process.env.NEXT_PUBLIC_GIS_API_BASE ||
  process.env.GIS_API_BASE ||
  "http://127.0.0.1:5055";

export async function POST(request: NextRequest) {
  try {
    const payload = (await request.json()) as {
      note?: string;
      ocrText?: string;
      latitude?: number;
      longitude?: number;
      photo?: string | null;
      site?: string;
      region?: string;
    };

    const note = [payload.ocrText, payload.note].filter(Boolean).join("\n").trim();
    const extracted = extractFields(note);

    const latitude = resolveCoordinate(payload.latitude, extracted.latitude);
    const longitude = resolveCoordinate(payload.longitude, extracted.longitude);

    const body = {
      site: payload.site || extracted.site,
      region: payload.region || extracted.region,
      component: extracted.component || extracted.component_type,
      issue: extracted.issue || note || "Field upload",
      priority: extracted.priority || "Medium",
      recommendation: extracted.recommendation,
      latitude,
      longitude,
      note,
      photo: payload.photo,
      fields: extracted
    };

    const response = await fetch(`${GIS_API_BASE}/api/observations`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body)
    });

    const result = await response
      .json()
      .catch(() => ({ error: "Unable to parse GIS response" }));

    if (!response.ok) {
      return NextResponse.json(
        { error: "Failed to update GIS", details: result },
        { status: 502 }
      );
    }

    return NextResponse.json({ success: true, record: result.record, extracted });
  } catch (error) {
    console.error("Field report error", error);
    return NextResponse.json({ error: "Invalid payload" }, { status: 400 });
  }
}

function resolveCoordinate(
  primary?: number,
  fallback?: number
): number | undefined {
  if (typeof primary === "number" && !Number.isNaN(primary)) return primary;
  if (typeof fallback === "number" && !Number.isNaN(fallback)) return fallback;
  return undefined;
}

function extractFields(note?: string): StructuredFields {
  if (!note) return {};
  const normalized = note.replace(/\r\n/g, "\n");
  const lower = normalized.toLowerCase();

  const getValue = (keys: string[]) => {
    for (const key of keys) {
      const regex = new RegExp(`${key}\\s*[:\\-]\\s*(.+)`, "i");
      const match = normalized.match(regex);
      if (match) {
        return match[1].split("\n")[0].trim();
      }
    }
    return undefined;
  };

  const coordinates = findCoordinates(normalized);

  const sentences = normalized
    .split(/[\n.]+/)
    .map((s) => s.trim())
    .filter(Boolean);

  const issue =
    getValue(["issue", "observation", "finding"]) || sentences.slice(0, 2).join(". ");

  const recommendation =
    getValue(["action", "recommendation", "next step"]) ||
    sentences.find((s) => s.startsWith("Recommend")) ||
    undefined;

  return {
    site: getValue(["site", "location"]) || inferSite(lower),
    region: getValue(["region", "area"]),
    component:
      getValue(["component", "asset", "device"]) || inferComponent(lower),
    component_type: getValue(["component type", "equipment"]),
    issue,
    priority: inferPriority(lower),
    recommendation,
    latitude: coordinates?.latitude,
    longitude: coordinates?.longitude
  };
}

function inferSite(text: string): string | undefined {
  if (text.includes("pine river")) return "Pine River Substation";
  if (text.includes("gulf breeze")) return "Gulf Breeze Collector";
  if (text.includes("everglades")) return "Everglades Switching Yard";
  return undefined;
}

function inferComponent(text: string): string | undefined {
  if (text.includes("breaker")) return "Breaker";
  if (text.includes("insulator")) return "Insulator String";
  if (text.includes("tower") || text.includes("structure")) return "Transmission Structure";
  if (text.includes("cable") || text.includes("termination")) return "Feeder Termination";
  return undefined;
}

function inferPriority(text: string): string {
  if (/(critical|immediate|failed)/i.test(text)) return "Critical";
  if (/(high|urgent|hazard)/i.test(text)) return "High";
  if (/(medium|monitor)/i.test(text)) return "Medium";
  return "Low";
}

function findCoordinates(note: string):
  | { latitude: number; longitude: number }
  | undefined {
  const latMatch = /(-?\d{1,2}\.\d+)\s*°?\s*[ns]/i.exec(note);
  const lonMatch = /(-?\d{1,3}\.\d+)\s*°?\s*[ew]/i.exec(note);
  if (latMatch && lonMatch) {
    const lat = parseFloat(latMatch[1]) * (/[s]/i.test(latMatch[0]) ? -1 : 1);
    const lon = parseFloat(lonMatch[1]) * (/[w]/i.test(lonMatch[0]) ? -1 : 1);
    return { latitude: lat, longitude: lon };
  }
  return undefined;
}
