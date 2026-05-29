type RateLimitBucket = {
  count: number;
  resetAt: number;
};

type RateLimitResult = {
  allowed: boolean;
  limit: number;
  remaining: number;
  resetAt: number;
};

const globalForRateLimit = globalThis as typeof globalThis & {
  businessFlowRateLimitStore?: Map<string, RateLimitBucket>;
};

const store = globalForRateLimit.businessFlowRateLimitStore ?? new Map<string, RateLimitBucket>();
globalForRateLimit.businessFlowRateLimitStore = store;

export function takeRateLimitSlot(
  key: string,
  limit = 10,
  windowMs = 60_000
): RateLimitResult {
  const now = Date.now();
  const existing = store.get(key);

  if (!existing || existing.resetAt <= now) {
    const resetAt = now + windowMs;
    store.set(key, { count: 1, resetAt });

    return {
      allowed: true,
      limit,
      remaining: limit - 1,
      resetAt,
    };
  }

  if (existing.count >= limit) {
    return {
      allowed: false,
      limit,
      remaining: 0,
      resetAt: existing.resetAt,
    };
  }

  existing.count += 1;

  return {
    allowed: true,
    limit,
    remaining: Math.max(limit - existing.count, 0),
    resetAt: existing.resetAt,
  };
}

export function buildRateLimitKey(merchantId: string, ipAddress: string | null, routeName: string): string {
  return [merchantId, ipAddress ?? "unknown", routeName].join(":");
}