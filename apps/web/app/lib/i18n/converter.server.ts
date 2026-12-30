import * as OpenCC from "opencc-js";
import type { Locale } from "./types.ts";
import { fixTwOverConversion } from "./tw-fixup.ts";


let converterTw: ((text: string) => string) | null = null;
const twMemo = new Map<string, string>();
const TW_MEMO_MAX = 2000;

function getTwConverter() {
  if (!converterTw) {
    const raw = OpenCC.Converter({ from: "cn", to: "twp" });
    converterTw = (text: string) => {
      if (text.length <= 200) {
        const hit = twMemo.get(text);
        if (hit !== undefined) return hit;
        const out = fixTwOverConversion(raw(text));
        if (twMemo.size >= TW_MEMO_MAX) twMemo.delete(twMemo.keys().next().value!);
        twMemo.set(text, out);
        return out;
      }
      return fixTwOverConversion(raw(text));
    };
  }
  return converterTw;
}

const HAS_ZH = /[\u4e00-\u9fa5]/;

export function toTraditional(text: string): string {
  if (!text || !HAS_ZH.test(text)) return text;
  return getTwConverter()(text);
}

export function localizeData<T>(data: T, locale: Locale): T {
  if (locale !== "zh-TW" || data === null || data === undefined) return data;

  const cv = getTwConverter();

  function convert(item: any, key?: string): any {
    if (typeof item === "string") {
      if (!HAS_ZH.test(item)) return item;
      // Skip IDs, URLs, ISO dates, hashes, slugs, keys
      if (
        key &&
        (key.endsWith("Id") ||
          key.endsWith("Url") ||
          key.endsWith("At") ||
          key === "id" ||
          key === "url" ||
          key === "href" ||
          key === "slug" ||
          key === "key" ||
          key === "hash" ||
          key === "model" ||
          key === "cursor" ||
          key === "code" ||
          key === "color")
      ) {
        return item;
      }
      return cv(item);
    }
    if (Array.isArray(item)) {
      return item.map((sub) => convert(sub, key));
    }
    if (item && typeof item === "object") {
      const res: Record<string, any> = {};
      for (const [k, v] of Object.entries(item)) {
        res[k] = convert(v, k);
      }
      return res;
    }
    return item;
  }

  return convert(data);
}
