import { forwardClientIp, proxyHeaders } from "@/lib/backend-context";
type Context = { params: Promise<{ id: string }> };
export async function GET(request: Request, { params }: Context) {
  const { id } = await params;
  if (!/^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(id)) return new Response(null, { status: 404 });
  const backend = process.env.BACKEND_API_URL?.replace(/\/+$/, "");
  if (!backend) return new Response(null, { status: 503 });
  try {
    const upstream = await fetch(`${backend}/media/${id}`, { headers: forwardClientIp(request.headers), cache: "no-store", redirect: "error", signal: AbortSignal.timeout(10000) });
    const headers = proxyHeaders(upstream);
    for (const key of ["content-type", "content-length", "cache-control", "x-content-type-options"]) { const value = upstream.headers.get(key); if (value) headers.set(key, value); }
    return new Response(upstream.body, { status: upstream.status, headers });
  } catch { return new Response(null, { status: 502 }); }
}
