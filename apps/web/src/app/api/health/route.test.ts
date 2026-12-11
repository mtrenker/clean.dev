import { afterEach, describe, expect, it, vi } from 'vitest';
import { GET as health } from './route';
import { GET as ready } from '../ready/route';

afterEach(() => vi.unstubAllEnvs());

describe('public website probes', () => {
  it('stays healthy and ready even if obsolete database configuration remains', async () => {
    // Deliberately unreachable local address, never a shared database.
    vi.stubEnv('DATABASE_URL', 'postgresql://unused:unused@127.0.0.1:1/unused');

    for (const [probe, status] of [[health, 'healthy'], [ready, 'ready']] as const) {
      const response = await probe();
      expect(response.status).toBe(200);
      expect(await response.json()).toMatchObject({ status });
    }
  });
});
