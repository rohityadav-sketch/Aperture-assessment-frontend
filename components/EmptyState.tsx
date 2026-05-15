import Link from 'next/link';

export function EmptyState({
  title,
  body,
  cta,
}: {
  title: string;
  body: string;
  cta?: { href: string; label: string };
}) {
  return (
    <div className="card card-notch p-12 text-center">
      <span className="aperture-mark text-ink-400 mx-auto mb-6" />
      <h3 className="font-display text-2xl text-ink-900 tracking-tightest mb-2">{title}</h3>
      <p className="text-ink-400 max-w-md mx-auto mb-6">{body}</p>
      {cta && (
        <Link href={cta.href} className="btn-primary">
          {cta.label} <span aria-hidden>→</span>
        </Link>
      )}
    </div>
  );
}
