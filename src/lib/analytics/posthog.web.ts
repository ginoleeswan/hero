// Web sends events to Vercel (./vercel.ts), never PostHog. See ./posthog.ts for why
// this is a separate file and not a runtime check.
import type { PostHogInstance } from './posthog';

export type { PostHogInstance };

export function createPostHog(): PostHogInstance | null {
  return null;
}
