const setupItems = [
  "Topic: Addition & Subtraction",
  "Level: Beginner",
  "Questions: 10",
  "Numbers in each question: 3",
  "Sound style: Indian",
  "Speed: Normal",
];

export function PracticePreview() {
  return (
    <section className="glass-card rounded-[24px] p-6 md:p-8">
      <div className="flex flex-col gap-8 md:flex-row md:items-start md:justify-between">
        <div className="max-w-xl">
          <p className="text-sm font-medium uppercase tracking-[0.16em] text-[var(--muted)]">
            Session Setup
          </p>
          <h3 className="mt-3 text-2xl font-semibold tracking-tight md:text-3xl">
            A parent-friendly setup flow with kid-safe defaults
          </h3>
          <p className="mt-4 text-sm leading-7 text-[var(--muted)]">
            Every practice session can be tuned for voice, speed, difficulty, and number
            complexity before the child hears the first prompt.
          </p>
        </div>
        <div className="w-full max-w-md rounded-[20px] border border-[var(--border)] bg-[var(--surface-strong)] p-5">
          <div className="mb-4 flex items-center justify-between">
            <p className="font-semibold">Daily Practice</p>
            <span className="rounded-full bg-[var(--secondary)] px-3 py-1 text-xs font-medium text-[var(--primary)]">
              Ready
            </span>
          </div>
          <ul className="space-y-3 text-sm text-[var(--muted)]">
            {setupItems.map((item) => (
              <li key={item} className="rounded-[16px] border border-[var(--border)] bg-white px-4 py-3">
                {item}
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}
