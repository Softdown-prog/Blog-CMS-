import { access } from 'node:fs/promises';
import { resolve } from 'node:path';
import type { NestExpressApplication } from '@nestjs/platform-express';

// Only routes implemented by the Angular application fall back to index.html.
const DASHBOARD_ROUTE = /^\/(?:login\/?|admin(?:\/site)?\/?|pages(?:\/[^/.]+)?\/?|posts\/[^/.]+\/?)?$/u;

export async function serveDashboard(app: NestExpressApplication, directory: string): Promise<void> {
  const root = resolve(directory);
  const index = resolve(root, 'index.html');
  await access(index);
  app.useStaticAssets(root, { index: false, redirect: false, fallthrough: true });
  interface StaticResponse {
    setHeader(name: string, value: string): void;
    sendFile(path: string): void;
  }
  const express: {
    get(path: RegExp, callback: (request: unknown, response: StaticResponse) => void): void;
  } = app.getHttpAdapter().getInstance();
  express.get(DASHBOARD_ROUTE, (_request, response) => {
    response.setHeader('Cache-Control', 'no-cache');
    response.setHeader('X-Content-Type-Options', 'nosniff');
    response.sendFile(index);
  });
}
