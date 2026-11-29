"use client";

import clsx from "clsx";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect } from "react";
import {
  CirclePlus,
  ClipboardList,
  Gauge,
  Inbox,
  MapPin,
  Scissors,
  Settings,
  Store,
  Tags,
  UserRound,
  Users,
} from "lucide-react";
import { Logo } from "@/components/brand/icons";
import { useHydrated, useI18n } from "@/components/providers";
import { LanguageToggle, ThemeToggle } from "@/components/toggles";
import { Avatar, ErrorState, PageSkeleton } from "@/components/ui";
import { useMe } from "@/lib/queries";
import type { Role, User } from "@/lib/types";

type Item = { path: string; en: string; ar: string; icon: typeof Inbox };

const account: Item = { path: "/account", en: "Account", ar: "حسابي", icon: UserRound };

const NAV: Record<Role, Item[]> = {
  customer: [
    { path: "/customer", en: "Requests", ar: "طلباتي", icon: ClipboardList },
    { path: "/customer/new", en: "New", ar: "طلب جديد", icon: CirclePlus },
    { path: "/customer/addresses", en: "Addresses", ar: "عناويني", icon: MapPin },
    account,
  ],
  tailor: [
    { path: "/tailor", en: "Offers", ar: "العروض", icon: Inbox },
    { path: "/tailor/jobs", en: "Jobs", ar: "الشغل", icon: Scissors },
    { path: "/tailor/prices", en: "Prices", ar: "الأسعار", icon: Tags },
    { path: "/tailor/workshop", en: "Workshop", ar: "الورشة", icon: Store },
    account,
  ],
  admin: [
    { path: "/admin", en: "Overview", ar: "نظرة عامة", icon: Gauge },
    { path: "/admin/tailors", en: "Tailors", ar: "الترزية", icon: Users },
    { path: "/admin/requests", en: "Requests", ar: "الطلبات", icon: ClipboardList },
    { path: "/admin/settings", en: "Settings", ar: "الإعدادات", icon: Settings },
    account,
  ],
};

type FrameProps = { user: User | null; pathname?: string; children: React.ReactNode };

function Frame({ user, pathname = "", children }: FrameProps) {
  const { locale, href, t } = useI18n();
  const items = user ? NAV[user.role] ?? NAV.customer : [];

  const isActive = (item: Item) => {
    const target = href(item.path);
    if (pathname === target) return true;
    // Section roots only match exactly, except for the detail pages that belong to them.
    if (item.path === "/customer") return pathname.startsWith(`${target}/requests`);
    if (item.path === "/tailor") return pathname.startsWith(`${target}/offers`);
    if (item.path === "/admin") return false;
    return pathname.startsWith(`${target}/`);
  };

  return (
    <div className="min-h-dvh lg:grid lg:grid-cols-[16.5rem_1fr]">
      <aside className="twill sticky top-0 hidden h-dvh flex-col text-white lg:flex">
        <Link href={href("/")} className="w-fit px-6 py-6">
          <Logo />
        </Link>
        <nav aria-label={t("Main", "الرئيسية")} className="flex-1 overflow-y-auto">
          <ul className="space-y-1">
            {items.map((item) => (
              <li key={item.path} className="pe-4">
                <Link
                  href={href(item.path)}
                  aria-current={isActive(item) ? "page" : undefined}
                  className={clsx(
                    "flex min-h-12 items-center gap-3 rounded-e-xl ps-6 pe-3 font-semibold",
                    isActive(item) ? "tape-ticks text-tape-ink" : "text-white/75 hover:bg-white/10 hover:text-white",
                  )}
                >
                  <item.icon className="size-5" aria-hidden />
                  {item[locale]}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
        <div className="border-t border-white/15 p-4">
          {user && (
            <Link href={href("/account")} className="mb-2 flex items-center gap-3 rounded-xl p-2 hover:bg-white/10">
              <Avatar name={user.full_name || user.phone} className="bg-white/10!" />
              <span className="min-w-0">
                <span className="block truncate font-semibold">{user.full_name || t("Your account", "حسابك")}</span>
                <span className="block truncate text-sm text-white/60" dir="ltr">
                  {user.phone}
                </span>
              </span>
            </Link>
          )}
          <div className="flex justify-between">
            <LanguageToggle />
            <ThemeToggle />
          </div>
        </div>
      </aside>

      <div className="min-w-0">
        <header className="twill sticky top-0 z-30 flex items-center justify-between px-4 py-2.5 text-white lg:hidden">
          <Link href={href("/")}>
            <Logo />
          </Link>
          <div className="flex">
            <LanguageToggle />
            <ThemeToggle />
          </div>
        </header>
        <div className="tape-ticks h-1.5 lg:hidden" aria-hidden />
        <main className="mx-auto w-full max-w-5xl px-4 pb-28 pt-6 sm:px-8 lg:pb-16 lg:pt-10">{children}</main>
      </div>

      <nav
        aria-label={t("Main", "الرئيسية")}
        className="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-surface pb-[env(safe-area-inset-bottom)] lg:hidden"
      >
        <ul className="mx-auto flex max-w-lg">
          {items.map((item) => (
            <li key={item.path} className="flex-1">
              <Link
                href={href(item.path)}
                aria-current={isActive(item) ? "page" : undefined}
                className={clsx(
                  "relative flex min-h-16 flex-col items-center justify-center gap-0.5 text-[0.72rem] font-semibold",
                  isActive(item) ? "text-primary" : "text-muted",
                )}
              >
                {isActive(item) && <span className="tape-ticks absolute inset-x-3 top-0 h-1.5 rounded-b" aria-hidden />}
                <item.icon className="size-5.5" aria-hidden />
                {item[locale]}
              </Link>
            </li>
          ))}
        </ul>
      </nav>
    </div>
  );
}

function Guarded({ children }: { children: React.ReactNode }) {
  const me = useMe();
  if (me.data) return <RoleGate user={me.data}>{children}</RoleGate>;
  return (
    <Frame user={null}>
      {me.error ? <ErrorState error={me.error} retry={() => me.refetch()} /> : <PageSkeleton />}
    </Frame>
  );
}

function RoleGate({ user, children }: { user: User; children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { href } = useI18n();
  const section = pathname.split("/")[2] ?? "";
  // Any signed-in user may open the tailor application.
  const applying = pathname === href("/tailor/workshop") && user.role === "customer";
  const allowed = section === "account" || section === user.role || applying;

  useEffect(() => {
    if (!allowed) router.replace(href(`/${user.role}`));
  }, [allowed, router, href, user.role]);

  return (
    <Frame user={user} pathname={pathname}>
      {allowed ? children : <PageSkeleton />}
    </Frame>
  );
}

export function AppShell({ children }: { children: React.ReactNode }) {
  const hydrated = useHydrated();
  // Account data is private and live, so the app renders in the browser only.
  // That also keeps `usePathname` out of the prerender of dynamic routes.
  if (!hydrated) {
    return (
      <Frame user={null}>
        <PageSkeleton />
      </Frame>
    );
  }
  return <Guarded>{children}</Guarded>;
}
