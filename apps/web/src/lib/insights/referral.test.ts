import { describe, expect, it } from 'vitest';
import { classifyReferrer } from './referral';

describe('classifyReferrer', () => {
  it.each([
    ['', 'direct'],
    ['not a url', 'direct'],
    ['android-app://com.slack/', 'direct'],
    ['https://clean.dev/blog', 'internal'],
    ['https://www.clean.dev/', 'internal'],
    ['https://www.google.com/', 'search'],
    ['https://www.google.de/', 'search'],
    ['https://www.google.co.uk/', 'search'],
    ['https://duckduckgo.com/', 'search'],
    ['https://search.brave.com/search?q=x', 'search'],
    ['https://www.linkedin.com/feed/', 'social'],
    ['https://lnkd.in/abc', 'social'],
    ['https://t.co/xyz', 'social'],
    ['https://www.xing.com/', 'social'],
    ['https://news.ycombinator.com/item?id=1', 'social'],
    ['https://google.com.evil.example/', 'other'],
    ['https://notclean.dev/', 'other'],
    ['https://example.org/some/path?q=secret#frag', 'other'],
  ])('%s -> %s', (referrer, expected) => {
    expect(classifyReferrer(referrer)).toBe(expected);
  });
});
