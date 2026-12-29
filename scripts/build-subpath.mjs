import { execFileSync } from 'node:child_process';

execFileSync(process.execPath, ['./node_modules/astro/bin/astro.mjs', 'build'], {
  stdio: 'inherit',
  env: {
    ...process.env,
    BASE_PATH: '/preview/',
    SITE_URL: 'https://example.org',
  },
});
