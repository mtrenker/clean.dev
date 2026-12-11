import fs from 'node:fs';
import path from 'node:path';
import { render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import en from '@/messages/en.json';
import de from '@/messages/de.json';
import PrivacyPage from './page';

const { headersMock, cookiesMock } = vi.hoisted(() => ({ headersMock: vi.fn(), cookiesMock: vi.fn() }));
vi.mock('next/headers', () => ({ headers: headersMock, cookies: cookiesMock }));

const DRAFT_MARKER = /\[(activation|Aktivierung):/;
const siteStats = (messages: Record<string, string>) =>
  Object.entries(messages).filter(([key]) => key.startsWith('privacy.siteStats.'));

describe('website statistics disclosure', () => {
  beforeEach(() => {
    headersMock.mockResolvedValue({ get: vi.fn(() => null) });
    cookiesMock.mockResolvedValue({ get: vi.fn(() => undefined) });
  });
  afterEach(() => vi.unstubAllEnvs());

  it('is absent while collection is disabled', async () => {
    vi.stubEnv('NODE_ENV', 'production');
    vi.stubEnv('INSIGHTS_BEACON_ENABLED', 'false');
    render(await PrivacyPage());
    expect(screen.queryByRole('heading', { name: 'Website statistics' })).toBeNull();
  });

  it('is shown, and numbered before rights, only when collection is enabled in production', async () => {
    vi.stubEnv('NODE_ENV', 'production');
    vi.stubEnv('INSIGHTS_BEACON_ENABLED', 'true');
    render(await PrivacyPage());
    expect(screen.getByRole('heading', { name: 'Website statistics' })).toBeTruthy();
    expect(screen.getByText(/keeps your IP address in memory for about a minute/)).toBeTruthy();
    expect(screen.getByText(/usual technical details your browser always sends/)).toBeTruthy();
    expect(screen.getByText(/a fixed list of our public pages/)).toBeTruthy();
    expect(screen.getByText('Daily totals are deleted after 90 days.')).toBeTruthy();
    expect(screen.getAllByText('06').length).toBeGreaterThan(0);
  });

  it('has the same fields in English and German', () => {
    expect(siteStats(de).map(([key]) => key)).toEqual(siteStats(en).map(([key]) => key));
  });

  // Activation sets INSIGHTS_BEACON_ENABLED in k8s/deployment.yaml. That change
  // must also replace every draft fact, so the live notice never shows one.
  it('blocks enabling collection while the disclosure still has draft facts', () => {
    const manifest = fs.readFileSync(path.resolve(__dirname, '../../../../../k8s/deployment.yaml'), 'utf8');
    const flag = /name: INSIGHTS_BEACON_ENABLED\s+value: "?(\w+)"?/.exec(manifest)?.[1];
    expect(flag).toBeDefined();
    if (flag !== 'true') return;
    const drafts = [...siteStats(en), ...siteStats(de)].filter(([, text]) => DRAFT_MARKER.test(text));
    expect(drafts.map(([key]) => key)).toEqual([]);
  });
});
