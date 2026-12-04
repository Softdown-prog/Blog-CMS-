import 'reflect-metadata';
import { NestFactory } from '@nestjs/core';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { serveDashboard } from './dashboard-static';
import { AppModule } from './app.module';

async function main(): Promise<void> {
  const app = await NestFactory.create<NestExpressApplication>(AppModule);
  app.setGlobalPrefix('api');
  const dashboardDir = process.env['CMS_WEB_DIR'];
  if (dashboardDir) await serveDashboard(app, dashboardDir);
  app.enableShutdownHooks();
  const port = Number(process.env['PORT'] ?? '3000');
  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    throw new Error('PORT inválida');
  }
  await app.listen(port, '0.0.0.0');
}
void main();

