'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useQuery } from '@tanstack/react-query';
import { createJob, startJob, listFilters, listEntitlements, uploadToS3, purchaseFilter } from '@/lib/api';
import { DEMO_ORG_ID } from '@/lib/config';
import type { Filter, PipelineStep } from '@/lib/types';

type UploadState = {
  file: File;
  imageId?: string;
  uploadUrl?: string;
  status: 'pending' | 'uploading' | 'uploaded' | 'failed';
  error?: string;
};

export default function NewJobPage() {
  const router = useRouter();
  const [files, setFiles] = useState<UploadState[]>([]);
  const [pipeline, setPipeline] = useState<PipelineStep[]>([]);
  const [webhookUrl, setWebhookUrl] = useState('');
  const [phase, setPhase] = useState<'configure' | 'uploading' | 'starting'>('configure');
  const [error, setError] = useState<string | null>(null);

  const { data: filtersData } = useQuery({
    queryKey: ['filters'],
    queryFn: listFilters,
  });

  const { data: entitlementsData, refetch: refetchEntitlements } = useQuery({
    queryKey: ['entitlements', DEMO_ORG_ID],
    queryFn: () => listEntitlements(DEMO_ORG_ID),
  });

  const activeFilters = (filtersData?.filters ?? []).filter((f) => f.status === 'active');
  const deprecatedFilters = (filtersData?.filters ?? []).filter((f) => f.status === 'deprecated');
  const ownedFilterIds = new Set((entitlementsData?.entitlements ?? []).map((e) => e.filterId));

  function handleFiles(picked: FileList | null) {
    if (!picked) return;
    const newFiles: UploadState[] = Array.from(picked).map((file) => ({
      file,
      status: 'pending',
    }));
    setFiles((prev) => [...prev, ...newFiles]);
  }

  function removeFile(index: number) {
    setFiles((prev) => prev.filter((_, i) => i !== index));
  }

  function addStep(filterRef: string) {
    setPipeline((prev) => [...prev, { filterRef, params: {} }]);
  }

  function removeStep(index: number) {
    setPipeline((prev) => prev.filter((_, i) => i !== index));
  }

  function setStepParam(index: number, key: string, value: unknown) {
    setPipeline((prev) =>
      prev.map((s, i) => (i === index ? { ...s, params: { ...s.params, [key]: value } } : s)),
    );
  }

  async function handlePurchase(filterId: string) {
    try {
      await purchaseFilter(filterId, DEMO_ORG_ID);
      await refetchEntitlements();
    } catch (err) {
      setError(`Purchase failed: ${(err as Error).message}`);
    }
  }

  async function handleSubmit() {
    setError(null);
    if (files.length === 0) return setError('Add at least one image.');
    if (pipeline.length === 0) return setError('Add at least one filter to the pipeline.');

    try {
      setPhase('uploading');
      const job = await createJob({
        orgId: DEMO_ORG_ID,
        imageCount: files.length,
        pipeline,
        webhookUrl: webhookUrl || undefined,
      });

      const paired = files.map((f, i) => ({
        ...f,
        imageId: job.uploads[i].imageId,
        uploadUrl: job.uploads[i].uploadUrl,
      }));
      setFiles(paired);

      await Promise.all(
        paired.map(async (entry, i) => {
          try {
            setFiles((prev) => {
              const next = [...prev];
              next[i] = { ...next[i], status: 'uploading' };
              return next;
            });
            await uploadToS3(entry.file, entry.uploadUrl!);
            setFiles((prev) => {
              const next = [...prev];
              next[i] = { ...next[i], status: 'uploaded' };
              return next;
            });
          } catch (err) {
            setFiles((prev) => {
              const next = [...prev];
              next[i] = { ...next[i], status: 'failed', error: (err as Error).message };
              return next;
            });
            throw err;
          }
        }),
      );

      setPhase('starting');
      await startJob(job.jobId, DEMO_ORG_ID);
      router.push(`/jobs/${job.jobId}`);
    } catch (err) {
      setError((err as Error).message);
      setPhase('configure');
    }
  }

  return (
    <div className="max-w-[1100px] mx-auto px-8 py-16">
      <header className="mb-12">
        <p className="text-xs font-mono uppercase tracking-[0.25em] text-ink-400 mb-4">/ new job</p>
        <h1 className="font-display text-6xl text-ink-900 tracking-tightest leading-[0.95]">
          Compose a<br />
          <span className="italic text-amber-500">pipeline.</span>
        </h1>
      </header>

      <div className="grid grid-cols-12 gap-8">
        <section className="col-span-12 lg:col-span-7 space-y-8">
          {/* Pipeline composer */}
          <Block label="01 · Pipeline">
            <p className="text-sm text-ink-400 mb-6">
              Order matters. Each filter runs on the output of the one before it. Configure params per step.
            </p>

            {pipeline.length === 0 ? (
              <p className="text-sm text-ink-400 italic mb-6">
                No filters yet. Pick from the catalog below ↓
              </p>
            ) : (
              <ol className="space-y-3 mb-6">
                {pipeline.map((step, i) => (
                  <PipelineStepCard
                    key={i}
                    step={step}
                    index={i}
                    onRemove={() => removeStep(i)}
                    onSetParam={(key, value) => setStepParam(i, key, value)}
                  />
                ))}
              </ol>
            )}

            <FilterCatalog
              activeFilters={activeFilters}
              deprecatedFilters={deprecatedFilters}
              ownedIds={ownedFilterIds}
              onPick={addStep}
              onPurchase={handlePurchase}
            />
          </Block>

          {/* Files */}
          <Block label="02 · Images">
            <DropZone onFiles={handleFiles} />
            {files.length > 0 && (
              <ul className="mt-6 space-y-2 max-h-96 overflow-auto">
                {files.map((f, i) => (
                  <li key={i} className="flex items-center gap-3 p-3 bg-paper-deep border border-ink-200">
                    <span className="font-mono text-xs text-ink-400 w-8">
                      {String(i + 1).padStart(2, '0')}
                    </span>
                    <span className="flex-1 truncate text-sm">{f.file.name}</span>
                    <span className="font-mono text-xs text-ink-400">
                      {(f.file.size / 1024 / 1024).toFixed(1)} MB
                    </span>
                    <UploadStatus state={f} />
                    {f.status === 'pending' && (
                      <button onClick={() => removeFile(i)} className="text-ink-400 hover:text-rust text-sm">
                        ✕
                      </button>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </Block>

          {/* Webhook (optional) */}
          <Block label="03 · Webhook (optional)">
            <p className="text-sm text-ink-400 mb-3">
              We POST to this URL when the job completes — signed with HMAC-SHA256 in the
              <span className="font-mono text-xs"> X-Aperture-Signature</span> header.
            </p>
            <input
              type="url"
              className="input font-mono"
              placeholder="https://your-app.example.com/webhooks/aperture"
              value={webhookUrl}
              onChange={(e) => setWebhookUrl(e.target.value)}
            />
          </Block>
        </section>

        {/* Summary sidebar */}
        <aside className="col-span-12 lg:col-span-5">
          <div className="card card-notch p-8 sticky top-8">
            <p className="text-xs font-mono uppercase tracking-[0.25em] text-ink-400 mb-4">Summary</p>
            <dl className="space-y-4 mb-8">
              <Row k="Images" v={String(files.length)} />
              <Row k="Pipeline steps" v={String(pipeline.length)} />
              <Row k="Webhook" v={webhookUrl ? 'configured' : 'none'} mono />
              <Row k="Org" v={DEMO_ORG_ID} mono />
            </dl>

            {error && (
              <div className="border border-rust p-3 mb-4 text-sm text-rust font-mono break-words">
                {error}
              </div>
            )}

            <button
              onClick={handleSubmit}
              disabled={phase !== 'configure'}
              className="btn-primary w-full justify-center disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {phase === 'configure' && (
                <>
                  Run pipeline <span aria-hidden>→</span>
                </>
              )}
              {phase === 'uploading' && 'Uploading…'}
              {phase === 'starting' && 'Starting…'}
            </button>

            <p className="text-xs text-ink-400 mt-4 leading-relaxed">
              Files upload directly to S3 via presigned URLs. The API never touches your bytes.
            </p>
          </div>
        </aside>
      </div>
    </div>
  );
}

// ---- Sub-components -----------------------------------------------------

function Block({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <p className="text-xs font-mono uppercase tracking-[0.25em] text-amber-500 mb-3">{label}</p>
      <div className="card card-notch p-6">{children}</div>
    </div>
  );
}

function Row({ k, v, mono }: { k: string; v: string; mono?: boolean }) {
  return (
    <div className="flex items-baseline justify-between border-b border-ink-200 pb-2">
      <dt className="text-sm text-ink-400">{k}</dt>
      <dd className={`text-sm ${mono ? 'font-mono' : 'font-display text-lg'} text-ink-900 truncate ml-4`}>
        {v}
      </dd>
    </div>
  );
}

function PipelineStepCard({
  step,
  index,
  onRemove,
  onSetParam,
}: {
  step: PipelineStep;
  index: number;
  onRemove: () => void;
  onSetParam: (key: string, value: unknown) => void;
}) {
  const [paramKey, setParamKey] = useState('');
  const [paramValue, setParamValue] = useState('');

  return (
    <li className="bg-paper-deep border border-ink-200 p-4">
      <div className="flex items-center gap-3 mb-3">
        <span className="font-mono text-xs text-ink-400 w-6">{String(index + 1).padStart(2, '0')}</span>
        <span className="font-display text-lg text-ink-900 flex-1">{step.filterRef}</span>
        <button onClick={onRemove} className="text-ink-400 hover:text-rust text-sm">remove</button>
      </div>

      {/* Existing params */}
      {Object.entries(step.params).length > 0 && (
        <div className="mb-2 flex flex-wrap gap-1">
          {Object.entries(step.params).map(([k, v]) => (
            <span key={k} className="text-xs font-mono px-2 py-0.5 bg-ink-100 text-ink-600">
              {k}={String(v)}
            </span>
          ))}
        </div>
      )}

      {/* Add a param */}
      <div className="flex gap-2 items-center text-xs">
        <input
          className="font-mono px-2 py-1 border border-ink-200 bg-paper text-ink-900 flex-1 min-w-0"
          placeholder="param name"
          value={paramKey}
          onChange={(e) => setParamKey(e.target.value)}
        />
        <input
          className="font-mono px-2 py-1 border border-ink-200 bg-paper text-ink-900 flex-1 min-w-0"
          placeholder="value"
          value={paramValue}
          onChange={(e) => setParamValue(e.target.value)}
        />
        <button
          onClick={() => {
            if (!paramKey) return;
            const num = Number(paramValue);
            onSetParam(paramKey, isFinite(num) && paramValue !== '' ? num : paramValue);
            setParamKey('');
            setParamValue('');
          }}
          className="font-mono px-2 py-1 border border-ink-200 hover:border-ink-900"
        >
          + add
        </button>
      </div>
    </li>
  );
}

function FilterCatalog({
  activeFilters,
  deprecatedFilters,
  ownedIds,
  onPick,
  onPurchase,
}: {
  activeFilters: Filter[];
  deprecatedFilters: Filter[];
  ownedIds: Set<string>;
  onPick: (ref: string) => void;
  onPurchase: (filterId: string) => void;
}) {
  const noFilters = activeFilters.length === 0 && deprecatedFilters.length === 0;

  return (
    <div className="space-y-4">
      {noFilters && (
        <p className="text-xs font-mono text-ink-400">
          NO REGISTERED FILTERS — submit one via the developer portal
        </p>
      )}

      {activeFilters.length > 0 && (
        <div>
          <p className="text-xs font-mono uppercase tracking-wider text-ink-400 mb-2">Active filters</p>
          <div className="flex flex-wrap gap-2">
            {activeFilters.map((f) => {
              const owned = ownedIds.has(f.filterId);
              const filterRef = `${f.filterId}@v${f.version.split('.')[0]}`;
              return (
                <div key={`${f.filterId}-${f.version}`} className="border border-ink-200 group">
                  <button
                    onClick={() => owned ? onPick(filterRef) : onPurchase(f.filterId)}
                    className={`px-3 py-1.5 text-sm transition-colors ${
                      owned ? 'hover:bg-ink-100 hover:border-ink-900' : 'hover:bg-amber-400/10'
                    }`}
                    title={owned ? 'Add to pipeline' : `Purchase for ${f.pricePerInvocation}¢/invocation`}
                  >
                    {!owned && <span className="text-amber-500">⊕ buy </span>}
                    {f.name}{' '}
                    <span className="font-mono text-xs text-ink-400">v{f.version.split('.')[0]}</span>
                    {!owned && (
                      <span className="font-mono text-xs text-ink-400 ml-1">· {f.pricePerInvocation}¢</span>
                    )}
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {deprecatedFilters.length > 0 && (
        <div>
          <p className="text-xs font-mono uppercase tracking-wider text-ink-400 mb-2">
            Deprecated <span className="text-amber-500">⚠</span>
          </p>
          <div className="flex flex-wrap gap-2">
            {deprecatedFilters.map((f) => {
              const filterRef = `${f.filterId}@v${f.version.split('.')[0]}`;
              return (
                <button
                  key={`${f.filterId}-${f.version}`}
                  onClick={() => onPick(filterRef)}
                  className="px-3 py-1.5 text-sm border border-amber-400 text-amber-600 hover:bg-amber-400/10"
                  title="This filter is deprecated — pick a successor when available"
                >
                  {f.name}{' '}
                  <span className="font-mono text-xs">v{f.version.split('.')[0]}</span>
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}

function DropZone({ onFiles }: { onFiles: (files: FileList | null) => void }) {
  const [dragOver, setDragOver] = useState(false);

  return (
    <label
      onDragOver={(e) => {
        e.preventDefault();
        setDragOver(true);
      }}
      onDragLeave={() => setDragOver(false)}
      onDrop={(e) => {
        e.preventDefault();
        setDragOver(false);
        onFiles(e.dataTransfer.files);
      }}
      className={`block border-2 border-dashed p-12 text-center cursor-pointer transition-colors ${
        dragOver ? 'border-amber-400 bg-amber-400/5' : 'border-ink-200 hover:border-ink-400'
      }`}
    >
      <input
        type="file"
        multiple
        accept="image/*"
        className="hidden"
        onChange={(e) => onFiles(e.target.files)}
      />
      <span className="aperture-mark text-ink-400 mx-auto mb-3" />
      <p className="font-display text-2xl text-ink-900 tracking-tightest">Drop images here</p>
      <p className="text-sm text-ink-400 mt-1">or click to browse</p>
    </label>
  );
}

function UploadStatus({ state }: { state: UploadState }) {
  if (state.status === 'pending') return <span className="text-xs font-mono text-ink-400">queued</span>;
  if (state.status === 'uploading')
    return (
      <span className="text-xs font-mono text-amber-500 inline-flex items-center gap-1">
        <span className="pulse-dot" /> uploading
      </span>
    );
  if (state.status === 'uploaded') return <span className="text-xs font-mono text-sage">✓ done</span>;
  return (
    <span className="text-xs font-mono text-rust" title={state.error}>
      ✗ failed
    </span>
  );
}
