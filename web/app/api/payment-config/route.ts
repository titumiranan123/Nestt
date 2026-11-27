import { NextResponse } from "next/server";
import { forwardClientIp, proxyHeaders } from "@/lib/backend-context";

export async function GET(request: Request) {
  const backend = process.env.BACKEND_API_URL?.replace(/\/+$/, "");
  if (!backend) return NextResponse.json({ sslCommerzEnabled: false });

  try {
    const response = await fetch(`${backend}/payments/config`, { cache: "no-store", headers: forwardClientIp(request.headers) });
    if (response.status === 429) return NextResponse.json({ message: "Too many requests. Try again later." }, { status: 429, headers: proxyHeaders(response) });
    if (!response.ok) return NextResponse.json({ sslCommerzEnabled: false });
    const config = await response.json();
    return NextResponse.json({ sslCommerzEnabled: config?.sslCommerzEnabled === true });
  } catch {
    return NextResponse.json({ sslCommerzEnabled: false });
  }
}
