import { createHmac, randomBytes, timingSafeEqual } from "node:crypto";

const OPAQUE_VALUE = /^[A-Za-z0-9_-]{43}$/;

export function getUnsubscribeSigningKey(): string | undefined {
  const key = process.env.MARKETING_UNSUBSCRIBE_SECRET;
  return key && Buffer.byteLength(key) >= 32 ? key : undefined;
}

export function newMarketingUnsubscribeId(): string {
  return randomBytes(32).toString("base64url");
}

function signature(id: string, key: string): Buffer {
  return createHmac("sha256", key).update(`ouein:marketing-unsubscribe:v1:${id}`).digest();
}

export function signMarketingUnsubscribeToken(id: string, key: string): string {
  return `${id}.${signature(id, key).toString("base64url")}`;
}

export function verifyMarketingUnsubscribeToken(token: unknown, key: string): string | undefined {
  if (typeof token !== "string" || token.length !== 87) return undefined;
  const [id, signed] = token.split(".");
  if (!OPAQUE_VALUE.test(id) || !signed || !OPAQUE_VALUE.test(signed)) return undefined;
  const actual = Buffer.from(signed, "base64url");
  if (actual.toString("base64url") !== signed) return undefined;
  return timingSafeEqual(actual, signature(id, key)) ? id : undefined;
}