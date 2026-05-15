'use client';

import { useQuery } from '@tanstack/react-query';
import Link from 'next/link';
import { listJobs } from '@/lib/api';
import { DEMO_ORG_ID } from '@/lib/config';
import { StatusPill } from '@/components/StatusPill';
import { EmptyState } from '@/components/EmptyState';
import type { JobSummary } from '@/lib/types';

export default function HomePage() {
  const { data, isLoading, error } = useQuery({
    queryKey: ['jobs', DEMO_ORG_ID],
    queryFn: () => listJobs(DEMO_ORG_ID),
    refetchInterval: 5_000,
  });

  return (
    <div className="max-w-[1400px] mx-auto px-8 py-16">
      <div className="grid grid-cols-12 gap-8 mb-16">
        <div className="col-span-12 lg:col-span-8">
          <p className="text-xs font-mono uppercase tracking-[0.25em] text-ink-400 mb-4">
            Issue · 01 / Jobs
          </p>
          <h1 className="font-display text-7xl text-ink-900 tracking-tightest leading-[0.95]">
            Pipelines<br />
            <span className="italic text-amber-500">in motion.</span>
          </h1>
        </div>
        <div className="col-span-12 lg:col-span-4 flex flex-col justify-end items-start lg:items-end">
          <Link href="/jobs/new" className="btn-primary">
            <span aria-hidden>+</span> New job
          </Link>
        </div>
      </div>

      <section>
        <header className="flex items-end justify-between border-b border-ink-900 pb-3 mb-6">
          <h2 className="font-display text-3xl tracking-tightest text-ink-900">
            Recent activity
          </h2>
          <span className="text-xs font-mono text-ink-400">polling · 5s</span>
        </header>

        {isLoading && <SkeletonRows />}

        {error && (
          <div className="card p-8 border-rust">
            <p className="font-mono text-sm text-rust">
              Couldn{`'`}t load jobs. {(error as Error).message}
            </p>
            <p className="text-sm text-ink-400 mt-2">
              Make sure NEXT_PUBLIC_API_URL is set in .env.local and the backend is deployed.
            </p>
          </div>
        )}

        {data?.jobs?.length === 0 && (
          <EmptyState
            title="No jobs yet"
            body="Create your first bulk processing job. Upload images, define a pipeline, watch it run."
            cta={{ href: '/jobs/new', label: 'Create a job' }}
          />
        )}

        {data && data.jobs.length > 0 && (
          <div className="space-y-3">
            {data.jobs.map((job, i) => (
              <JobRow key={job.jobId} job={job} index={i} />
            ))}
          </div>
        )}
      </section>
    </div>
  );
}

function JobRow({ job, index }: { job: JobSummary; index: number }) {
  const pct =
    job.totalImages === 0
      ? 0
      : Math.round(((job.completedImages + job.failedImages) / job.totalImages) * 100);

  return (
    <Link
      href={`/jobs/${job.jobId}`}
      className="card card-notch fade-in-up block hover:border-ink-900 transition-colors"
      style={{ animationDelay: `${index * 60}ms` }}
    >
      <div className="grid grid-cols-12 gap-6 p-6 items-center">
        <div className="col-span-12 md:col-span-4">
          <p className="font-mono text-xs text-ink-400 mb-1">JOB · {job.jobId.slice(0, 8)}</p>
          <p className="font-display text-xl text-ink-900 tracking-tightest">
            {job.totalImages} {job.totalImages === 1 ? 'image' : 'images'}
            <span className="text-ink-400"> · </span>
            <span className="italic">{job.pipeline.length}-step pipeline</span>
          </p>
        </div>

        <div className="col-span-12 md:col-span-3 flex flex-wrap gap-1">
          {job.pipeline.slice(0, 3).map((p, i) => (
            <span key={i} className="text-xs font-mono px-2 py-0.5 bg-ink-100 text-ink-600">
              {p.filterRef}
            </span>
          ))}
          {job.pipeline.length > 3 && (
            <span className="text-xs font-mono px-2 py-0.5 text-ink-400">
              +{job.pipeline.length - 3}
            </span>
          )}
        </div>

        <div className="col-span-6 md:col-span-3">
          <div className="flex items-center gap-3">
            <div className="flex-1 h-px bg-ink-200 relative">
              <div
                className="absolute left-0 top-0 h-px bg-ink-900 transition-all"
                style={{ width: `${pct}%` }}
              />
            </div>
            <span className="font-mono text-xs text-ink-600 tabular-nums">{pct}%</span>
          </div>
          <p className="text-xs font-mono text-ink-400 mt-1">
            {job.completedImages}✓
            {job.failedImages > 0 && <span className="text-rust"> · {job.failedImages}✗</span>}
          </p>
        </div>

        <div className="col-span-6 md:col-span-2 flex justify-end">
          <StatusPill status={job.status} />
        </div>
      </div>
    </Link>
  );
}

function SkeletonRows() {
  return (
    <div className="space-y-3">
      {[0, 1, 2].map((i) => (
        <div key={i} className="card p-6 animate-pulse">
          <div className="h-4 bg-ink-100 w-1/4 mb-3" />
          <div className="h-6 bg-ink-100 w-1/2" />
        </div>
      ))}
    </div>
  );
}
