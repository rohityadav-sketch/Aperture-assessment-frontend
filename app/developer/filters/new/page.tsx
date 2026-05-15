'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { submitFilter, getFilterUploadUrl, uploadFilterPackage } from '@/lib/api';
import { DEMO_DEVELOPER_ID } from '@/lib/config';

type Phase = 'configure' | 'uploading' | 'submitting' | 'done';

export default function NewFilterPage() {
  const router = useRouter();
  const [phase, setPhase] = useState<Phase>('configure');
  const [error, setError] = useState<string | null>(null);
  const [submitResult, setSubmitResult] = useState<any>(null);
  const [packageFile, setPackageFile] = useState<File | null>(null);

  const [form, setForm] = useState({
    name: '',
    description: '',
    version: '1.0.0',
    pricePerInvocation: 1,
    revShareBps: 7000,
    handler: 'index.handler',
    runtime: 'nodejs20.x',
  });

  function update<K extends keyof typeof form>(k: K, v: (typeof form)[K]) {
    setForm((prev) => ({ ...prev, [k]: v }));
  }

  async function handleSubmit() {
    setError(null);
    if (!packageFile) return setError('Upload a ZIP package first.');
    if (!form.name) return setError('Filter name required.');

    try {
      // 1. Get presigned URL for filter package upload
      setPhase('uploading');
      const { uploadUrl, codeS3Bucket, codeS3Key } = await getFilterUploadUrl(DEMO_DEVELOPER_ID);

      // 2. Upload the ZIP to S3 directly
      await uploadFilterPackage(packageFile, uploadUrl);

      // 3. Submit filter metadata to the API
      setPhase('submitting');
      const result = await submitFilter({
        developerId: DEMO_DEVELOPER_ID,
        ...form,
        codeS3Bucket,
        codeS3Key,
      });

      setSubmitResult(result);
      setPhase('done');
    } catch (err) {
      setError((err as Error).message);
      setPhase('configure');
    }
  }

  if (phase === 'done' && submitResult) {
    return (
      <div className="max-w-[700px] mx-auto px-8 py-16">
        <p className="text-xs font-mono uppercase tracking-[0.25em] text-amber-500 mb-4">submitted</p>
        <h1 className="font-display text-5xl text-ink-900 tracking-tightest leading-[0.95] mb-8">
          Awaiting<br />
          <span className="italic">review.</span>
        </h1>

        <div className="card card-notch p-8 mb-8">
          <p className="text-sm text-ink-400 mb-4">
            Your filter is in <span className="font-mono">pending_review</span>. Admin will check the
            automated check results and either approve (deploys the Lambda + alias) or reject.
          </p>

          <dl className="space-y-2 text-sm">
            <div className="flex justify-between border-b border-ink-200 pb-2">
              <dt className="text-ink-400">Filter ID</dt>
              <dd className="font-mono">{submitResult.filterId}</dd>
            </div>
            <div className="flex justify-between border-b border-ink-200 pb-2">
              <dt className="text-ink-400">Version</dt>
              <dd className="font-mono">v{submitResult.version}</dd>
            </div>
            <div className="flex justify-between border-b border-ink-200 pb-2">
              <dt className="text-ink-400">Status</dt>
              <dd className="font-mono">{submitResult.status}</dd>
            </div>
          </dl>

          {submitResult.checks && (
            <div className="mt-6">
              <p className="text-xs font-mono uppercase tracking-wider text-ink-400 mb-2">automated checks</p>
              <div
                className={`p-3 border ${
                  submitResult.checks.passed ? 'border-sage' : 'border-amber-400'
                }`}
              >
                <p className="text-sm font-mono mb-2">
                  {submitResult.checks.passed ? '✓ passed' : '⚠ has warnings'} · {(submitResult.checks.sizeBytes / 1024).toFixed(1)} KB
                </p>
                <ul className="text-xs space-y-0.5">
                  {submitResult.checks.notes.map((n: string, i: number) => (
                    <li key={i} className="text-ink-600">· {n}</li>
                  ))}
                </ul>
              </div>
            </div>
          )}
        </div>

        <button onClick={() => router.push('/developer')} className="btn-primary">
          Back to filters <span aria-hidden>→</span>
        </button>
      </div>
    );
  }

  return (
    <div className="max-w-[900px] mx-auto px-8 py-16">
      <header className="mb-12">
        <p className="text-xs font-mono uppercase tracking-[0.25em] text-ink-400 mb-4">/ submit filter</p>
        <h1 className="font-display text-6xl text-ink-900 tracking-tightest leading-[0.95]">
          Ship a<br />
          <span className="italic text-amber-500">new filter.</span>
        </h1>
      </header>

      <div className="grid grid-cols-12 gap-8">
        <div className="col-span-12 lg:col-span-7">
          <div className="card card-notch p-8 space-y-8">
            <Section title="Identity">
              <Field label="Filter name">
                <input
                  className="input"
                  placeholder="e.g. Vintage Sepia"
                  value={form.name}
                  onChange={(e) => update('name', e.target.value)}
                />
              </Field>
              <Field label="Description (optional)">
                <input
                  className="input"
                  placeholder="What does this filter do?"
                  value={form.description}
                  onChange={(e) => update('description', e.target.value)}
                />
              </Field>
              <Field label="Version" hint="Semver. Major bumps create a new alias.">
                <input
                  className="input font-mono"
                  placeholder="1.0.0"
                  value={form.version}
                  onChange={(e) => update('version', e.target.value)}
                />
              </Field>
            </Section>

            <Section title="Pricing">
              <div className="grid grid-cols-2 gap-6">
                <Field label="Price per invocation (¢)">
                  <input
                    type="number"
                    min="0"
                    className="input font-mono"
                    value={form.pricePerInvocation}
                    onChange={(e) => update('pricePerInvocation', Number(e.target.value))}
                  />
                </Field>
                <Field label="Your revenue share (%)">
                  <input
                    type="number"
                    min="0"
                    max="100"
                    className="input font-mono"
                    value={form.revShareBps / 100}
                    onChange={(e) => update('revShareBps', Math.round(Number(e.target.value) * 100))}
                  />
                </Field>
              </div>
            </Section>

            <Section title="Code package">
              <Field label="Upload ZIP" hint="We'll get a presigned URL and upload it directly to S3.">
                <input
                  type="file"
                  accept=".zip,application/zip"
                  className="block w-full text-sm text-ink-600 file:mr-4 file:py-2 file:px-4 file:border file:border-ink-200 file:bg-paper-deep file:text-ink-900 file:font-mono file:text-xs hover:file:bg-ink-100"
                  onChange={(e) => setPackageFile(e.target.files?.[0] ?? null)}
                />
                {packageFile && (
                  <p className="text-xs font-mono text-ink-400 mt-2">
                    {packageFile.name} · {(packageFile.size / 1024).toFixed(1)} KB
                  </p>
                )}
              </Field>
              <div className="grid grid-cols-2 gap-6">
                <Field label="Handler">
                  <input
                    className="input font-mono"
                    value={form.handler}
                    onChange={(e) => update('handler', e.target.value)}
                  />
                </Field>
                <Field label="Runtime">
                  <select
                    className="input font-mono"
                    value={form.runtime}
                    onChange={(e) => update('runtime', e.target.value)}
                  >
                    <option value="nodejs20.x">nodejs20.x</option>
                    <option value="nodejs18.x">nodejs18.x</option>
                    <option value="python3.12">python3.12</option>
                    <option value="python3.11">python3.11</option>
                  </select>
                </Field>
              </div>
            </Section>

            {error && (
              <div className="border border-rust p-3 text-sm text-rust font-mono break-words">{error}</div>
            )}

            <button
              onClick={handleSubmit}
              disabled={phase !== 'configure'}
              className="btn-primary w-full justify-center disabled:opacity-50"
            >
              {phase === 'configure' && (
                <>Submit for review <span aria-hidden>→</span></>
              )}
              {phase === 'uploading' && 'Uploading package…'}
              {phase === 'submitting' && 'Submitting…'}
            </button>
          </div>
        </div>

        <aside className="col-span-12 lg:col-span-5">
          <div className="card p-6 sticky top-8">
            <p className="text-xs font-mono uppercase tracking-[0.25em] text-amber-500 mb-3">
              what happens next
            </p>
            <ol className="space-y-4 text-sm text-ink-600">
              <Step n="01" title="Automated checks">
                Size limit, runtime allowlist, package reachability. Run instantly on submission.
              </Step>
              <Step n="02" title="Pending review">
                Admin sees your submission with check results. Approves or rejects.
              </Step>
              <Step n="03" title="Lambda deployment">
                On approval, code is deployed as <span className="font-mono">aperture-filter-&lt;id&gt;</span>{' '}
                with a minimal IAM role.
              </Step>
              <Step n="04" title="Alias pinning">
                Lambda <span className="font-mono">PublishVersion</span> + alias{' '}
                <span className="font-mono">v{form.version.split('.')[0] || '1'}</span>. Customers pin to aliases.
              </Step>
            </ol>
          </div>
        </aside>
      </div>
    </div>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div>
      <p className="text-xs font-mono uppercase tracking-[0.25em] text-amber-500 mb-4 pb-2 border-b border-ink-200">
        {title}
      </p>
      <div className="space-y-5">{children}</div>
    </div>
  );
}

function Field({ label, hint, children }: { label: string; hint?: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className="block text-xs font-mono uppercase tracking-wider text-ink-400 mb-1">{label}</span>
      {children}
      {hint && <p className="text-xs text-ink-400 mt-1">{hint}</p>}
    </label>
  );
}

function Step({ n, title, children }: { n: string; title: string; children: React.ReactNode }) {
  return (
    <li className="flex gap-3">
      <span className="font-mono text-xs text-ink-400 mt-1">{n}</span>
      <div>
        <p className="font-display text-base text-ink-900">{title}</p>
        <p className="text-xs leading-relaxed text-ink-400">{children}</p>
      </div>
    </li>
  );
}
