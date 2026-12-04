import { NextResponse } from "next/server";
import { forwardClientIp, proxyHeaders } from "@/lib/backend-context";

export async function GET(request: Request) {
  const backend = process.env.BACKEND_API_URL?.replace(/\/+$/, "");
  if (!backend) return NextResponse.json({ message: "Navigation service is not configured" }, { status: 503 });
  try {
    const response = await fetch(`${backend}/public/navigation-menus/HEADER`, { cache: "no-store", headers: forwardClientIp(request.headers), signal: AbortSignal.timeout(4000) });
    return NextResponse.json(await response.json(), { status: response.status, headers: proxyHeaders(response, { "Cache-Control": "no-store" }) });
  } catch {
    return NextResponse.json({ message: "Navigation service is unavailable" }, { status: 502 });
  }
}
