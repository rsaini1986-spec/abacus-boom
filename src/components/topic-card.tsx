type TopicCardProps = {
  name: string;
  description: string;
  badge: string;
};

export function TopicCard({ name, description, badge }: TopicCardProps) {
  const isPremium = badge === "Premium";

  return (
    <article className="glass-card rounded-[20px] p-6">
      <div className="mb-4 flex items-center justify-between">
        <span
          className={`rounded-full px-3 py-1 text-xs font-medium ${
            isPremium
              ? "bg-[rgba(217,48,37,0.08)] text-[var(--accent)]"
              : "bg-[var(--secondary)] text-[var(--primary)]"
          }`}
        >
          {badge}
        </span>
      </div>
      <h3 className="text-xl font-semibold tracking-tight">{name}</h3>
      <p className="mt-3 text-sm leading-6 text-[var(--muted)]">{description}</p>
    </article>
  );
}
