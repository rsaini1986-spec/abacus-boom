import Link from "next/link";
import { AppHeader } from "@/components/app-header";
import { MetricCard } from "@/components/metric-card";
import { PracticePreview } from "@/components/practice-preview";
import { SectionTitle } from "@/components/section-title";
import { TopicCard } from "@/components/topic-card";
import { childStats, parentHighlights, sessionPresets, topics } from "@/lib/content";

export default function HomePage() {
  return (
    <>
      <AppHeader />
      <main className="page-wrap pb-16">
        <section className="grid gap-8 pt-6 md:grid-cols-[1.2fr_0.8fr] md:items-center">
          <div>
            <span className="inline-flex rounded-full bg-[var(--secondary)] px-4 py-2 text-sm font-medium text-[var(--primary)]">
              Voice-guided abacus practice for kids
            </span>
            <h1 className="mt-6 max-w-3xl text-5xl font-semibold tracking-tight md:text-7xl">
              Minimalist practice that helps kids think fast, listen well, and enjoy math.
            </h1>
            <p className="mt-6 max-w-2xl text-lg leading-8 text-[var(--muted)]">
              Abacus Bloom combines calm design, friendly voice prompts, and parent controls
              so children can build focus through daily mental math practice.
            </p>
            <div className="mt-8 flex flex-col gap-3 sm:flex-row">
              <Link
                href="/child"
                className="rounded-full bg-[var(--primary)] px-6 py-3 text-center text-base font-medium text-white transition hover:bg-[var(--primary-strong)]"
              >
                Start Free Practice
              </Link>
              <Link
                href="/parent"
                className="rounded-full border border-[var(--border)] bg-white px-6 py-3 text-center text-base font-medium text-[var(--foreground)]"
              >
                View Parent Dashboard
              </Link>
            </div>
            <div className="mt-10 grid gap-4 sm:grid-cols-3">
              {childStats.map((stat) => (
                <MetricCard key={stat.label} label={stat.label} value={stat.value} />
              ))}
            </div>
          </div>

          <div className="glass-card rounded-[24px] p-6 md:p-8">
            <div className="rounded-[20px] border border-[var(--border)] bg-white p-6">
              <div className="flex items-center justify-between">
                <p className="text-sm font-medium uppercase tracking-[0.16em] text-[var(--muted)]">
                  Today&apos;s Focus
                </p>
                <span className="rounded-full bg-[var(--secondary)] px-3 py-1 text-xs font-medium text-[var(--primary)]">
                  10 min
                </span>
              </div>
              <h2 className="mt-6 text-3xl font-semibold tracking-tight">
                Addition practice with a gentle kid voice and short, clear pauses.
              </h2>
              <div className="mt-6 rounded-[18px] border border-[var(--border)] bg-white p-5">
                <p className="text-sm text-[var(--muted)]">Practice flow</p>
                <ol className="mt-4 space-y-3 text-sm text-[var(--foreground)]">
                  <li className="rounded-[16px] border border-[var(--border)] bg-white px-4 py-3">
                    1. Listen to each number at your chosen speed
                  </li>
                  <li className="rounded-[16px] border border-[var(--border)] bg-white px-4 py-3">
                    2. Type the answer or use the on-screen keypad
                  </li>
                  <li className="rounded-[16px] border border-[var(--border)] bg-white px-4 py-3">
                    3. Review mistakes and keep your streak alive
                  </li>
                </ol>
              </div>
            </div>
          </div>
        </section>

        <section id="topics" className="mt-24">
          <SectionTitle
            eyebrow="Core Topics"
            title="Start with the essentials, then unlock advanced abacus drills."
            description="The topic system is built to grow with the child and with your business. Advanced modules can stay premium while the free plan still feels useful and complete."
          />
          <div className="mt-10 grid gap-5 md:grid-cols-2 xl:grid-cols-3">
            {topics.map((topic) => (
              <TopicCard
                key={topic.slug}
                name={topic.name}
                description={topic.description}
                badge={topic.badge}
              />
            ))}
          </div>
        </section>

        <section id="how-it-works" className="mt-24">
          <PracticePreview />
        </section>

        <section className="mt-24 grid gap-6 md:grid-cols-[0.9fr_1.1fr]">
          <div className="glass-card rounded-[24px] p-6 md:p-8">
            <SectionTitle
              eyebrow="Parent Tools"
              title="A clean parent experience behind the scenes"
              description="Parents need confidence, not clutter. The dashboard centers on progress, session history, and clear upgrade paths."
            />
            <div className="mt-8 space-y-3">
              {parentHighlights.map((highlight) => (
                <div
                  key={highlight}
                  className="rounded-[16px] border border-[var(--border)] bg-white px-4 py-4 text-sm text-[var(--muted)]"
                >
                  {highlight}
                </div>
              ))}
            </div>
          </div>

          <div className="grid gap-4 md:grid-cols-3">
            {sessionPresets.map((preset) => (
              <div key={preset.title} className="glass-card rounded-[20px] p-6">
                <p className="text-sm font-medium text-[var(--primary)]">{preset.title}</p>
                <p className="mt-3 text-sm leading-7 text-[var(--muted)]">{preset.details}</p>
              </div>
            ))}
          </div>
        </section>

        <section id="pricing" className="mt-24">
          <SectionTitle
            eyebrow="Pricing"
            title="A free start that feels real, with premium features that make sense later."
            description="The launch path supports a free starter package, a premium family upgrade, and future expansion into school plans."
          />
          <div className="mt-10 grid gap-5 lg:grid-cols-2">
            <div className="glass-card rounded-[24px] p-8">
              <p className="text-sm font-medium uppercase tracking-[0.16em] text-[var(--muted)]">
                Free Starter
              </p>
              <p className="mt-4 text-4xl font-semibold tracking-tight">$0</p>
              <ul className="mt-6 space-y-3 text-sm text-[var(--muted)]">
                <li>1 child profile</li>
                <li>Addition, subtraction, multiplication, and division basics</li>
                <li>Browser voice playback</li>
                <li>Basic progress dashboard</li>
              </ul>
            </div>
            <div className="glass-card rounded-[24px] p-8">
              <p className="text-sm font-medium uppercase tracking-[0.16em] text-[var(--primary)]">
                Premium Family
              </p>
              <p className="mt-4 text-4xl font-semibold tracking-tight">$12</p>
              <p className="mt-1 text-sm text-[var(--muted)]">per month later</p>
              <ul className="mt-6 space-y-3 text-sm text-[var(--muted)]">
                <li>Multiple child profiles</li>
                <li>Natural voice upgrade</li>
                <li>Square and cube root modules</li>
                <li>Advanced analytics and mistake review</li>
              </ul>
            </div>
          </div>
        </section>
      </main>
    </>
  );
}
