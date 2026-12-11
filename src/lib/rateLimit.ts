type RateLimitOptions = {
  limit: number;
  windowMs: number;
};

export type RateLimitResult = {
  allowed: boolean;
  remaining: number;
  retryAfterSeconds: number;
};

const buckets = new Map<string, number[]>();

const MAX_BUCKETS = 5000;

const pruneStaleBuckets = (now: number, windowMs: number) => {
  for (const [key, timestamps] of buckets) {
    if (timestamps.length === 0 || now - timestamps[timestamps.length - 1] >= windowMs) {
      buckets.delete(key);
    }
  }
};

export const checkRateLimit = (
  key: string,
  { limit, windowMs }: RateLimitOptions,
  now: number = Date.now(),
): RateLimitResult => {
  if (buckets.size > MAX_BUCKETS) {
    pruneStaleBuckets(now, windowMs);
  }

  const recent = (buckets.get(key) ?? []).filter((timestamp) => now - timestamp < windowMs);

  if (recent.length >= limit) {
    const retryAfterMs = windowMs - (now - recent[0]);
    buckets.set(key, recent);
    return {
      allowed: false,
      remaining: 0,
      retryAfterSeconds: Math.max(1, Math.ceil(retryAfterMs / 1000)),
    };
  }

  recent.push(now);
  buckets.set(key, recent);

  return {
    allowed: true,
    remaining: limit - recent.length,
    retryAfterSeconds: 0,
  };
};

export const getClientIp = (request: Request): string => {
  const headers = request.headers;

  const netlifyIp = headers.get('x-nf-client-connection-ip');
  if (netlifyIp) return netlifyIp;

  const forwarded = headers.get('x-forwarded-for');
  if (forwarded) return forwarded.split(',')[0]?.trim() || 'unknown';

  return headers.get('x-real-ip') ?? 'unknown';
};
