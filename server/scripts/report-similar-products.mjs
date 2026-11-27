import 'dotenv/config';
import { PrismaClient } from '@prisma/client';

const now = new Date();
const from = new Date(process.argv[2] ?? now.getTime() - 24 * 60 * 60 * 1000);
const to = new Date(process.argv[3] ?? now);

if (!Number.isFinite(from.getTime()) || !Number.isFinite(to.getTime()) || from >= to) {
  console.error('Supply an increasing ISO start and end time.');
  process.exitCode = 1;
} else {
  const db = new PrismaClient();
  try {
    const cohorts = await db.$queryRaw`
      WITH events AS (
        SELECT * FROM similar_products_events
        WHERE received_at >= ${from} AND received_at < ${to}
      ),
      exposures AS (
        SELECT cohort, session_id, min(occurred_at) AS first_impression
        FROM events WHERE kind = 'impression'
        GROUP BY cohort, session_id
      ),
      carts AS (
        SELECT cart.cohort, cart.session_id, EXISTS (
          SELECT 1 FROM events AS click
          WHERE click.kind = 'click' AND click.cohort = cart.cohort
            AND click.session_id = cart.session_id AND click.variant_id = cart.variant_id
            AND click.occurred_at BETWEEN cart.occurred_at - interval '30 minutes' AND cart.occurred_at
        ) AS attributed
        FROM events AS cart
        JOIN exposures USING (cohort, session_id)
        WHERE cart.kind = 'add_to_cart' AND cart.occurred_at >= exposures.first_impression
      ),
      totals AS (
        SELECT cohort,
          count(*) FILTER (WHERE kind = 'impression') AS impressions,
          count(*) FILTER (WHERE kind = 'click') AS clicks,
          count(DISTINCT session_id) FILTER (WHERE kind = 'impression') AS exposed_sessions,
          count(DISTINCT session_id) FILTER (WHERE kind = 'click') AS clicked_sessions,
          count(*) FILTER (WHERE kind = 'request') AS requests,
          count(*) FILTER (WHERE kind = 'request' AND outcome = 'empty') AS empty_responses,
          count(*) FILTER (WHERE kind = 'request' AND outcome = 'error') AS errors,
          count(*) FILTER (WHERE kind = 'request' AND outcome = 'timeout') AS timeouts,
          round(percentile_cont(0.95) WITHIN GROUP (ORDER BY duration_ms)
            FILTER (WHERE kind = 'request')) AS p95_request_ms
        FROM events GROUP BY cohort
      ),
      conversions AS (
        SELECT cohort,
          count(DISTINCT session_id) AS add_to_cart_sessions,
          count(DISTINCT session_id) FILTER (WHERE attributed) AS attributed_sessions
        FROM carts GROUP BY cohort
      )
      SELECT groups.cohort::text,
        coalesce(impressions, 0) AS impressions, coalesce(clicks, 0) AS clicks,
        coalesce(exposed_sessions, 0) AS exposed_sessions,
        coalesce(clicked_sessions, 0) AS clicked_sessions,
        coalesce(add_to_cart_sessions, 0) AS add_to_cart_sessions,
        coalesce(attributed_sessions, 0) AS attributed_sessions,
        round(coalesce(clicked_sessions, 0)::numeric / nullif(exposed_sessions, 0), 4)::float AS click_rate,
        round(coalesce(add_to_cart_sessions, 0)::numeric / nullif(exposed_sessions, 0), 4)::float AS add_to_cart_rate,
        round(coalesce(attributed_sessions, 0)::numeric / nullif(exposed_sessions, 0), 4)::float AS attributed_rate,
        coalesce(requests, 0) AS requests, coalesce(empty_responses, 0) AS empty_responses,
        coalesce(errors, 0) AS errors, coalesce(timeouts, 0) AS timeouts, p95_request_ms
      FROM (VALUES ('control'::"SimilarProductsCohort"), ('treatment'::"SimilarProductsCohort")) AS groups(cohort)
      LEFT JOIN totals USING (cohort)
      LEFT JOIN conversions USING (cohort)
      ORDER BY groups.cohort
    `;
    console.log(JSON.stringify({ from, to, cohorts },
      (_key, value) => typeof value === 'bigint' ? Number(value) : value, 2));
  } catch (error) {
    const code = error?.code ?? error?.errorCode;
    const safeCode = /^P\d{4}$/.test(code) ? ` (${code})` : '';
    console.error(`Similar Products report failed${safeCode}. Check database connectivity and the telemetry migration.`);
    process.exitCode = 1;
  } finally {
    await db.$disconnect();
  }
}
