import type { LbPrice } from "@888news/contracts/leaderboard";
import { beijingDate, beijingTime } from "@888news/contracts/time";

export type LbCurrency = "TWD" | "USD";

export interface PriceFlowSpec {
  value: number;
  prefix: string;
  format: {
    minimumFractionDigits?: number;
    maximumFractionDigits?: number;
  };
}

/** Numeric value + Intl format options that match `formatPrice` for `<NumberFlow>`. */
export function priceFlowSpec(v: number, currency: LbCurrency = "TWD"): PriceFlowSpec {
  if (currency === "USD") {
    if (v >= 0.01) {
      return { value: v, prefix: "$", format: { minimumFractionDigits: 2, maximumFractionDigits: 2 } };
    }
    return { value: Number(v.toPrecision(3)), prefix: "$", format: { maximumFractionDigits: 6 } };
  }
  if (v >= 100) {
    return { value: Math.round(v), prefix: "NT$", format: { maximumFractionDigits: 0 } };
  }
  if (v >= 10) {
    return { value: v, prefix: "NT$", format: { minimumFractionDigits: 1, maximumFractionDigits: 1 } };
  }
  if (v >= 0.1) {
    return { value: v, prefix: "NT$", format: { minimumFractionDigits: 2, maximumFractionDigits: 2 } };
  }
  return { value: Number(v.toPrecision(3)), prefix: "NT$", format: { maximumFractionDigits: 6 } };
}

export function formatPrice(v: number | null | undefined, currency: LbCurrency = "TWD"): string {
  if (v == null || !Number.isFinite(v) || v < 0) return "—";
  if (v === 0) return "免費";
  if (currency === "USD") {
    if (v >= 0.01) return `$${v.toFixed(2)}`;
    return `$${Number(v.toPrecision(3))}`;
  }
  if (v >= 100) return `NT$${Math.round(v).toLocaleString("en-US")}`;
  if (v >= 10) return `NT$${v.toFixed(1)}`;
  if (v >= 0.1) return `NT$${v.toFixed(2)}`;
  return `NT$${Number(v.toPrecision(3))}`;
}

export function getPriceValue(p: LbPrice | null | undefined, field: "cached" | "input" | "output", currency: LbCurrency = "TWD"): number | null {
  if (!p) return null;
  if (currency === "USD") {
    if (field === "cached") return p.cachedUsd ?? (p.currency === "USD" ? p.cached : (p.cachedCny != null ? p.cachedCny / 7.2 : null));
    if (field === "input") return p.inputUsd ?? (p.currency === "USD" ? p.input : (p.inputCny != null ? p.inputCny / 7.2 : null));
    return p.outputUsd ?? (p.currency === "USD" ? p.output : (p.outputCny != null ? p.outputCny / 7.2 : null));
  } else {
    if (field === "cached") return p.cachedTwd ?? (p.cachedUsd != null ? p.cachedUsd * 31.5 : (p.currency === "USD" && p.cached != null ? p.cached * 31.5 : (p.cachedCny != null ? (p.cachedCny / 7.2) * 31.5 : null)));
    if (field === "input") return p.inputTwd ?? (p.inputUsd != null ? p.inputUsd * 31.5 : (p.currency === "USD" && p.input != null ? p.input * 31.5 : (p.inputCny != null ? (p.inputCny / 7.2) * 31.5 : null)));
    return p.outputTwd ?? (p.outputUsd != null ? p.outputUsd * 31.5 : (p.currency === "USD" && p.output != null ? p.output * 31.5 : (p.outputCny != null ? (p.outputCny / 7.2) * 31.5 : null)));
  }
}

/** Legacy helper, forwards to TWD/USD formatting to prevent RMB leakage. */
export function yuan(v: number | null | undefined): string {
  return formatPrice(v, "TWD");
}

/** A checked model the vendor sells no paid API for (retired, weights only, free trial only). */
export function noOfficialApi(p: LbPrice | null): boolean {
  return !!p && p.input == null && p.output == null;
}

export function listPrice(v: number | null, currency: LbPrice["currency"] = "USD"): string {
  if (v == null) return "—";
  return currency === "USD" ? `$${Number(v.toPrecision(6))}` : formatPrice(v, "TWD");
}

/** "09/26 20:00" in Taipei time, as the leaderboard has always shown update times. */
export function shortStamp(iso: string | null | undefined): string {
  if (!iso) return "待核實";
  return `${beijingDate(iso).slice(5).replace("-", "/")} ${beijingTime(iso)}`;
}

export function pct(weight: number, digits = 1): string {
  const v = weight * 100;
  return `${Number(v.toFixed(digits))}%`;
}

/** Always one decimal, as the shared-evidence tables print weights ("5.0%"). */
export function pctFixed(weight: number): string {
  return `${(weight * 100).toFixed(1)}%`;
}

export function tokensWan(n: number | null): string {
  if (!n) return "—";
  const w = n / 10000;
  return `${Number(w >= 100 ? w.toFixed(1) : w.toFixed(1))}萬`.replace(".0萬", "萬");
}

export function formatTokensVolume(tokens: number | null | undefined): string {
  if (tokens == null || !Number.isFinite(tokens) || tokens <= 0) return "—";
  if (tokens >= 1e12) return `${(tokens / 1e12).toFixed(1)} 兆`;
  if (tokens >= 1e8) return `${(tokens / 1e8).toFixed(1)} 億`;
  if (tokens >= 1e4) return `${(tokens / 1e4).toFixed(1)} 萬`;
  return `${tokens.toLocaleString("en-US")}`;
}

export function formatRequestsCount(count: number | null | undefined): string {
  if (count == null || !Number.isFinite(count) || count <= 0) return "—";
  if (count >= 1e8) return `${(count / 1e8).toFixed(1)} 億`;
  if (count >= 1e4) return `${(count / 1e4).toFixed(1)} 萬`;
  return `${count.toLocaleString("en-US")}`;
}

export function boardHref(key: string): string {
  return key === "overall" ? "/leaderboard" : `/leaderboard/category/${key}`;
}

export function modelHref(slug: string, from?: string | null): string {
  return from && from !== "overall" ? `/leaderboard/${slug}?from=${from}` : `/leaderboard/${slug}`;
}

/** One decimal for the comparative index; a missing score is never shown as zero. */
export function score(value: number | null | undefined): string {
  return value == null || !Number.isFinite(value) ? "—" : value.toFixed(1);
}
