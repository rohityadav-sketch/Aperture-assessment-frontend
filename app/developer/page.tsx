'use client';

import { useQuery } from '@tanstack/react-query';
import Link from 'next/link';
import { listFilters } from '@/lib/api';
import { DEMO_DEVELOPER_ID } from '@/lib/config';
import { StatusPill } from '@/components/StatusPill';
import { EmptyState } from '@/components/EmptyState';

export default function DeveloperPage() {
  const { data, isLoading } = useQuery({
    queryKey: ['filters'],
    queryFn: listFilters,
    refetchInterval: 5_000,
  });

  const myFilters = (data?.filters ?? []).filter((f) => f.developerId === DEMO_DEVELOPER_ID);

  return (
    <div className="max-w-[1400px] mx-auto px-8 py-16">
      <div className="grid grid-cols-12 gap-8 mb-16">
        <div className="col-span-12 lg:col-span-8">
          <p className="text-xs font-mono uppercase tracking-[0.25em] text-ink-400 mb-4">
            developer · portal
          </p>
          <h1 className="font-display text-7xl text-ink-900 tracking-tightest leading-[0.95]">
            Build a<br />
            <span className="italic text-amber-500">filter.</span>
          </h1>
          <p className="text-ink-600 mt-6 max-w-xl leading-relaxed">
            Submit a Lambda package, pin a version, get paid per invocation. Each filter runs in
            an isolated function with no access to anyone else{`'`}s data.
          </p>
        </div>
        <div className="col-span-12 lg:col-span-4 flex flex-col justify-end items-start lg:items-end">
          <Link href="/developer/filters/new" className="btn-primary">
            <span aria-hidden>+</span> Submit filter
          </Link>
        </div>
      </div>

      <section className="card card-notch p-8 mb-12 grid grid-cols-12 gap-6">
        <div className="col-span-12 md:col-span-4">
          <p className="text-xs font-mono uppercase tracking-[0.25em] text-amber-500 mb-2">
            v1.0 contract
          </p>
          <h2 className="font-display text-3xl tracking-tightest text-ink-900">
            Download. Transform. Upload. Done.
          </h2>
        </div>
        <div className="col-span-12 md:col-span-8">
          <pre className="font-mono text-xs bg-paper-deep p-4 border border-ink-200 overflow-x-auto leading-relaxed">
{`{
  "schemaVersion": "1.0",
  "inputUrl":  "<presigned GET>",
  "outputUrl": "<presigned PUT>",
  "params":    { ... },
  "context":   { jobId, imageId, orgId, invocationId }
}`}
          </pre>
        </div>
      </section>

      <section>
        <header className="flex items-end justify-between border-b border-ink-900 pb-3 mb-6">
          <h2 className="font-display text-3xl tracking-tightest">My filters</h2>
          <span className="text-xs font-mono text-ink-400">developer · {DEMO_DEVELOPER_ID}</span>
        </header>

        {isLoading && <p className="font-mono text-sm text-ink-400">loading…</p>}

        {!isLoading && myFilters.length === 0 && (
          <EmptyState
            title="No filters yet"
            body="Submit your first filter. It'll go through automated checks and admin review before going live."
            cta={{ href: '/developer/filters/new', label: 'Submit a filter' }}
          />
        )}

        {myFilters.length > 0 && (
          <div className="space-y-3">
            {myFilters.map((f, i) => (
              <div
                key={`${f.filterId}-${f.version}`}
                className="card card-notch fade-in-up p-6 grid grid-cols-12 gap-6 items-center"
                style={{ animationDelay: `${i * 60}ms` }}
              >
                <div className="col-span-12 md:col-span-4">
                  <p className="font-mono text-xs text-ink-400 mb-1">FILTER · {f.filterId}</p>
                  <p className="font-display text-xl text-ink-900 tracking-tightest">{f.name}</p>
                  {f.description && (
                    <p className="text-sm text-ink-600 mt-1">{f.description}</p>
                  )}
                </div>
                <div className="col-span-6 md:col-span-2">
                  <p className="text-xs text-ink-400">Version</p>
                  <p className="font-mono">v{f.version}</p>
                </div>
                <div className="col-span-6 md:col-span-2">
                  <p className="text-xs text-ink-400">Price</p>
                  <p className="font-mono">{f.pricePerInvocation}¢</p>
                </div>
                <div className="col-span-6 md:col-span-2">
                  <p className="text-xs text-ink-400">Rev share</p>
                  <p className="font-mono">{(f.revShareBps / 100).toFixed(0)}%</p>
                </div>
                <div className="col-span-6 md:col-span-2 flex justify-end">
                  <StatusPill status={f.status} />
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
