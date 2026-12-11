/**
 * Classifies how a reader reached an article into one of five broad source
 * categories. This runs in the browser; only the category leaves it.
 */
export type ReferralCategory = 'direct' | 'internal' | 'search' | 'social' | 'other';

export const OWN_HOSTS = ['clean.dev', 'www.clean.dev'];

// Matched against the full hostname, so "google.com.evil.example" is "other".
const SEARCH = [
  /^(www\.)?google\.[a-z]{2,3}(\.[a-z]{2})?$/,
  /^(www\.)?bing\.com$/,
  /^(www\.)?duckduckgo\.com$/,
  /^(www\.)?ecosia\.org$/,
  /^(www\.)?startpage\.com$/,
  /^(www\.)?qwant\.com$/,
  /^(www\.)?kagi\.com$/,
  /^search\.brave\.com$/,
  /^([a-z]+\.)?search\.yahoo\.com$/,
  /^(www\.)?yandex\.[a-z]{2,3}$/,
  /^(www\.)?baidu\.com$/,
];

const SOCIAL = [
  /^([a-z]+\.)?linkedin\.com$/,
  /^lnkd\.in$/,
  /^(www\.)?xing\.com$/,
  /^(mobile\.)?(x|twitter)\.com$/,
  /^t\.co$/,
  /^bsky\.app$/,
  /^([a-z]+\.)?facebook\.com$/,
  /^(www\.)?instagram\.com$/,
  /^([a-z]+\.)?reddit\.com$/,
  /^news\.ycombinator\.com$/,
];

export const classifyReferrer = (referrer: string, ownHosts: string[] = OWN_HOSTS): ReferralCategory => {
  if (!referrer) return 'direct';
  let host: string;
  try {
    const url = new URL(referrer);
    if (url.protocol !== 'https:' && url.protocol !== 'http:') return 'direct';
    host = url.hostname.toLowerCase();
  } catch {
    return 'direct';
  }
  if (ownHosts.includes(host)) return 'internal';
  if (SEARCH.some((pattern) => pattern.test(host))) return 'search';
  if (SOCIAL.some((pattern) => pattern.test(host))) return 'social';
  return 'other';
};
