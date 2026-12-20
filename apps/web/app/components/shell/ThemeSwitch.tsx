import { useEffect, useState, type ReactNode } from "react";
import { IconMonitor, IconMoon, IconSun } from "../icons";
import { useI18n } from "../../lib/i18n";
import { resolvedTheme, setThemePreference, useThemePreference, type ThemePreference } from "../../lib/local-state";

type Choice = "dark" | "system" | "light";

/** Appearance switch: 3-way segmented pill (default) or compact single-button cycle (icon). */
export function ThemeSwitch({ className = "", variant = "default" }: { className?: string; variant?: "default" | "icon" }) {
  const pref = useThemePreference();
  const { t } = useI18n();
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  const options: Array<{ key: Choice; label: string; icon: ReactNode }> = [
    { key: "dark", label: t("settings.theme_dark"), icon: <IconMoon size={14} /> },
    { key: "system", label: t("settings.theme_system"), icon: <IconMonitor size={14} /> },
    { key: "light", label: t("settings.theme_light"), icon: <IconSun size={14} /> },
  ];
  const current: Choice = !mounted ? "system" : (pref ?? "system");
  const index = options.findIndex((o) => o.key === current);

  const choose = (key: Choice) => {
    const nextPref: ThemePreference = key === "system" ? null : key;
    const apply = () => {
      setThemePreference(nextPref);
      document.documentElement.setAttribute("data-theme", resolvedTheme(nextPref));
    };
    const doc = document as Document & { startViewTransition?: (cb: () => void) => unknown };
    if (doc.startViewTransition && !window.matchMedia("(prefers-reduced-motion: reduce)").matches) doc.startViewTransition(apply);
    else apply();
  };

  if (variant === "icon") {
    const active = options[index] ?? options[1]!;
    const next = options[(index + 1) % options.length]!;
    return (
      <button
        type="button"
        onClick={() => choose(next.key)}
        title={`${t("settings.theme")}：${active.label}（點擊切換為${next.label}）`}
        aria-label={`${t("settings.theme")}：${active.label}，切換為${next.label}`}
        className={`flex size-8 shrink-0 items-center justify-center rounded-full border border-line bg-bg-sunk text-ink-2 transition-colors hover:border-line-strong hover:bg-surface hover:text-ink ${className}`}
      >
        {active.icon}
      </button>
    );
  }

  return (
    <div role="radiogroup" aria-label={t("settings.appearance")} className={`relative grid h-[34px] grid-cols-3 rounded-full border border-line bg-bg-sunk p-[3px] ${className}`}>
      <span
        aria-hidden="true"
        className="absolute inset-y-[3px] left-[3px] w-[calc((100%-6px)/3)] rounded-full border border-line bg-surface shadow-[var(--shadow-card)] transition-transform duration-200 ease-[var(--ease-out-quart)]"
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
          className={`relative z-10 flex items-center justify-center rounded-full transition-colors duration-150 ${current === o.key ? "text-ink" : "text-ink-4 hover:text-ink-2"}`}
        >
          {o.icon}
          <span className="sr-only">{o.label}</span>
        </button>
      ))}
    </div>
  );
}
