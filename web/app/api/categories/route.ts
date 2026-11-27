import { NextResponse } from "next/server";
import { fetchPublicCategories } from "@/lib/public-categories";
import { forwardClientIp, proxyHeaders } from "@/lib/backend-context";

export async function GET(request: Request) {
  try {
    const response = await fetchPublicCategories(forwardClientIp(request.headers));
    if (!response) return NextResponse.json({ message: "Category service is not configured" }, { status: 503 });
    const body = await response.json();
    return NextResponse.json(body, { status: response.status, headers: proxyHeaders(response) });
  } catch {
    return NextResponse.json({ message: "Category service is unavailable" }, { status: 502 });
  }
}
