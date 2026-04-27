"use client";

type ProfileAvatarProps = {
  name: string;
  photoDataUrl?: string | null;
  sizeClassName?: string;
  textClassName?: string;
};

function getInitials(name: string) {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part.charAt(0).toUpperCase())
    .join("") || "?";
}

export function ProfileAvatar({
  name,
  photoDataUrl,
  sizeClassName = "h-16 w-16",
  textClassName = "text-lg",
}: ProfileAvatarProps) {
  if (photoDataUrl) {
    return (
      <div className={`${sizeClassName} overflow-hidden rounded-full border border-white/60 bg-white shadow-sm`}>
        <img src={photoDataUrl} alt={`${name} profile`} className="h-full w-full object-cover" />
      </div>
    );
  }

  return (
    <div
      className={`${sizeClassName} flex items-center justify-center rounded-full border border-[var(--border)] bg-[var(--secondary)] font-semibold text-[var(--primary)] shadow-sm ${textClassName}`}
      aria-label={`${name} avatar`}
    >
      {getInitials(name)}
    </div>
  );
}
