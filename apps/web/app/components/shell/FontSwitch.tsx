import { useEffect, useState } from "react";
import { IconFont } from "../icons";
import { useI18n } from "../../lib/i18n";
import { setFontPreference, useFontPreference, type FontPreference } from "../../lib/local-state";

/** Display font switch: 2-way segmented pill (default) or compact single-button toggle (icon). */
export function FontSwitch({ className = "", variant = "default" }: { className?: string; variant?: "default" | "icon" }) {
  const pref = useFontPreference();
  const { t, locale } = useI18n();
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);

  const current: FontPreference = !mounted ? "jetgothic" : pref;
  const enabled = current === "jetgothic";

  const choose = (next: FontPreference) => {
    setFontPreference(next);
    document.documentElement.setAttribute("data-font", next);
  };

  if (variant === "icon") {
    const next: FontPreference = enabled ? "default" : "jetgothic";
    const statusText = enabled ? t("settings.font_jetgothic") : t("settings.font_default");
    const actionHint = locale === "en"
      ? (enabled ? "Click to switch to default font" : "Click to enable JetGothic")
      : locale === "zh-CN"
        ? (enabled ? "点击关闭 JetGothic" : "点击开启 JetGothic")
        : (enabled ? "點擊關閉 JetGothic" : "點擊開啟 JetGothic");
    const label = `${t("settings.font")}：${statusText}（${actionHint}）`;

    return (
      <button
        type="button"
        aria-pressed={enabled}
        onClick={() => choose(next)}
        title={label}
        aria-label={label}
        className={`relative flex size-8 shrink-0 items-center justify-center rounded-full border transition-colors ${
          enabled
            ? "border-saffron/60 bg-saffron/20 text-ink hover:border-saffron hover:bg-saffron/30 dark:border-saffron/45 dark:bg-saffron/15 dark:hover:bg-saffron/25"
            : "border-line bg-bg-sunk text-ink-4 hover:border-line-strong hover:bg-surface hover:text-ink"
        } ${className}`}
      >
        <IconFont size={14} />
      </button>
    );
  }

  const options: Array<{ key: FontPreference; label: string }> = [
    { key: "jetgothic", label: t("settings.font_jetgothic") },
    { key: "default", label: t("settings.font_default") },
  ];
  const index = options.findIndex((o) => o.key === current);

  return (
    <div role="radiogroup" aria-label={t("settings.font")} className={`relative grid h-[34px] grid-cols-2 rounded-full border border-line bg-bg-sunk p-[3px] ${className}`}>
      <span
        aria-hidden="true"
        className="absolute inset-y-[3px] left-[3px] w-[calc((100%-6px)/2)] rounded-full border border-line bg-surface shadow-[var(--shadow-card)] transition-transform duration-200 ease-[var(--ease-out-quart)]"
        style={{ transform: `translateX(${index * 100}%)` }}
      />
      {options.map((o) => (
        <button
          key={o.key}
          type="button"
          role="radio"
          aria-checked={current === o.key}
          title={o.label}
          onClick={() => choose(o.key)}
          className={`relative z-10 flex items-center justify-center rounded-full text-[12px] font-medium transition-colors duration-150 ${
            current === o.key ? "font-semibold text-ink" : "text-ink-4 hover:text-ink-2"
          }`}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}
