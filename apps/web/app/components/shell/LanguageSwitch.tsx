import { useEffect, useRef, useState } from "react";
import { useI18n, type Locale } from "../../lib/i18n";
import { isImeComposing } from "../../lib/ime";
import { IconCheck, IconLanguage } from "../icons";
import { Presence } from "../ui/Presence";

const OPTIONS: Array<{ key: Locale; label: string; short: string }> = [
  { key: "zh-TW", label: "繁體中文", short: "繁" },
  { key: "en", label: "English", short: "EN" },
  { key: "zh-CN", label: "簡體中文", short: "簡" },
];

export function LanguageSwitch({
  className = "",
  variant = "default",
  placement = "up",
}: {
  className?: string;
  variant?: "default" | "compact" | "icon";
  placement?: "up" | "down";
}) {
  const { locale, setLocale, t } = useI18n();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (variant !== "icon" || !open) return;
    const onDown = (e: PointerEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !isImeComposing(e)) setOpen(false);
    };
    document.addEventListener("pointerdown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open, variant]);

  if (variant === "icon") {
    const active = OPTIONS.find((o) => o.key === locale) ?? OPTIONS[0]!;
    const label = `${t("settings.language")}：${active.label}`;
    return (
      <div ref={ref} className={`relative ${className}`}>
        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          title={label}
          aria-label={label}
          aria-haspopup="menu"
          aria-expanded={open}
          className={`flex size-8 shrink-0 items-center justify-center rounded-full border transition-colors ${
            open
              ? "border-line-strong bg-surface text-ink"
              : "border-line bg-bg-sunk text-ink-2 hover:border-line-strong hover:bg-surface hover:text-ink"
          }`}
        >
          <IconLanguage size={15} />
        </button>
        <Presence show={open} enter="anim-drop-in" exit="anim-drop-out" duration={140}>
          <div
            role="menu"
            aria-label={t("settings.language")}
            className={`absolute left-0 z-50 min-w-[132px] overflow-hidden rounded-tile border border-line bg-raised py-1 shadow-[var(--shadow-pop)] ${
              placement === "up" ? "bottom-10 origin-bottom-left" : "top-10 origin-top-left"
            }`}
          >
            {OPTIONS.map((o) => {
              const selected = locale === o.key;
              return (
                <button
                  key={o.key}
                  type="button"
                  role="menuitemradio"
                  aria-checked={selected}
                  onClick={() => {
                    setOpen(false);
                    if (!selected) setLocale(o.key);
                  }}
                  className={`flex w-full items-center justify-between gap-2 px-3 py-1.5 text-left text-[13px] transition-colors hover:bg-bg-sunk hover:text-ink ${
                    selected ? "font-semibold text-ink" : "text-ink-2"
                  }`}
                >
                  <span>{o.label}</span>
                  {selected && <IconCheck size={14} className="shrink-0 text-accent" />}
                </button>
              );
            })}
          </div>
        </Presence>
      </div>
    );
  }

  const index = Math.max(0, OPTIONS.findIndex((o) => o.key === locale));
  const compact = variant === "compact";

  return (
    <div
      role="radiogroup"
      aria-label="語言切換 / Language"
      className={`relative grid grid-cols-3 rounded-full border border-line bg-bg-sunk p-[2px] ${compact ? "h-8" : "h-[34px] p-[3px]"} ${className}`}
    >
      <span
        aria-hidden="true"
        className={`absolute rounded-full border border-line bg-surface shadow-[var(--shadow-card)] transition-transform duration-200 ease-[var(--ease-out-quart)] ${
          compact ? "inset-y-[2px] left-[2px] w-[calc((100%-4px)/3)]" : "inset-y-[3px] left-[3px] w-[calc((100%-6px)/3)]"
        }`}
        style={{ transform: `translateX(${index * 100}%)` }}
      />
      {OPTIONS.map((o) => (
        <button
          key={o.key}
          type="button"
          role="radio"
          aria-checked={locale === o.key}
          title={o.label}
          onClick={() => setLocale(o.key)}
          className={`relative z-10 flex items-center justify-center rounded-full font-medium transition-colors duration-150 ${
            compact ? "text-[11.5px]" : "text-[12px]"
          } ${locale === o.key ? "font-semibold text-ink" : "text-ink-4 hover:text-ink-2"}`}
        >
          {o.short}
          <span className="sr-only">{o.label}</span>
        </button>
      ))}
    </div>
  );
}
