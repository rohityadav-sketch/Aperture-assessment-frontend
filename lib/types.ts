export type JobStatus =
  | 'pending'
  | 'processing'
  | 'completed'
  | 'partial_failure'
  | 'failed';

export type ImageTaskStatus = 'pending' | 'in_progress' | 'completed' | 'failed';

export type FilterStatus = 'pending_review' | 'active' | 'deprecated' | 'removed';

export interface PipelineStep {
  filterRef: string;
  params: Record<string, unknown>;
}

export interface JobSummary {
  jobId: string;
  orgId: string;
  status: JobStatus;
  pipeline: PipelineStep[];
  totalImages: number;
  completedImages: number;
  failedImages: number;
  createdAt: string;
  updatedAt: string;
  webhookUrl?: string;
  webhookFired?: boolean;
}

export interface JobDetail {
  jobId: string;
  status: JobStatus;
  pipeline: PipelineStep[];
  progress: { total: number; completed: number; failed: number };
  images: ImageView[];
  warnings: string[];
  webhookUrl?: string;
  webhookFired?: boolean;
}

export interface ImageView {
  imageId: string;
  status: ImageTaskStatus;
  currentStep: number;
  totalSteps: number;
  downloadUrl?: string;
  errorMessage?: string;
  errorAtStep?: number;
}

export interface UploadSlot {
  imageId: string;
  uploadUrl: string;
}

export interface CreateJobResponse {
  jobId: string;
  uploads: UploadSlot[];
}

export interface Filter {
  filterId: string;
  version: string;
  name: string;
  description?: string;
  developerId: string;
  lambdaFunctionName: string;
  lambdaAlias: string;
  status: FilterStatus;
  pricePerInvocation: number;
  revShareBps: number;
  codeS3Bucket: string;
  codeS3Key: string;
  handler: string;
  runtime: string;
  reviewChecks?: {
    sizeBytes: number;
    passed: boolean;
    notes: string[];
  };
  deprecatedAt?: string;
  createdAt: string;
}

export interface Entitlement {
  orgId: string;
  filterId: string;
  purchasedAt: string;
}

export interface FilterUploadUrlResponse {
  uploadUrl: string;
  codeS3Bucket: string;
  codeS3Key: string;
}
