// Every run of the browser tests is on its own: its own port, its own folder for temporary files, and
// a server that signs its answers, so that no run can test the website of another worktree.
//   OE_PORT     a fixed port. If it is taken, the run fails. Without it, the system gives a free one.
//   OE_RUN_DIR  a folder that does not exist yet. It is kept. Without it, a temporary one is made, and removed if all is well.
//   OE_CAM      an .mjpeg film for the camera, instead of the browser's test pattern.
import { mkdirSync, mkdtempSync, rmSync } from 'node:fs'; import { join, resolve } from 'node:path'; import { tmpdir } from 'node:os'; import { randomUUID } from 'node:crypto';
if (!process.env.OE_RUN) { // the first process of the run. The others inherit what it decides
  const own = process.env.OE_RUN_DIR; if (own) mkdirSync(own); // fails if it exists: another run may be using it
  Object.assign(process.env, { OE_RUN: randomUUID(), OE_RUN_KEEP: own ? '1' : '', OE_RUN_DIR: own ? resolve(own) : mkdtempSync(join(tmpdir(), 'oe-web-')) });
  process.env.TMPDIR = join(process.env.OE_RUN_DIR, 'tmp'); mkdirSync(process.env.TMPDIR); // the browser profiles go here
}
export const dir = process.env.OE_RUN_DIR;
export default class Tidy { // the last reporter: tells where things are, and cleans up
  onEnd(r) { this.ok = r.status === 'passed'; }
  printsToStdio() { return false; }
  async onExit() { rmSync(join(dir, 'tmp'), { recursive: true, force: true, maxRetries: 3 }); if (this.ok && !process.env.OE_RUN_KEEP) rmSync(dir, { recursive: true, force: true, maxRetries: 3 }); else console.log(`Files of this run: ${dir}`); }
}
