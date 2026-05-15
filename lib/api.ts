import { API_URL } from './config';
import type {
  CreateJobResponse,
  JobDetail,
  JobSummary,
  Filter,
  Entitlement,
  PipelineStep,
  FilterUploadUrlResponse,
} from './types';

async function apiFetch<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${API_URL}${path}`, {
    ...init,
    headers: {
      'content-type': 'application/json',
      ...(init?.headers ?? {}),
    },
  });
  if (!res.ok) {
    const text = await res.text().catch(() => '');
    throw new Error(`API ${res.status}: ${text || res.statusText}`);
  }
  return res.json();
}

// ---- Jobs ----------------------------------------------------------------

export async function createJob(args: {
  orgId: string;
  imageCount: number;
  pipeline: PipelineStep[];
  webhookUrl?: string;
}): Promise<CreateJobResponse> {
  return apiFetch('/jobs', { method: 'POST', body: JSON.stringify(args) });
}

export async function startJob(jobId: string, orgId: string): Promise<void> {
  await apiFetch(`/jobs/${jobId}/start`, {
    method: 'POST',
    body: JSON.stringify({ orgId }),
  });
}

export async function getJob(jobId: string, orgId: string): Promise<JobDetail> {
  return apiFetch(`/jobs/${jobId}?orgId=${encodeURIComponent(orgId)}`);
}

export async function listJobs(orgId: string): Promise<{ jobs: JobSummary[] }> {
  return apiFetch(`/jobs?orgId=${encodeURIComponent(orgId)}`);
}

// ---- Direct S3 upload ----------------------------------------------------

export async function uploadToS3(file: File, presignedUrl: string): Promise<void> {
  const res = await fetch(presignedUrl, {
    method: 'PUT',
    body: file,
    headers: { 'content-type': file.type || 'application/octet-stream' },
  });
  if (!res.ok) throw new Error(`S3 upload failed: ${res.status} ${res.statusText}`);
}

// ---- Filters -------------------------------------------------------------

export async function listFilters(): Promise<{ filters: Filter[] }> {
  return apiFetch('/filters');
}

export async function getFilterUploadUrl(developerId: string): Promise<FilterUploadUrlResponse> {
  return apiFetch('/filters/upload-url', {
    method: 'POST',
    body: JSON.stringify({ developerId }),
  });
}

export async function uploadFilterPackage(file: File, presignedUrl: string): Promise<void> {
  const res = await fetch(presignedUrl, {
    method: 'PUT',
    body: file,
    headers: { 'content-type': 'application/zip' },
  });
  if (!res.ok) throw new Error(`Package upload failed: ${res.status} ${res.statusText}`);
}

export async function submitFilter(args: {
  developerId: string;
  name: string;
  description?: string;
  filterId?: string;
  version: string;
  pricePerInvocation: number;
  revShareBps: number;
  codeS3Bucket: string;
  codeS3Key: string;
  handler: string;
  runtime: string;
}): Promise<{ filterId: string; version: string; status: string }> {
  return apiFetch('/filters', { method: 'POST', body: JSON.stringify(args) });
}

export async function approveFilter(filterId: string, version: string): Promise<void> {
  await apiFetch(
    `/filters/${encodeURIComponent(filterId)}/${encodeURIComponent(version)}/approve`,
    { method: 'POST' },
  );
}

export async function updateFilterStatus(
  filterId: string,
  version: string,
  status: 'active' | 'deprecated' | 'removed',
): Promise<void> {
  await apiFetch(
    `/filters/${encodeURIComponent(filterId)}/${encodeURIComponent(version)}`,
    { method: 'PATCH', body: JSON.stringify({ status }) },
  );
}

// ---- Entitlements --------------------------------------------------------

export async function purchaseFilter(filterId: string, orgId: string): Promise<void> {
  await apiFetch(`/filters/${encodeURIComponent(filterId)}/purchase`, {
    method: 'POST',
    body: JSON.stringify({ orgId }),
  });
}

export async function listEntitlements(orgId: string): Promise<{ entitlements: Entitlement[] }> {
  return apiFetch(`/entitlements?orgId=${encodeURIComponent(orgId)}`);
}
