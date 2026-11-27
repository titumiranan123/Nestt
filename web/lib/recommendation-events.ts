export type RecommendationPlacement = {
  productId: string;
  variantId: string;
  rank: number;
  ruleVersion: string;
};

type RecommendationEvent =
  | (RecommendationPlacement & { kind: "impression" | "click" })
  | { kind: "add_to_cart"; productId: string; variantId: string }
  | { kind: "request"; productId: string; outcome: "ok" | "empty" | "error" | "timeout"; durationMs: number };

export function trackRecommendationEvent(event: RecommendationEvent) {
  if (!globalThis.crypto?.randomUUID) return;
  const body = JSON.stringify({ ...event, id: crypto.randomUUID(), occurredAt: Date.now() });
  void fetch("/api/recommendation-events", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body,
    keepalive: true,
  }).catch(() => {});
}
