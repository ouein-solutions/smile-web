export interface RollingRateLimitRule {
  windowMs: number;
  maxAttempts: number;
}

export interface RollingRateLimitResult {
  allowed: boolean;
  remaining: number;
  retryAfterSeconds?: number;
}

const GLOBAL_RATE_LIMIT_STORE_KEY = "__smileWebRollingRateLimitStore__";

type RollingRateLimitStore = Map<string, number[]>;

type GlobalRateLimitState = typeof globalThis & {
  [GLOBAL_RATE_LIMIT_STORE_KEY]?: RollingRateLimitStore;
};

const getRateLimitStore = (): RollingRateLimitStore => {
  const globalState = globalThis as GlobalRateLimitState;
  if (!globalState[GLOBAL_RATE_LIMIT_STORE_KEY]) {
    globalState[GLOBAL_RATE_LIMIT_STORE_KEY] = new Map<string, number[]>();
  }

  return globalState[GLOBAL_RATE_LIMIT_STORE_KEY];
};

const pruneExpiredAttempts = (attempts: readonly number[], windowStartMs: number): number[] =>
  attempts.filter((timestampMs) => timestampMs >= windowStartMs);

const toRetryAfterSeconds = (retryAfterMs: number): number =>
  Math.max(1, Math.ceil(retryAfterMs / 1000));

export function evaluateRollingRateLimit(
  key: string,
  rule: RollingRateLimitRule,
  nowMs: number
): RollingRateLimitResult {
  const store = getRateLimitStore();
  const windowStartMs = nowMs - rule.windowMs;
  const existingAttempts = store.get(key) ?? [];
  const activeAttempts = pruneExpiredAttempts(existingAttempts, windowStartMs);
  store.set(key, activeAttempts);

  if (activeAttempts.length >= rule.maxAttempts) {
    const oldestAttemptMs = activeAttempts[0];
    const retryAfterMs = oldestAttemptMs + rule.windowMs - nowMs;
    return {
      allowed: false,
      remaining: 0,
      retryAfterSeconds: toRetryAfterSeconds(retryAfterMs)
    };
  }

  activeAttempts.push(nowMs);
  store.set(key, activeAttempts);

  return {
    allowed: true,
    remaining: Math.max(0, rule.maxAttempts - activeAttempts.length)
  };
}

export function resetRollingRateLimitStore(): void {
  getRateLimitStore().clear();
}
