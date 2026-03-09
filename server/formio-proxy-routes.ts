import type { Express } from 'express';
import { getFormioV5Router } from './formio-v5-routes.js';

export const FORMIO_PROXY_PATH = '/formio';

export function registerFormioProxyRoutes(app: Express): void {
  app.use(FORMIO_PROXY_PATH, getFormioV5Router());
}
