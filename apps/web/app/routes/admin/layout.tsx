import { FEATURES } from "@888news/industry/features";
import { SITE } from "@888news/industry/site";
import { motion, MotionConfig } from "motion/react";
import { NavLink, Outlet, useLocation, useNavigation, type ShouldRevalidateFunction } from "react-router";
import type { Route } from "./+types/layout";
import { RingMark } from "../../components/Logo";
import { NavigationProgress } from "../../components/shell/Chrome";
import { LanguageSwitch } from "../../components/shell/LanguageSwitch";
import { ThemeSwitch } from "../../components/shell/ThemeSwitch";
import { FontSwitch } from "../../components/shell/FontSwitch";
import type { AdminMe } from "../../features/admin/action";
import { Toaster } from "../../features/admin/toast";
import { adminGet } from "../../lib/admin.server";
import { useI18n } from "../../lib/i18n";

type Counts = Partial<Record<"feedback" | "sources" | "runs" | "monitor", number>>;

export async function loader({ request }: Route.LoaderArgs) {
  const [me, counts] = await Promise.all([adminGet<AdminMe>(request, "/api/admin/me"), adminGet<Counts>(request, "/api/admin/nav-counts").catch(() => ({}) as Counts)]);
  return { me, counts };
}

// Counts follow every navigation and command; the identity does not change.
export const shouldRevalidate: ShouldRevalidateFunction = () => true;

export const meta: Route.MetaFunction = () => [{ title: `${SITE.name} 後台` }, { name: "robots", content: "noindex, nofollow" }];

export const headers: Route.HeadersFunction = () => ({ "Cache-Control": "no-store", "X-Robots-Tag": "noindex, nofollow" });

function NavItem({ to, label, count, tone }: { to: string; label: string; count?: number; tone?: "bad" | "accent" }) {
  return (
    <NavLink to={to} prefetch="intent" className="group relative block">
      {({ isActive }) => (
        <span className={`relative flex items-center justify-between rounded-control px-3 py-[7px] text-[13.5px] transition-colors ${isActive ? "font-medium text-ink" : "text-ink-3 hover:text-ink"}`}>
          {isActive && <motion.span layoutId="admin-nav" className="absolute inset-0 rounded-control bg-surface shadow-sm ring-1 ring-line" transition={{ type: "spring", stiffness: 520, damping: 38 }} />}
          <span className="relative">{label}</span>
          {!!count && (
            <span className={`num relative min-w-5 rounded-full px-1.5 text-center text-[11px] font-semibold leading-5 ${tone === "bad" ? "bg-hot text-hot-contrast" : "bg-accent-soft text-accent"}`}>{count}</span>
          )}
        </span>
      )}
    </NavLink>
  );
}

interface NavItemDef {
  to: string;
  label: string;
  count?: keyof Counts;
  tone?: "bad" | "accent";
}

interface NavGroupDef {
  group: string;
  items: NavItemDef[];
}

export default function AdminLayout({ loaderData }: Route.ComponentProps) {
  const { me, counts } = loaderData;
  const navigation = useNavigation();
  const location = useLocation();
  const { t } = useI18n();

  const nav: NavGroupDef[] = [
    {
      group: t("admin.section.content"),
      items: [
        { to: "/admin/content", label: t("admin.nav.content_diag") },
        { to: "/admin/sources", label: t("admin.nav.sources"), count: "sources" as const, tone: "bad" as const },
        ...(FEATURES.codexResetMonitor ? [{ to: "/admin/monitor", label: t("admin.nav.monitor"), count: "monitor" as const, tone: "accent" as const }] : []),
        { to: "/admin/feedback", label: t("admin.nav.feedback"), count: "feedback" as const, tone: "accent" as const },
      ],
    },
    {
      group: t("admin.section.system"),
      items: [
        { to: "/admin/runs", label: t("admin.nav.runs"), count: "runs" as const, tone: "bad" as const },
        { to: "/admin/models", label: t("admin.nav.models") },
        { to: "/admin/selectbench", label: t("admin.nav.selectbench") },
        { to: "/admin/settings", label: t("admin.nav.settings") },
        { to: "/admin/audit", label: t("admin.nav.audit") },
      ],
    },
  ];
  const flat = nav.flatMap((g) => g.items);

  return (
    <MotionConfig reducedMotion="user">
    <div className="flex min-h-dvh bg-bg">
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:left-3 focus:top-3 focus:z-[70] focus:rounded-control focus:bg-surface focus:px-3 focus:py-2">
        {t("nav.skip_to_content")}
      </a>
      <NavigationProgress active={navigation.state === "loading"} />
      <aside className="sticky top-0 hidden h-dvh w-[216px] shrink-0 flex-col border-r border-line bg-bg-sunk/50 px-3 py-4 lg:flex">
        <a href="/" className="mb-5 flex items-center gap-2 px-2">
          <RingMark className="size-6 text-accent" />
          <span className="text-[15px] font-semibold tracking-tight text-ink">{SITE.name} {t("admin.title")}</span>
        </a>
        <nav aria-label="後台導覽" className="flex-1 space-y-4 overflow-y-auto">
          {nav.map((g) => (
            <div key={g.group}>
              <div className="mb-1 px-3 text-[11.5px] font-medium tracking-wide text-ink-4">{g.group}</div>
              <div className="space-y-0.5">
                {g.items.map((i) => (
                  <NavItem key={i.to} to={i.to} label={i.label} count={i.count ? counts[i.count] : undefined} tone={i.tone} />
                ))}
              </div>
            </div>
          ))}
        </nav>
        <div className="mt-3 space-y-2 border-t border-line px-1 pt-2.5 text-[12.5px] text-ink-3">
          <div className="flex items-center gap-2">
            <LanguageSwitch variant="icon" placement="up" />
            <FontSwitch variant="icon" />
            <ThemeSwitch variant="icon" />
          </div>
          <div className="flex items-center justify-between gap-2 px-1">
            <span className="truncate">{me.name}</span>
            {me.dev && <span className="rounded bg-amber/15 px-1.5 text-[11px] font-medium text-amber">{t("admin.dev_tag")}</span>}
            <form method="post" action="/api/auth/logout" className="shrink-0">
              <button type="submit" className="text-ink-4 hover:text-ink-2">{t("admin.sign_out")}</button>
            </form>
          </div>
        </div>
      </aside>
      <div className="flex min-w-0 flex-1 flex-col">
        <div className="sticky top-0 z-40 border-b border-line bg-bg/85 backdrop-blur lg:hidden">
          <div className="flex items-center justify-between px-4 pt-3">
            <div className="flex items-center gap-2">
              <RingMark className="size-5 text-accent" />
              <span className="text-[14px] font-semibold text-ink">{SITE.name} {t("admin.title")}</span>
              {me.dev && <span className="rounded bg-amber/15 px-1.5 text-[11px] font-medium text-amber">{t("admin.dev_tag")}</span>}
            </div>
            <div className="w-32">
              <LanguageSwitch />
            </div>
          </div>
          <nav aria-label="後台行動版導覽" className="scrollbar-none flex gap-1 overflow-x-auto px-3 py-2">
            {flat.map((i) => {
              const active = location.pathname === i.to || location.pathname.startsWith(`${i.to}/`);
              const n = i.count ? counts[i.count] : 0;
              return (
                <NavLink key={i.to} to={i.to} className={`shrink-0 whitespace-nowrap rounded-full px-3 py-1 text-[13px] ${active ? "bg-ink text-bg" : "text-ink-3"}`}>
                  {i.label}
                  {!!n && <span className="num ml-1 text-[11px] opacity-70">{n}</span>}
                </NavLink>
              );
            })}
          </nav>
        </div>
        <main id="main" className="min-w-0 flex-1">
          <Outlet />
        </main>
      </div>
      <Toaster />
    </div>
    </MotionConfig>
  );
}
