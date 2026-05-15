'use client';

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { listFilters, updateFilterStatus, approveFilter } from '@/lib/api';
import { StatusPill } from '@/components/StatusPill';
import { EmptyState } from '@/components/EmptyState';
import type { Filter } from '@/lib/types';

export default function AdminReviewPage() {
  const qc = useQueryClient();
  const { data, isLoading } = useQuery({
    queryKey: ['filters'],
    queryFn: listFilters,
  });

  const approve = useMutation({
    mutationFn: ({ filterId, version }: { filterId: string; version: string }) =>
      approveFilter(filterId, version),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['filters'] }),
  });

  const updateStatus = useMutation({
    mutationFn: ({
      filterId,
      version,
      status,
    }: {
      filterId: string;
      version: string;
      status: 'active' | 'deprecated' | 'removed';
    }) => updateFilterStatus(filterId, version, status),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['filters'] }),
  });

  const filters = data?.filters ?? [];
  const pending = filters.filter((f) => f.status === 'pending_review');
  const active = filters.filter((f) => f.status === 'active');
  const deprecated = filters.filter((f) => f.status === 'deprecated');
  const removed = filters.filter((f) => f.status === 'removed');

  return (
    <div className="max-w-[1400px] mx-auto px-8 py-16">
      <header className="mb-12">
        <p className="text-xs font-mono uppercase tracking-[0.25em] text-ink-400 mb-4">
          admin · review
        </p>
        <h1 className="font-display text-7xl text-ink-900 tracking-tightest leading-[0.95]">
          The<br />
          <span className="italic text-amber-500">marketplace,</span> tended.
        </h1>
        <p className="text-ink-600 mt-6 max-w-xl leading-relaxed">
          Approve new submissions, deprecate (30-day grace period), or remove. Approval is
          when the Lambda actually gets created.
        </p>
      </header>

      {isLoading && <p className="font-mono text-sm text-ink-400">loading…</p>}

      {!isLoading && filters.length === 0 && (
        <EmptyState
          title="No filters yet"
          body="Once developers submit filters via /developer/filters/new, they'll appear here."
        />
      )}

      {pending.length > 0 && (
        <PendingSection
          items={pending}
          onApprove={(f) => approve.mutate({ filterId: f.filterId, version: f.version })}
          onReject={(f) =>
            updateStatus.mutate({ filterId: f.filterId, version: f.version, status: 'removed' })
          }
          isApproving={approve.isPending}
        />
      )}

      {active.length > 0 && (
        <FilterSection title="Active" items={active} mutate={updateStatus.mutate} />
      )}
      {deprecated.length > 0 && (
        <FilterSection title="Deprecated" items={deprecated} mutate={updateStatus.mutate} />
      )}
      {removed.length > 0 && (
        <FilterSection title="Removed" items={removed} mutate={updateStatus.mutate} />
      )}

      {/* Errors from mutations */}
      {(approve.error || updateStatus.error) && (
        <div className="mt-8 border border-rust p-4 text-sm text-rust font-mono break-words">
          {(approve.error as Error)?.message || (updateStatus.error as Error)?.message}
        </div>
      )}
    </div>
  );
}

function PendingSection({
  items,
  onApprove,
  onReject,
  isApproving,
}: {
  items: Filter[];
  onApprove: (f: Filter) => void;
  onReject: (f: Filter) => void;
  isApproving: boolean;
}) {
  return (
    <section className="mb-12">
      <header className="flex items-end justify-between border-b-2 border-amber-400 pb-3 mb-6">
        <h2 className="font-display text-3xl tracking-tightest text-amber-500">
          Pending review
        </h2>
        <span className="text-xs font-mono text-amber-500">
          {items.length} awaiting · {isApproving && 'deploying…'}
        </span>
      </header>

      <div className="space-y-4">
        {items.map((f) => (
          <div key={`${f.filterId}-${f.version}`} className="card card-notch p-6 border-amber-400">
            <div className="grid grid-cols-12 gap-6 items-start">
              <div className="col-span-12 md:col-span-5">
                <p className="font-mono text-xs text-ink-400 mb-1">FILTER · {f.filterId}</p>
                <p className="font-display text-2xl text-ink-900 tracking-tightest mb-1">{f.name}</p>
                {f.description && <p className="text-sm text-ink-600 mb-3">{f.description}</p>}
                <div className="flex gap-3 text-xs font-mono text-ink-400">
                  <span>v{f.version}</span>
                  <span>{f.runtime}</span>
                  <span>{f.handler}</span>
                  <span>{f.pricePerInvocation}¢ · {f.revShareBps / 100}% to dev</span>
                </div>
              </div>

              <div className="col-span-12 md:col-span-4">
                <p className="text-xs font-mono uppercase tracking-wider text-ink-400 mb-2">
                  automated checks
                </p>
                {f.reviewChecks ? (
                  <div
                    className={`p-3 border ${
                      f.reviewChecks.passed ? 'border-sage' : 'border-amber-400'
                    } text-xs`}
                  >
                    <p className="font-mono mb-1">
                      {f.reviewChecks.passed ? '✓ passed' : '⚠ has issues'} ·{' '}
                      {(f.reviewChecks.sizeBytes / 1024).toFixed(1)} KB
                    </p>
                    <ul className="space-y-0.5 text-ink-600">
                      {f.reviewChecks.notes.map((n, i) => (
                        <li key={i}>· {n}</li>
                      ))}
                    </ul>
                  </div>
                ) : (
                  <p className="text-xs text-ink-400">no checks recorded</p>
                )}
              </div>

              <div className="col-span-12 md:col-span-3 flex flex-col gap-2">
                <button
                  onClick={() => onApprove(f)}
                  disabled={isApproving}
                  className="btn-primary w-full justify-center text-sm disabled:opacity-50"
                >
                  Approve & deploy
                </button>
                <button
                  onClick={() => {
                    if (confirm(`Reject ${f.name}?`)) onReject(f);
                  }}
                  className="btn-ghost w-full justify-center text-sm"
                >
                  Reject
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}

function FilterSection({
  title,
  items,
  mutate,
}: {
  title: string;
  items: Filter[];
  mutate: (args: { filterId: string; version: string; status: any }) => void;
}) {
  if (items.length === 0) return null;

  return (
    <section className="mb-12">
      <header className="flex items-end justify-between border-b border-ink-900 pb-3 mb-6">
        <h2 className="font-display text-3xl tracking-tightest">{title}</h2>
        <span className="text-xs font-mono text-ink-400">
          {items.length} {items.length === 1 ? 'filter' : 'filters'}
        </span>
      </header>

      <div className="space-y-3">
        {items.map((f, i) => {
          // Calculate end-of-life date for deprecated
          const eolDate = f.deprecatedAt
            ? new Date(new Date(f.deprecatedAt).getTime() + 30 * 86400_000)
                .toISOString()
                .slice(0, 10)
            : null;

          return (
            <div
              key={`${f.filterId}-${f.version}`}
              className="card card-notch fade-in-up p-6 grid grid-cols-12 gap-6 items-center"
              style={{ animationDelay: `${i * 50}ms` }}
            >
              <div className="col-span-12 md:col-span-3">
                <p className="font-mono text-xs text-ink-400 mb-1">FILTER · {f.filterId}</p>
                <p className="font-display text-xl text-ink-900 tracking-tightest">{f.name}</p>
              </div>
              <div className="col-span-6 md:col-span-2">
                <p className="text-xs text-ink-400">Developer</p>
                <p className="font-mono text-sm">{f.developerId}</p>
              </div>
              <div className="col-span-3 md:col-span-1">
                <p className="text-xs text-ink-400">Ver</p>
                <p className="font-mono text-sm">v{f.version}</p>
              </div>
              <div className="col-span-3 md:col-span-2">
                {eolDate ? (
                  <>
                    <p className="text-xs text-ink-400">EOL</p>
                    <p className="font-mono text-xs text-amber-500">{eolDate}</p>
                  </>
                ) : (
                  <>
                    <p className="text-xs text-ink-400">Lambda</p>
                    <p className="font-mono text-xs truncate">{f.lambdaAlias || '—'}</p>
                  </>
                )}
              </div>
              <div className="col-span-6 md:col-span-1">
                <StatusPill status={f.status} />
              </div>
              <div className="col-span-6 md:col-span-3 flex justify-end gap-2">
                {f.status !== 'active' && (
                  <button
                    onClick={() =>
                      mutate({ filterId: f.filterId, version: f.version, status: 'active' })
                    }
                    className="text-xs font-mono px-3 py-1.5 border border-ink-200 hover:border-sage hover:text-sage transition-colors"
                  >
                    activate
                  </button>
                )}
                {f.status !== 'deprecated' && f.status !== 'removed' && (
                  <button
                    onClick={() =>
                      mutate({ filterId: f.filterId, version: f.version, status: 'deprecated' })
                    }
                    className="text-xs font-mono px-3 py-1.5 border border-ink-200 hover:border-amber-500 hover:text-amber-500 transition-colors"
                  >
                    deprecate
                  </button>
                )}
                {f.status !== 'removed' && (
                  <button
                    onClick={() => {
                      if (confirm(`Remove ${f.name} v${f.version}?`)) {
                        mutate({
                          filterId: f.filterId,
                          version: f.version,
                          status: 'removed',
                        });
                      }
                    }}
                    className="text-xs font-mono px-3 py-1.5 border border-ink-200 hover:border-rust hover:text-rust transition-colors"
                  >
                    remove
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
