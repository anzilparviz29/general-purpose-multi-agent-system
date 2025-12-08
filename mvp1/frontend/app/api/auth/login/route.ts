import { NextRequest, NextResponse } from "next/server";
import crypto from "crypto";

const ADMIN_USER = "admin";
const ADMIN_PASS = "admin123";
const JWT_SECRET = process.env.JWT_SECRET || "dev-secret-change-me";
const TOKEN_TTL_SECONDS = 60 * 60 * 8; // 8 hours

function signToken(username: string): string {
  const exp = Math.floor(Date.now() / 1000) + TOKEN_TTL_SECONDS;
  const payload = `${username}|${exp}`;
  const hmac = crypto.createHmac("sha256", JWT_SECRET).update(payload).digest("hex");
  const body = Buffer.from(payload).toString("base64url");
  return `${body}.${hmac}`;
}

function verifyToken(token: string): boolean {
  const parts = token.split(".");
  if (parts.length !== 2) return false;
  const [body, sig] = parts;
  const payload = Buffer.from(body, "base64url").toString("utf-8");
  const hmac = crypto.createHmac("sha256", JWT_SECRET).update(payload).digest("hex");
  if (!crypto.timingSafeEqual(Buffer.from(hmac), Buffer.from(sig))) return false;
  const [, expStr] = payload.split("|");
  const exp = Number(expStr || 0);
  return exp > Math.floor(Date.now() / 1000);
}

export function POST(request: NextRequest) {
  try {
    const body = request.json ? request.json() : null;
    return Promise.resolve(body).then((payload: any) => {
      const username = (payload?.username || "").toString();
      const password = (payload?.password || "").toString();
      if (username !== ADMIN_USER || password !== ADMIN_PASS) {
        return NextResponse.json({ success: false, error: "Invalid credentials" }, { status: 401 });
      }
      const token = signToken(username);
      const resp = NextResponse.json({ success: true });
      const hostname = request.nextUrl.hostname || "";
      const isLocal = hostname === "localhost" || hostname === "127.0.0.1";
      const secure = process.env.NODE_ENV === "production" && !isLocal;
      resp.cookies.set("auth_token", token, {
        httpOnly: true,
        secure,
        sameSite: "lax",
        path: "/",
        maxAge: TOKEN_TTL_SECONDS,
      });
      return resp;
    });
  } catch {
    return NextResponse.json({ success: false, error: "Invalid payload" }, { status: 400 });
  }
}

// Utility endpoint to validate existing token (optional)
export function GET(request: NextRequest) {
  const token = request.cookies.get("auth_token")?.value || "";
  if (token && verifyToken(token)) {
    return NextResponse.json({ authenticated: true });
  }
  return NextResponse.json({ authenticated: false }, { status: 401 });
}
