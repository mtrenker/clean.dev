import React from 'react';
import { render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import ImprintPage, { generateMetadata as generateImprintMetadata } from './imprint/page';
import PrivacyPage, { generateMetadata as generatePrivacyMetadata } from './privacy/page';

const { headersMock, cookiesMock } = vi.hoisted(() => ({
  headersMock: vi.fn(),
  cookiesMock: vi.fn(),
}));

vi.mock('next/headers', () => ({
  headers: headersMock,
  cookies: cookiesMock,
}));

describe('legal page integration', () => {
  beforeEach(() => {
    headersMock.mockResolvedValue({ get: vi.fn(() => null) });
    cookiesMock.mockResolvedValue({ get: vi.fn(() => undefined) });
  });

  it('exposes expected metadata for legal pages', async () => {
    const imprintMetadata = await generateImprintMetadata();
    const privacyMetadata = await generatePrivacyMetadata();

    expect(imprintMetadata.title).toBe('Imprint | clean.dev');
    expect(privacyMetadata.alternates?.canonical).toBe('/privacy');
  });

  it('renders imprint page and keeps legal contact/access links visible', async () => {
    render(await ImprintPage());

    expect(screen.getByRole('heading', { level: 1, name: 'Imprint' })).toBeTruthy();
    expect(screen.getByRole('link', { name: 'clean.dev/contact' }).getAttribute('href')).toBe('/contact');
    const emailLinks = screen.getAllByRole('link', { name: 'info@clean.dev' });
    expect(emailLinks.length).toBeGreaterThan(0);
    expect(emailLinks[0]?.getAttribute('href')).toBe('mailto:info@clean.dev');
    expect(screen.getByRole('link', { name: 'Related: Privacy Policy →' }).getAttribute('href')).toBe('/privacy');
    expect(screen.queryByRole('navigation', { name: 'Contents' })).toBeNull();
  });

  it('renders privacy page in default locale fallback and discloses external booking', async () => {
    render(await PrivacyPage());

    expect(screen.getByRole('heading', { level: 1, name: 'Privacy Policy' })).toBeTruthy();
    expect(screen.getByRole('link', { name: 'contact form' }).getAttribute('href')).toBe('/contact');
    expect(screen.getByText(/company, desired start date, expected days per week, onsite model, engagement type, and budget or rate range/i)).toBeTruthy();
    expect(screen.getByRole('heading', { level: 2, name: 'Booking through Proton Calendar' })).toBeTruthy();
    expect(screen.getByText(/no data is sent to proton through this website/i)).toBeTruthy();
    expect(screen.getByRole('link', { name: 'privacy policy' }).getAttribute('href')).toBe('https://proton.me/legal/privacy');
    expect(screen.getAllByRole('link', { name: 'Imprint' }).every((link) => link.getAttribute('href') === '/imprint')).toBe(true);
    expect(screen.getByRole('link', { name: 'Related: Imprint →' }).getAttribute('href')).toBe('/imprint');
  });

  it('links every privacy section from the contents list', async () => {
    render(await PrivacyPage());

    const contents = screen.getByRole('navigation', { name: 'Contents' });
    const links = Array.from(contents.querySelectorAll('a'));
    const headings = screen.getAllByRole('heading', { level: 2 });

    expect(links).toHaveLength(headings.length);
    links.forEach((link, index) => {
      expect(link.getAttribute('href')).toBe(`#${headings[index]?.id}`);
      expect(link.textContent).toBe(headings[index]?.textContent);
    });
  });
});
