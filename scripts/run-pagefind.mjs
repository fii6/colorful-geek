import { spawn } from 'node:child_process';

const isAndroid = process.platform === 'android';
const forcePagefind = process.env.FORCE_PAGEFIND === '1';

if (isAndroid && !forcePagefind) {
  console.warn('[pagefind] Skipped: Pagefind does not provide Android binaries.');
  console.warn('[pagefind] Set FORCE_PAGEFIND=1 to try running it anyway.');
  process.exit(0);
}

const command = process.platform === 'win32' ? 'pagefind.cmd' : 'pagefind';
const child = spawn(command, ['--site', 'dist'], {
  stdio: 'inherit',
  shell: false,
});

child.on('error', (error) => {
  console.error(`[pagefind] Failed to start: ${error.message}`);
  process.exit(1);
});

child.on('close', (code) => {
  process.exit(code ?? 1);
});
