import { SOCIAL_PROFILES } from '@/lib/social-profiles';

const linkedInProfile = SOCIAL_PROFILES.find((profile) => profile.key === 'linkedin');
if (!linkedInProfile) throw new Error('LinkedIn profile is missing');
const sourceUrl = `${linkedInProfile.href}details/recommendations/`;

// Verbatim excerpts, in the original English for both locales.
export interface Recommendation {
  author: string;
  role?: string;
  excerpt: string;
  sourceUrl: string;
}

export const cvRecommendation = {
  author: 'Christoph Meier',
  role: 'Product Owner, Douglas',
  sourceUrl,
  excerpt: 'Many of the practices and collaborative sessions he introduced have become an integral part of how the team continues to work today.',
};

export const engineeringRecommendations: Recommendation[] = [
  {
    author: 'Johannes',
    role: 'Software & DevOps Engineer, Douglas',
    sourceUrl,
    excerpt: 'He helped me see that some conventions are useful, while others can quietly slow a team down.',
  },
  {
    author: 'Shafeeq Barram',
    role: 'Senior Full Stack Engineer, Douglas',
    sourceUrl,
    excerpt: 'No matter how many technical questions I had or how challenging the problem was, he always took the time to help, explain things clearly, and work with me towards a good solution.',
  },
  {
    author: 'Niklas Rulec',
    role: 'Software Engineer, Douglas',
    sourceUrl,
    excerpt: 'He never just handed me finished solutions, but guided me toward independent thinking.',
  },
];
