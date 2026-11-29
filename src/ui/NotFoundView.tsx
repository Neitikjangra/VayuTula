'use client';

import dynamic from 'next/dynamic';

/**
 * Next.js bundles the root not-found page with every route; loading its view on demand keeps
 * a second copy of the strings out of every page's first load (found by the bundle check).
 */
const StatusPage = dynamic(() => import('./StatusPage').then((m) => m.StatusPage), {
  ssr: false,
});

export function NotFoundView() {
  return <StatusPage heading="status.notFoundHeading" body="status.notFoundBody" />;
}
