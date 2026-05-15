'use client';

import { useQuery } from '@tanstack/react-query';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import { getJob } from '@/lib/api';
import { DEMO_ORG_ID } from '@/lib/config';
import { StatusPill } from '@/components/StatusPill';
import type { ImageView, PipelineStep } from '@/lib/types';

export default function JobDetailPage() {
  const params = useParams();
  const jobId = params.jobId as string;

  const { data: job, isLoading, error } = useQuery({
    queryKey: ['job', jobId],
    queryFn: () => getJob(jobId, DEMO_ORG_ID),
    refetchInterval: (q) => {
      const s = q.state.data?.status;
      if (s === 'completed' || s === 'failed' || s === 'partial_failure') return false;
      return 2_000;
    },
  });

  if (isLoading) return <Loading />;
  if (error)
    return (
      <Wrapper>
        <p className="text-rust font-mono">{(error as Error).message}</p>
      </Wrapper>
    );
  if (!job) return null;

  const overallPct =
    job.progress.total === 0
      ? 0
      : Math.round(((job.progress.completed + job.progress.failed) / job.progress.total) * 100);

  return (
    <Wrapper>
      <div className="flex items-start justify-between gap-8 mb-12">
        <div>
          <Link href="/" className="text-xs font-mono text-ink-400 hover:text-ink-900 inline-flex items-center gap-1">
            <span aria-hidden>←</span> all jobs
          </Link>
          <p className="text-xs font-mono uppercase tracking-[0.25em] text-ink-400 mt-3 mb-3">
            JOB · {job.jobId}
          </p>
          <h1 className="font-display text-5xl text-ink-900 tracking-tightest leading-[0.95]">
            {job.images.length} images,
            <br />
            <span className="italic">{job.pipeline.length}-step pipeline.</span>
          </h1>
        </div>
        <StatusPill status={job.status} />
      </div>

      {/* Deprecation warnings */}
      {job.warnings.length > 0 && (
        <section className="mb-8 border border-amber-400 bg-amber-400/5 p-4">
          <p className="text-xs font-mono uppercase tracking-wider text-amber-500 mb-2">⚠ deprecation warnings</p>
          <ul className="text-sm space-y-1">
            {job.warnings.map((w, i) => (
              <li key={i} className="text-ink-600">{w}</li>
            ))}
          </ul>
        </section>
      )}

      {/* Webhook indicator */}
      {job.webhookUrl && (
        <section className="mb-8 flex items-center gap-3 text-sm">
          <span className="text-xs font-mono uppercase tracking-wider text-amber-500">webhook</span>
          <span className="font-mono text-ink-600 text-xs truncate">{job.webhookUrl}</span>
          <span className={`pill pill-${job.webhookFired ? 'completed' : 'pending'}`}>
            {job.webhookFired ? '✓ fired' : 'queued'}
          </span>
        </section>
      )}

      {/* Pipeline visualization */}
      <section className="mb-12">
        <p className="text-xs font-mono uppercase tracking-[0.25em] text-amber-500 mb-3">Pipeline</p>
        <div className="card card-notch p-6">
          <div className="flex items-center gap-3 flex-wrap">
            {job.pipeline.map((step: PipelineStep, i) => (
              <span key={i} className="contents">
                <div className="px-3 py-1.5 bg-paper-deep border border-ink-200">
                  <span className="font-mono text-sm">{step.filterRef}</span>
                  {Object.keys(step.params).length > 0 && (
                    <div className="text-xs font-mono text-ink-400 mt-1">
                      {Object.entries(step.params).map(([k, v]) => `${k}=${v}`).join(', ')}
                    </div>
                  )}
                </div>
                {i < job.pipeline.length - 1 && (
                  <span className="text-ink-400" aria-hidden>→</span>
                )}
              </span>
            ))}
          </div>
        </div>
      </section>

      {/* Progress meter */}
      <section className="mb-12">
        <div className="flex items-baseline justify-between mb-2">
          <p className="text-xs font-mono uppercase tracking-[0.25em] text-amber-500">Progress</p>
          <p className="font-mono text-sm tabular-nums text-ink-600">
            {job.progress.completed + job.progress.failed} / {job.progress.total}
          </p>
        </div>
        <div className="h-1 bg-ink-200 relative overflow-hidden">
          <div
            className="absolute left-0 top-0 h-full bg-ink-900 transition-all duration-500"
            style={{ width: `${overallPct}%` }}
          />
        </div>
        <div className="flex gap-6 mt-3 text-sm font-mono">
          <span className="text-sage">{job.progress.completed} completed</span>
          {job.progress.failed > 0 && <span className="text-rust">{job.progress.failed} failed</span>}
          <span className="text-ink-400">
            {job.progress.total - job.progress.completed - job.progress.failed} pending
          </span>
        </div>
      </section>

      {/* Per-image grid */}
      <section>
        <p className="text-xs font-mono uppercase tracking-[0.25em] text-amber-500 mb-3">Images</p>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
          {job.images.map((img, i) => (
            <ImageCard key={img.imageId} image={img} index={i} />
          ))}
        </div>
      </section>
    </Wrapper>
  );
}

function ImageCard({ image, index }: { image: ImageView; index: number }) {
  return (
    <div className="card fade-in-up p-5" style={{ animationDelay: `${index * 30}ms` }}>
      <div className="flex items-start justify-between mb-3">
        <span className="font-mono text-xs text-ink-400">IMG · {image.imageId.slice(0, 8)}</span>
        <StatusPill status={image.status} />
      </div>

      <div className="flex items-center gap-1 my-4">
        {Array.from({ length: image.totalSteps }, (_, i) => {
          const past = i < image.currentStep;
          const current = i === image.currentStep && image.status === 'in_progress';
          const done = image.status === 'completed';
          return (
            <span
              key={i}
              className={`flex-1 h-1 transition-colors ${
                done || past ? 'bg-ink-900' : current ? 'bg-amber-400' : 'bg-ink-200'
              }`}
            />
          );
        })}
      </div>

      <p className="text-xs font-mono text-ink-400">
        Step {Math.max(image.currentStep, 0) + (image.status === 'completed' ? 1 : 1)} / {image.totalSteps}
      </p>

      {image.errorMessage && (
        <p className="mt-3 p-2 text-xs font-mono text-rust border border-rust break-words">
          {image.errorMessage}
        </p>
      )}

      {image.downloadUrl && (
        <a href={image.downloadUrl} download className="mt-4 btn-ghost w-full justify-center text-sm">
          Download <span aria-hidden>↓</span>
        </a>
      )}
    </div>
  );
}

function Loading() {
  return (
    <Wrapper>
      <div className="animate-pulse space-y-4">
        <div className="h-4 bg-ink-100 w-1/4" />
        <div className="h-16 bg-ink-100 w-3/4" />
        <div className="h-32 bg-ink-100" />
      </div>
    </Wrapper>
  );
}

function Wrapper({ children }: { children: React.ReactNode }) {
  return <div className="max-w-[1400px] mx-auto px-8 py-16">{children}</div>;
}
