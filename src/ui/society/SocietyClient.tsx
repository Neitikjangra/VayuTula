'use client';

import dynamic from 'next/dynamic';

/** The society pack runs only in the browser: plan codes never reach a server. */
export const SocietyClient = dynamic(() => import('./SocietyPack'), { ssr: false });
