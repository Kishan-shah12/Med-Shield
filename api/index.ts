/**
 * @file Edge / Web Fetch API composition root for Vercel Edge and Cloudflare Workers.
 */
import { createApp } from '../src/app';

/**
 * Vercel Edge Runtime configuration.
 */
export const config = {
  runtime: 'edge',
} as const;

const app = createApp();

/**
 * Standard Web Fetch API handler exported for edge runtimes.
 */
export default app;
