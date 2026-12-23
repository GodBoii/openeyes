import { defineConfig } from '@playwright/test'; import { join } from 'node:path'; import { dir } from './run.mjs';
export default defineConfig({
  testDir: '.', timeout: 180000, workers: +(process.env.WORKERS || 1), retries: 0, reporter: [['list'], ['./run.mjs']], outputDir: join(dir, 'results'),
  // The port is read from what our own server prints, so an answer from another server is never taken for ours.
  webServer: { command: `node ../../tools/serve.mjs ${process.env.OE_PORT || 0}`, wait: { stdout: /OpenEyes on http:\/\/localhost:(?<OE_SERVED_PORT>\d+)\// }, reuseExistingServer: false, env: { PREFIX: '/openeyes', RUN: process.env.OE_RUN } },
  use: { baseURL: `http://localhost:${process.env.OE_SERVED_PORT}/openeyes/`, permissions: ['camera'], viewport: { width: 412, height: 860 }, locale: 'en-US', launchOptions: { args: ['--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream', ...(process.env.OE_CAM ? ['--use-file-for-fake-video-capture=' + process.env.OE_CAM] : [])] } },
});
