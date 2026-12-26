import { bindings, defineConfig, defineWorker } from 'cf/config';
import { createWorkersCacheConfig } from '@vinext/cloudflare/cache/config';

const cache = await createWorkersCacheConfig();

export default defineConfig({
  accountId: '1a0e006240edc2eefa9a08f89ab71b33',
  worker: defineWorker({
    ...cache,
    name: 'amdavad-hacks',
    entrypoint: 'vinext/server/fetch-handler',
    compatibilityDate: '2026-12-09',
    observability: {
      enabled: true,
      logs: {
        enabled: true,
        invocationLogs: true,
      },
      traces: {
        enabled: true,
      },
    },
    assets: {
      htmlHandling: 'none',
      notFoundHandling: 'none',
      runWorkerFirst: [
        '/*',
        '!/_next/static/*',
        '!/*/_next/static/*',
        '!/team/*',
        '!/brochures/*',
        '!/lines/*',
        '!/ahmedabad-skyline.webp',
        '!/amdavad-logo.webp',
        '!/amdavad-logo.png',
        '!/logo.png',
        '!/favicon.ico',
        '!/amdavad-avatar.png',
        '!/pagebreak.svg',
        '!/hamburger.svg',
        '!/llms.txt',
        '!/llms-full.txt',
        '!/openapi.json',
        '!/auth.md',
      ],
    },
    env: {
      ...cache.env,
      ASSETS: bindings.assets(),
    },
  }),
});
