import type { NextRequest } from "next/server";
import { isRecommendationSession, recommendationAnalyticsKey, recommendationCohort, recommendationSessionCookie } from "@/lib/recommendation-rollout";
import { forwardClientIp, proxyHeaders } from "@/lib/backend-context";

const maxEventBytes = 2048;
const headers = { "Cache-Control": "no-store" };

export async function POST(request: NextRequest) {
  const key = recommendationAnalyticsKey();
  const sessionId = request.cookies.get(recommendationSessionCookie)?.value;
  if (!key || !isRecommendationSession(sessionId)) return new Response(null, { headers, status: 204 });
  const fetchSite = request.headers.get("sec-fetch-site");
  const sameOrigin = fetchSite === null
    ? request.headers.get("origin") === request.nextUrl.origin
    : fetchSite === "same-origin";
  if (!sameOrigin ||
    request.headers.get("content-type")?.split(";")[0] !== "application/json") {
    return new Response(null, { headers, status: 403 });
  }

  const reader = request.body?.getReader();
  if (!reader) return new Response(null, { headers, status: 400 });
  let event: unknown;
  try {
    const decoder = new TextDecoder();
    let body = "";
    let size = 0;
    for (;;) {
      const { value, done } = await reader.read();
      if (done) break;
      size += value.byteLength;
      if (size > maxEventBytes) {
        void reader.cancel().catch(() => {});
        return new Response(null, { headers, status: 413 });
      }
      body += decoder.decode(value, { stream: true });
    }
    event = JSON.parse(body + decoder.decode());
  } catch {
    return new Response(null, { headers, status: 400 });
  } finally {
    reader.releaseLock();
  }

  const backend = process.env.BACKEND_API_URL?.replace(/\/+$/, "");
  if (!backend) return new Response(null, { headers, status: 503 });

  try {
    const upstream = await fetch(`${backend}/internal/recommendation-events`, {
      method: "POST", cache: "no-store", signal: AbortSignal.timeout(2500),
      headers: forwardClientIp(request.headers, new Headers({ "Content-Type": "application/json", "x-nestt-analytics-key": key })),
      body: JSON.stringify({ sessionId, cohort: recommendationCohort(sessionId), event }),
    });
    const status = [204, 400, 429].includes(upstream.status) ? upstream.status : 502;
    return new Response(null, { headers: proxyHeaders(upstream, headers), status });
  } catch {
    return new Response(null, { headers, status: 502 });
  }
}
