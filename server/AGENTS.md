# Backend API routes

The global API policy protects new NestJS routes with JWT authentication and Redis rate limits. Declare `@ApiPolicy('authenticated')` for a new authenticated controller or use the existing authenticated controller policy. For a public read, guest action, auth flow, checkout operation or provider callback, declare the applicable `@ApiPolicy` where the route is defined. Preserve any role, permission, ownership and provider verification required by the endpoint.

Use `@CachePublic` only for public GET responses shared by all callers. Include every response-affecting query parameter in the cache declaration. Mark related write handlers with `@InvalidatePublicCache`. See [API access, rate limits and caching](README.md#api-access-rate-limits-and-caching) for the route patterns and proxy configuration.
