import { NextResponse, type NextRequest } from "next/server";
import {
  isRecommendationSession, recommendationSessionCookie, recommendationSessionSeconds,
  similarProductRecommendationsEnabled,
} from "@/lib/recommendation-rollout";

export function proxy(request: NextRequest) {
  if (!similarProductRecommendationsEnabled() ||
    isRecommendationSession(request.cookies.get(recommendationSessionCookie)?.value)) {
    return NextResponse.next();
  }

  const sessionId = crypto.randomUUID();
  request.cookies.set(recommendationSessionCookie, sessionId);
  const response = NextResponse.next({ request: { headers: request.headers } });
  response.cookies.set(recommendationSessionCookie, sessionId, {
    path: "/", httpOnly: true, sameSite: "lax",
    secure: request.nextUrl.protocol === "https:", maxAge: recommendationSessionSeconds,
  });
  return response;
}

export const config = { matcher: "/products/:slug" };
