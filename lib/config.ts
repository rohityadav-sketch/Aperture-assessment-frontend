// Hardcoded for the demo. In production, swap for proper auth.
export const DEMO_ORG_ID = 'org_demo_aperture';
export const DEMO_DEVELOPER_ID = 'dev_demo_aperture';

export const API_URL = process.env.NEXT_PUBLIC_API_URL ?? '';

if (!API_URL && typeof window !== 'undefined') {
  console.warn('NEXT_PUBLIC_API_URL is not set — copy .env.example to .env.local');
}
