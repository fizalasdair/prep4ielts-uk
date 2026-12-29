"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useProgress } from "./ProgressProvider";

const LINKS = [
  { href: "/dashboard", label: "Dashboard" },
  { href: "/practice/listening", label: "Listening" },
  { href: "/practice/reading", label: "Reading" },
  { href: "/practice/writing", label: "Writing" },
  { href: "/mocks", label: "Mocks" },
  { href: "/drills", label: "Drills" },
  { href: "/review", label: "Review" },
  { href: "/plan", label: "Plan" },
  { href: "/advice", label: "Advice" },
  { href: "/stats", label: "Stats" },
  { href: "/history", label: "History" },
  { href: "/settings", label: "Settings" },
];

export function SiteHeader() {
  const path = usePathname();
  const { progress } = useProgress();
  if (path.startsWith("/exam")) return null;
  return (
    <header className="border-b border-teal-900/10 bg-[#0f3d4c] text-white">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-3">
        <Link href="/" className="font-semibold tracking-tight">
          Prep4IELTS UK
          <span className="ml-2 text-xs font-normal text-teal-100">GT UKVI · L / R / W</span>
        </Link>
        <nav className="flex flex-wrap gap-x-3 gap-y-1 text-sm" aria-label="Main">
          {LINKS.map((l) => (
            <Link
              key={l.href}
              href={l.href}
              className={path === l.href ? "underline decoration-amber-300" : "text-teal-50 hover:underline"}
            >
              {l.label}
            </Link>
          ))}
        </nav>
        <p className="text-xs text-teal-100">
          {progress.mode ? `${progress.mode === "computer" ? "Computer" : "Paper"} mode` : "Choose a mode"}
          {progress.streak.current ? ` · ${progress.streak.current}-day streak` : ""}
        </p>
      </div>
    </header>
  );
}
