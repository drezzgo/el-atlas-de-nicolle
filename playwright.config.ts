import { defineConfig } from '@playwright/test';
import { randomInt, randomUUID } from 'node:crypto';
import { existsSync, mkdirSync, writeFileSync } from 'node:fs';
const port = process.env.ATLAS_E2E_PORT || String(randomInt(32000, 46000));
process.env.ATLAS_E2E_PORT = port;
const origin = 'http://127.0.0.1:' + port;
const tsconfig = '.atlas-local/tsconfig-' + port + '.json';
mkdirSync('.atlas-local', { recursive: true });
if (!existsSync(tsconfig)) {
  writeFileSync(tsconfig, JSON.stringify({ extends: '../tsconfig.json', include: ['../next-env.d.ts', '../src/**/*.ts', '../src/**/*.tsx'] }));
}

export default defineConfig({
  testDir: 'tests/e2e',
  workers: 1,
  timeout: 100000,
  use: { baseURL: origin, viewport: { width: 390, height: 844 }, reducedMotion: 'reduce', trace: 'retain-on-failure' },
  reporter: 'list',
  webServer: {
    command: 'node node_modules/next/dist/bin/next dev --hostname 127.0.0.1 --port ' + port + ' --webpack',
    url: origin,
    timeout: 90000,
    env: { ATLAS_LOCAL: '1', ATLAS_LOCAL_PASSWORD: 'atlas-e2e-only', ATLAS_LOCAL_DB: '.atlas-local/test-' + randomUUID(), ATLAS_BUILD_DIR: '.atlas-local/next-e2e-' + port,
      ATLAS_TSCONFIG: tsconfig, NEXT_TELEMETRY_DISABLED: '1', APP_ORIGIN: origin, WHATSAPP_NUMBER: '570000000000' },
  },
});
