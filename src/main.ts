import 'reflect-metadata';

import { NestFactory } from '@nestjs/core';
import type { NestExpressApplication } from '@nestjs/platform-express';

import { configureApp } from './app.factory.js';
import { AppModule } from './app.module.js';
import { getServerEnv } from './config/env.js';
import { createLogger } from './lib/logging/logger.js';
import { NestPinoLogger } from './lib/logging/request-logging.js';

const log = createLogger('main');

async function bootstrap(): Promise<void> {
  const env = getServerEnv();
  const app = await NestFactory.create<NestExpressApplication>(AppModule, {
    logger: new NestPinoLogger(),
  });
  configureApp(app);
  await app.listen(env.PORT);
  log.info('server listening', { port: env.PORT, mcp: `http://localhost:${env.PORT}/mcp` });
}

bootstrap().catch((error: unknown) => {
  log.fatal('server failed to start', {
    error: error instanceof Error ? { name: error.name, message: error.message } : String(error),
  });
  process.exit(1);
});
