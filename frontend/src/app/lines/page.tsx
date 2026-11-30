export const dynamic = 'force-dynamic';

import { Suspense } from 'react';
import { Metadata } from 'next';
import { TeaShell } from '@/components/TeaShell';

export const metadata: Metadata = {
  title: 'Lines — Community Threads | CultPop',
  description: 'Join cinema, music, book, and gaming Lines on CultPop.',
};

export default function LinesPage() {
  return (
    <Suspense fallback={null}>
      <TeaShell initialTab="lines" />
    </Suspense>
  );
}

