export function Logo({ size = 24 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" aria-hidden>
      <rect width="32" height="32" rx="8" fill="rgb(var(--raised))" stroke="rgb(var(--line))" />
      <path d="M10 11 L22 11 L16 22 Z" fill="none" stroke="rgb(var(--muted))" strokeWidth="1.3" strokeLinejoin="round" />
      <circle cx="10" cy="11" r="3" fill="rgb(var(--accent))" />
      <circle cx="22" cy="11" r="3" fill="rgb(var(--teal))" />
      <circle cx="16" cy="22" r="3" fill="rgb(var(--indigo))" />
    </svg>
  );
}
