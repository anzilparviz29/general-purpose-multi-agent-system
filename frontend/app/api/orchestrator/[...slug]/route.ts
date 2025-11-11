import { NextRequest, NextResponse } from "next/server";

// Force Node runtime and disable static optimization for this proxy
export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// Internal API base the proxy will call from the server side
const INTERNAL_API_BASE = (
  process.env.INTERNAL_API_BASE?.trim() || "http://127.0.0.1:8008"
).replace(/\/$/, "");

const HOP_BY_HOP = new Set([
  "connection",
  "keep-alive",
  "proxy-authenticate",
  "proxy-authorization",
  "te",
  "trailer",
  "transfer-encoding",
  "upgrade",
  "host",
  "content-length",
]);

function filterHeaders(src: Headers) {
  const dst = new Headers();
  src.forEach((v, k) => {
    if (!HOP_BY_HOP.has(k.toLowerCase())) dst.set(k, v);
  });
  return dst;
}

function buildUrl(slug: string[] = [], req: NextRequest) {
  const path = slug.join("/");
  const qs = req.nextUrl.searchParams.toString();
  const base = path ? `${INTERNAL_API_BASE}/${path}` : INTERNAL_API_BASE;
  return qs ? `${base}?${qs}` : base;
}

async function proxy(req: NextRequest, slug: string[] = []) {
  const url = buildUrl(slug, req);
  const method = req.method.toUpperCase();
  const body = ["GET", "HEAD"].includes(method) ? undefined : Buffer.from(await req.arrayBuffer());

  const upstream = await fetch(url, {
    method,
    headers: filterHeaders(req.headers),
    body,
  });

  const headers = filterHeaders(upstream.headers);
  const data = await upstream.arrayBuffer();
  return new NextResponse(data, { status: upstream.status, headers });
}

export async function GET(req: NextRequest, ctx: { params: { slug?: string[] } }) {
  return proxy(req, ctx.params.slug);
}
export async function POST(req: NextRequest, ctx: { params: { slug?: string[] } }) {
  return proxy(req, ctx.params.slug);
}
export async function PUT(req: NextRequest, ctx: { params: { slug?: string[] } }) {
  return proxy(req, ctx.params.slug);
}
export async function PATCH(req: NextRequest, ctx: { params: { slug?: string[] } }) {
  return proxy(req, ctx.params.slug);
}
export async function DELETE(req: NextRequest, ctx: { params: { slug?: string[] } }) {
  return proxy(req, ctx.params.slug);
}
export async function OPTIONS(req: NextRequest, ctx: { params: { slug?: string[] } }) {
  return proxy(req, ctx.params.slug);
}

