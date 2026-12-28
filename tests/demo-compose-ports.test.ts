import { execFileSync } from 'node:child_process';
import { expect, it } from 'vitest';

it('maps configurable demo ports only to loopback', () => {
  const config = JSON.parse(execFileSync('docker', ['compose', '-f', 'compose.p0.yaml', 'config', '--format', 'json'], {
    encoding: 'utf8', env: { ...process.env, MV_P0_DB_PORT: '55449', MV_P0_APP_PORT: '35449' },
  }));
  expect(config.services.db.ports[0]).toMatchObject({ host_ip: '127.0.0.1', published: '55449', target: 5432 });
  expect(config.services.app.ports[0]).toMatchObject({ host_ip: '127.0.0.1', published: '35449', target: 3000 });
  expect(config.services.app.environment.MV_PUBLIC_ORIGIN).toBe('http://127.0.0.1:35449');
});
