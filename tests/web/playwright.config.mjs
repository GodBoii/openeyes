import { defineConfig } from '@playwright/test'; import { existsSync } from 'node:fs';
export default defineConfig({
  testDir: '.', timeout: 180000, workers: +(process.env.WORKERS || 1), retries: 0, reporter: [['list']], outputDir: '../../test-results',
  webServer: { command: 'node ../../tools/serve.mjs 8090', port: 8090, reuseExistingServer: true, env: { PREFIX: '/openeyes' } },
  use: { baseURL: 'http://localhost:8090/openeyes/', permissions: ['camera'], viewport: { width: 412, height: 860 }, locale: 'en-US', launchOptions: { args: ['--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream', ...(existsSync('/tmp/oe-cam.mjpeg') ? ['--use-file-for-fake-video-capture=/tmp/oe-cam.mjpeg'] : [])] } },
});
