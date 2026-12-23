import { useEffect, useRef, useState, type CSSProperties } from "react";
import { useI18n } from "../../lib/i18n/index.ts";
import {
  DEFAULT_GARRUL_API,
  GARRUL_SCRIPT_ID,
  resolveGarrulLang,
  type GarrulEmbedConfig,
} from "./comments-helper.ts";

export interface CommentsProps extends GarrulEmbedConfig {
  /** Optional container CSS class name */
  className?: string;
  /** Optional style override */
  style?: CSSProperties;
}

const LOAD_TIMEOUT_MS = 10_000;

export function Comments({
  slug,
  title,
  url,
  published,
  api = DEFAULT_GARRUL_API,
  lang,
  className = "",
  style,
}: CommentsProps) {
  const { locale } = useI18n();
  const resolvedLang = resolveGarrulLang(locale, lang);
  const hostRef = useRef<HTMLDivElement>(null);
  const [status, setStatus] = useState<"loading" | "ready" | "error">("loading");
  const [retryKey, setRetryKey] = useState(0);

  useEffect(() => {
    if (typeof window === "undefined") return;
    setStatus("loading");

    const host = hostRef.current;
    if (host) host.innerHTML = "";

    const baseApi = api.replace(/\/$/, "");
    const scriptSrc = `${baseApi}/embed.js`;

    // Remove any previously inserted embed script so inserting a fresh one triggers Garrul's init()
    const existingScript = document.getElementById(GARRUL_SCRIPT_ID);
    if (existingScript) {
      existingScript.remove();
    }

    let settled = false;
    const isStuckLoading = (el: HTMLElement | null): boolean => {
      if (!el) return true;
      const hasShadow = Boolean(el.shadowRoot && el.shadowRoot.childNodes.length > 0);
      if (hasShadow) {
        const shadowText = (el.shadowRoot?.textContent || "").trim();
        return !shadowText || /^loading comments\.{0,3}$/i.test(shadowText);
      }
      if (el.childNodes.length === 0) return true;
      const text = (el.textContent || "").trim();
      return !text || /^loading comments\.{0,3}$/i.test(text);
    };

    const observer = host
      ? new MutationObserver(() => {
          if (!settled && !isStuckLoading(host)) {
            settled = true;
            setStatus("ready");
          }
        })
      : null;
    if (host && observer) {
      observer.observe(host, { childList: true, subtree: true, characterData: true });
    }

    const timer = window.setTimeout(() => {
      if (!settled && isStuckLoading(hostRef.current)) {
        settled = true;
        setStatus("error");
      }
    }, LOAD_TIMEOUT_MS);

    const script = document.createElement("script");
    script.id = GARRUL_SCRIPT_ID;
    script.src = scriptSrc;
    script.defer = true;
    script.async = true;
    script.dataset.garrulEmbed = "true";
    script.onerror = () => {
      if (!settled) {
        settled = true;
        setStatus("error");
      }
    };

    document.body.appendChild(script);

    return () => {
      window.clearTimeout(timer);
      observer?.disconnect();
      const s = document.getElementById(GARRUL_SCRIPT_ID);
      if (s) {
        s.remove();
      }
    };
  }, [slug, api, title, url, retryKey]);

  return (
    <div key={`${slug}-${retryKey}`} className={`garrul-container w-full ${className}`}>
      {status === "error" ? (
        <div className="flex flex-col items-center justify-center rounded-card border border-line-soft bg-bg-sunk/60 px-5 py-8 text-center">
          <p className="text-[13.5px] text-ink-3">討論區服務暫時無回應，請稍後再試。</p>
          <button
            type="button"
            onClick={() => setRetryKey((k) => k + 1)}
            className="mt-3 inline-flex items-center rounded-full border border-line-strong bg-surface px-4 py-1.5 text-[12.5px] font-medium text-ink-2 transition-colors hover:border-accent hover:text-accent cursor-pointer"
          >
            重新載入討論
          </button>
        </div>
      ) : (
        <div
          ref={hostRef}
          id="garrul"
          data-api={api}
          data-slug={slug}
          data-title={title}
          data-url={url}
          {...(published ? { "data-published": published } : {})}
          data-lang={resolvedLang}
          style={{
            minHeight: status === "ready" ? "220px" : "96px",
            ...style,
          }}
        />
      )}
    </div>
  );
}

export default Comments;
