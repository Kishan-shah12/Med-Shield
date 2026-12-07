/**
 * @file Edge / Web Fetch API composition root for Vercel Edge Runtime.
 * @author Kishan Sah (Owner)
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
 * Standard Web Fetch API handler function invoked by Vercel Edge Runtime.
 */
export default function handler(request: Request): Response | Promise<Response> {
  return app.fetch(request);
}
