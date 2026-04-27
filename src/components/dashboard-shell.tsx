import Link from "next/link";
import { ReactNode } from "react";

type DashboardShellProps = {
  title: string;
  subtitle: string;
  children: ReactNode;
};

export function DashboardShell({ title, subtitle, children }: DashboardShellProps) {
  return (
    <div className="page-wrap">
      <div className="glass-card mb-8 flex flex-col gap-4 rounded-[24px] p-6 md:flex-row md:items-center md:justify-between">
        <div>
          <Link href="/" className="text-sm font-medium text-[var(--muted)]">
            Back to home
          </Link>
          <h1 className="mt-3 text-3xl font-semibold tracking-tight">{title}</h1>
          <p className="mt-2 max-w-2xl text-sm leading-7 text-[var(--muted)]">{subtitle}</p>
        </div>
        <div className="flex gap-3">
          <button className="rounded-full bg-[var(--secondary)] px-4 py-2 text-sm font-medium text-[var(--foreground)]">
            Free Plan
          </button>
          <button className="rounded-full bg-[var(--primary)] px-4 py-2 text-sm font-medium text-white">
            Upgrade Voice
          </button>
        </div>
      </div>
      {children}
    </div>
  );
}
