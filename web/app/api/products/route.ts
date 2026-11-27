import { NextResponse } from "next/server";
import { forwardClientIp, proxyHeaders } from "@/lib/backend-context";

export async function GET(request: Request) {
  const backend = process.env.BACKEND_API_URL?.replace(/\/+$/, "");
  if (!backend) {
    return NextResponse.json({ message: "Product service is not configured" }, { status: 503 });
  }

  try {
    const response = await fetch(`${backend}/products`, { cache: "no-store", headers: forwardClientIp(request.headers) });
    const body = await response.json();
    return NextResponse.json(body, { status: response.status, headers: proxyHeaders(response) });
  } catch {
    return NextResponse.json({ message: "Product service is unavailable" }, { status: 502 });
  }
}
