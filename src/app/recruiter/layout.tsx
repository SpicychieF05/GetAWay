"use client";

import { useAccount, Logout } from "@/components/account/AccountGate";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useRef, useState, useSyncExternalStore } from "react";
import {
  CalendarDays,
  ChartNoAxesCombined,
  ChevronRight,
  HardDrive,
  LayoutGrid,
  Menu,
  PanelLeft,
  Settings2,
  SquarePlus,
  Video,
  X,
} from "lucide-react";
import { Brand } from "@/components/Brand";

const pages = [
  { name: "Overview", href: "/recruiter/overview", icon: LayoutGrid },
  { name: "New interview", href: "/recruiter/initialize", icon: SquarePlus },
  { name: "Sessions", href: "/recruiter/sessions", icon: Video },
  { name: "Analytics", href: "/recruiter/analytics", icon: ChartNoAxesCombined },
  { name: "Settings", href: "/recruiter/settings", icon: Settings2 },
];

function localDate() {
  return new Date().toLocaleDateString("en-GB", {
    weekday: "short",
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

function subscribeToDate(refresh: () => void) {
  const timer = setInterval(refresh, 60_000);
  return () => clearInterval(timer);
}

export default function RecruiterLayout({ children }: { children: React.ReactNode }) {
  const account = useAccount();
  const pathname = usePathname();
  const menu = useRef<HTMLDialogElement>(null);
  const [collapsed, setCollapsed] = useState(false);
  const title = pages.find((page) => page.href === pathname)?.name;
  const date = useSyncExternalStore(subscribeToDate, localDate, () => "");

  const rail = (
    <div className="flex h-full flex-col bg-[#101113]">
      <div className="flex h-16 shrink-0 items-center justify-between px-6">
        <Link href="/recruiter/overview" onClick={() => menu.current?.close()}>
          <Brand />
        </Link>
        <button
          className="grid size-10 place-items-center md:hidden"
          aria-label="Close menu"
          onClick={() => menu.current?.close()}
        >
          <X size={18} />
        </button>
      </div>
      <nav className="flex flex-1 flex-col gap-1 overflow-y-auto px-4 py-6" aria-label="Recruiter">
        <p className="mb-2 px-3 text-xs text-muted-foreground">Workspace</p>
        {pages
          .filter((page) => !account || page.href !== "/recruiter/initialize")
          .map(({ name, href, icon: Icon }) => (
            <Link
              key={href}
              href={href}
              aria-current={pathname === href ? "page" : undefined}
              onClick={() => menu.current?.close()}
              className="group flex min-h-11 items-center gap-3 rounded-lg px-3 text-muted-foreground hover:bg-muted hover:text-foreground aria-[current=page]:bg-secondary aria-[current=page]:text-foreground md:min-h-9 last:mt-auto"
            >
              <Icon size={18} className="group-aria-[current=page]:text-primary" />
              {name}
            </Link>
          ))}
      </nav>
      <div className="flex items-center gap-3 border-t px-6 py-5 text-muted-foreground">
        <HardDrive size={18} />
        <div className="min-w-0 break-words">
          <p className="text-sm text-foreground">{account?.profile.company ?? "Local workspace"}</p>
          <p className="mt-1 text-xs">{account?.user.email ?? "Saved in this browser"}</p>
        </div>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-dvh">
      <a
        href="#content"
        className="sr-only focus:not-sr-only focus:fixed focus:z-50 focus:bg-background focus:p-4"
      >
        Skip to content
      </a>
      {!collapsed && (
        <aside className="sticky top-0 hidden h-dvh w-60 shrink-0 border-r md:block">{rail}</aside>
      )}
      <dialog
        ref={menu}
        aria-label="Workspace menu"
        className="fixed inset-y-0 left-0 m-0 h-dvh max-h-none w-72 border-r text-foreground backdrop:bg-black/65"
        onClick={(event) => {
          if (event.target === event.currentTarget) menu.current?.close();
        }}
      >
        {rail}
      </dialog>
      <div className="min-w-0 flex-1">
        <header className="flex h-16 items-center justify-between gap-3 border-b px-4 sm:px-8">
          <div className="flex items-center gap-3">
            <button
              aria-label="Open menu"
              className="-ml-2 grid size-10 place-items-center md:hidden"
              onClick={() => menu.current?.showModal()}
            >
              <Menu size={18} />
            </button>
            <Link href="/recruiter/overview" className="md:hidden">
              <Brand />
            </Link>
            <button
              className="-ml-2 hidden size-9 place-items-center rounded-lg text-muted-foreground hover:bg-secondary hover:text-foreground md:grid"
              aria-label={collapsed ? "Show sidebar" : "Hide sidebar"}
              aria-expanded={!collapsed}
              onClick={() => setCollapsed(!collapsed)}
            >
              <PanelLeft size={18} />
            </button>
            <span className="hidden h-4 border-l md:block" />
            <span className="hidden text-muted-foreground md:inline">Recruiter</span>
            <ChevronRight size={14} className="hidden text-muted-foreground md:block" />
            <span className="hidden md:inline">{title}</span>
          </div>
          <div className="flex items-center gap-2 text-xs text-muted-foreground sm:text-[13px]">
            <CalendarDays size={16} className="hidden sm:block" />
            <span className="hidden sm:inline">{date}</span>
            {account && <Logout />}
          </div>
        </header>
        <main id="content" className="mx-auto max-w-[1440px] space-y-8 px-4 py-6 sm:p-8 lg:p-10">
          {children}
        </main>
      </div>
    </div>
  );
}
