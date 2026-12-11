import type { Session } from 'next-auth';

/**
 * Collection runs only in a production build with the server-side flag set
 * to exactly "true". Development servers, tests and builds without the flag
 * never render the beacon or the privacy section that describes it.
 */
export const isCollectionEnabled = (env: NodeJS.ProcessEnv = process.env) =>
  env.NODE_ENV === 'production' && env.INSIGHTS_BEACON_ENABLED === 'true';

/** Admins sign in with an allowlisted GitHub account. LinkedIn reviewers are visitors. */
export const isInsightsAdmin = (session: Session | null | undefined) =>
  session?.user?.role === 'admin' && session.user.provider === 'github';
