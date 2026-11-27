import type { NextRequest } from "next/server";
import { isProductRecommendations } from "@/lib/public-recommendations";
import { recommendationCohort, recommendationSessionCookie } from "@/lib/recommendation-rollout";
import { forwardClientIp, proxyHeaders } from "@/lib/backend-context";

const headers = { "Cache-Control": "no-store" };

export async function GET(request: NextRequest, { params }: RouteContext<"/api/products/[slug]/recommendations">) {
  if (recommendationCohort(request.cookies.get(recommendationSessionCookie)?.value) !== "treatment") {
    return Response.json({ message: "Recommendations are disabled" }, { headers, status: 404 });
  }

  const backend = process.env.BACKEND_API_URL?.replace(/\/+$/, "");
  if (!backend) {
    return Response.json({ message: "Recommendation service is unavailable" }, { headers, status: 503 });
  }

  const { slug } = await params;
  const query = new URLSearchParams();
  for (const variantId of request.nextUrl.searchParams.getAll("variantId")) query.append("variantId", variantId);
  const timeout = AbortSignal.timeout(3_000);

  try {
    const upstream = await fetch(`${backend}/products/${encodeURIComponent(slug)}/recommendations?${query}`, {
      cache: "no-store",
      headers: forwardClientIp(request.headers),
      signal: AbortSignal.any([request.signal, timeout]),
    });
    if (upstream.status === 429) {
      return Response.json({ message: "Too many requests. Try again later." }, { headers: proxyHeaders(upstream, headers), status: 429 });
    }
    if (upstream.status === 400 || upstream.status === 404) {
      return Response.json({ message: "Product or variant is unavailable" }, { headers, status: upstream.status });
    }
    if (upstream.ok) {
      const result: unknown = await upstream.json();
      if (isProductRecommendations(result)) return Response.json(result, { headers });
    }
  } catch {
    if (timeout.aborted) {
      return Response.json({ message: "Recommendation service timed out" }, { headers, status: 504 });
    }
  }

  return Response.json({ message: "Recommendation service is unavailable" }, { headers, status: 502 });
}
