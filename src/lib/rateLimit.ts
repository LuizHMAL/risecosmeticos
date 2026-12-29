import type { NextApiRequest, NextApiResponse } from "next";

interface RateBucket {
  count: number;
  resetAt: number;
}

declare global {
  var __riseRateLimitStore: Map<string, RateBucket> | undefined;
}

function getStore(): Map<string, RateBucket> {
  if (!globalThis.__riseRateLimitStore) {
    globalThis.__riseRateLimitStore = new Map();
  }
  return globalThis.__riseRateLimitStore;
}

export function getClientIp(req: NextApiRequest): string {
  const forwarded = req.headers["x-forwarded-for"];
  if (typeof forwarded === "string" && forwarded.length > 0) {
    return forwarded.split(",")[0].trim();
  }
  return req.socket?.remoteAddress ?? "unknown";
}

export function checkRateLimit(
  req: NextApiRequest,
  res: NextApiResponse,
  opts: { key: string; limit: number; windowMs: number }
): boolean {
  const store = getStore();
  const ip = getClientIp(req);
  const bucketKey = `${opts.key}:${ip}`;
  const now = Date.now();
  const current = store.get(bucketKey);

  if (!current || now > current.resetAt) {
    store.set(bucketKey, { count: 1, resetAt: now + opts.windowMs });
    res.setHeader("X-RateLimit-Limit", String(opts.limit));
    res.setHeader("X-RateLimit-Remaining", String(opts.limit - 1));
    return true;
  }

  if (current.count >= opts.limit) {
    const retryAfterSec = Math.max(1, Math.ceil((current.resetAt - now) / 1000));
    res.setHeader("Retry-After", String(retryAfterSec));
    res.setHeader("X-RateLimit-Limit", String(opts.limit));
    res.setHeader("X-RateLimit-Remaining", "0");
    res.status(429).json({
      detail: `Muitas requisições. Tente novamente em ${retryAfterSec}s.`,
    });
    return false;
  }

  current.count += 1;
  res.setHeader("X-RateLimit-Limit", String(opts.limit));
  res.setHeader("X-RateLimit-Remaining", String(opts.limit - current.count));
  return true;
}
