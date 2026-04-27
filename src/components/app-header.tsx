import Link from "next/link";

const navItems = [
  { href: "#topics", label: "Topics" },
  { href: "#how-it-works", label: "How it works" },
  { href: "#pricing", label: "Pricing" },
];

export function AppHeader() {
  return (
    <header className="page-wrap pb-2">
      <div className="glass-card flex items-center justify-between rounded-[24px] px-5 py-4">
        <Link href="/" className="text-lg font-semibold tracking-tight">
          Abacus Bloom
        </Link>
        <nav className="hidden items-center gap-6 text-sm text-[var(--muted)] md:flex">
          {navItems.map((item) => (
            <Link key={item.href} href={item.href}>
              {item.label}
            </Link>
          ))}
        </nav>
        <div className="flex items-center gap-3">
          <Link
            href="/parent"
            className="rounded-full px-4 py-2 text-sm font-medium text-[var(--muted)]"
          >
            Parent Login
          </Link>
          <Link
            href="/child"
            className="rounded-full bg-[var(--primary)] px-4 py-2 text-sm font-medium text-white transition hover:bg-[var(--primary-strong)]"
          >
            Start Free
          </Link>
        </div>
      </div>
    </header>
  );
}
