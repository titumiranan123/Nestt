import { forwardClientIp, proxyHeaders } from "@/lib/backend-context";

type Context = { params: Promise<{ file: string }> };

export async function GET(request: Request, { params }: Context) {
  const { file } = await params;
  if (!/^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}\.(glb|usdz)$/i.test(file)) {
    return new Response(null, { status: 404 });
  }

  const backend = process.env.BACKEND_API_URL?.replace(/\/+$/, "");
  if (!backend) return new Response(null, { status: 503 });

  const headers = new Headers({ "accept-encoding": "identity" });
  const range = request.headers.get("range");
  if (range) headers.set("range", range);

  try {
    const upstream = await fetch(`${backend}/media/models/${file}`, {
      headers: forwardClientIp(request.headers, headers), method: request.method, cache: "no-store", redirect: "error",
    });
    const responseHeaders = proxyHeaders(upstream);
    for (const name of ["accept-ranges", "content-length", "content-range", "content-type", "x-content-type-options"]) {
      const value = upstream.headers.get(name);
      if (value) responseHeaders.set(name, value);
    }
    return new Response(upstream.body, { status: upstream.status, headers: responseHeaders });
  } catch {
    return new Response(null, { status: 502 });
  }
}

export const HEAD = GET;
