import { SITE } from "@888news/industry/site";
import { useEffect, useState } from "react";
import { Link, useLocation } from "react-router";
import { Wordmark } from "../Logo";
import { useChangelogSeen } from "../../lib/local-state";
import { getSidebar, tabIsActive, type NavItem } from "./nav";
import { ThemeSwitch } from "./ThemeSwitch";
import { LanguageSwitch } from "./LanguageSwitch";
import { FontSwitch } from "./FontSwitch";
import { useI18n } from "../../lib/i18n";
import { SidebarPwaInstall } from "./PwaInstall";

/** True while the changelog has an entry newer than the one this reader last opened. */
export function useChangelogDot(latestVersion: string | null): boolean {
  const seen = useChangelogSeen();
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  if (!mounted || !latestVersion) return false;
  return !seen || seen < latestVersion;
}

function SideLink({ item, dot }: { item: NavItem; dot: boolean }) {
  const { pathname } = useLocation();
  const { t } = useI18n();
  // Weekly and monthly reports belong to the daily report entry, as the phone tab bar has it.
  const isActive = tabIsActive(item, pathname);
  const Icon = item.icon;
  return (
    <Link
      to={item.to}
      prefetch="intent"
      aria-current={isActive ? "page" : undefined}
      className={`flex h-10 items-center gap-2.5 rounded-control px-2.5 text-[14px] transition-colors duration-150 ${
        isActive ? "bg-saffron font-semibold text-saffron-ink shadow-sm dark:bg-saffron dark:text-brand-blue" : "font-medium text-ink-3 hover:bg-bg-sunk hover:text-ink"
      }`}
    >
      <span className={`flex w-[22px] shrink-0 justify-center ${isActive ? "text-saffron-ink dark:text-brand-blue" : ""}`}>
        <Icon size={17} />
      </span>
      <span className="min-w-0 truncate">{item.label}</span>
      {dot && item.changelog && <span className="ml-auto size-1.5 shrink-0 rounded-full bg-hot ring-1 ring-white/70 dark:ring-black/50" aria-label={t("nav.new_update")} />}
    </Link>
  );
}

export function Sidebar({ changelogVersion }: { changelogVersion: string | null }) {
  const dot = useChangelogDot(changelogVersion);
  const { t, locale } = useI18n();
  const sidebar = getSidebar(t, locale);

  return (
    <aside className="sticky top-0 hidden h-dvh w-[192px] shrink-0 flex-col border-r border-line bg-sidebar px-2.5 pb-3 pt-4 lg:flex">
      <Link to="/" className="mb-2 flex h-10 items-center gap-2.5 rounded-control px-2 text-ink transition-opacity hover:opacity-85 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-saffron/70" aria-label={SITE.name}>
        <Wordmark size={26} />
        <span className="truncate text-[16px] font-bold tracking-[-0.02em] text-ink">{SITE.name}</span>
      </Link>
      <nav className="-mx-0.5 flex-1 overflow-y-auto px-0.5 scrollbar-none" aria-label="Sidebar navigation">
        {sidebar.map((section) => (
          <div key={section.title}>
            <div className="px-2.5 pb-1 pt-3 text-[11px] text-ink-4">{section.title}</div>
            <div className="flex flex-col gap-0.5">
              {section.items.map((item) => (
                <SideLink key={item.to} item={item} dot={dot} />
              ))}
            </div>
          </div>
        ))}
      </nav>
      <div className="mt-2 border-t border-line-soft pt-2.5">
        <div className="flex items-center gap-2">
          <LanguageSwitch variant="icon" placement="up" />
          <FontSwitch variant="icon" />
          <ThemeSwitch variant="icon" />
          <SidebarPwaInstall variant="icon" />
        </div>
        {SITE.icp && (
          <a href="https://beian.miit.gov.cn/" target="_blank" rel="noopener noreferrer" className="mt-1.5 block px-1 text-[10px] text-ink-4 hover:text-ink-3">
            {SITE.icp}
          </a>
        )}
      </div>
    </aside>
  );
}
