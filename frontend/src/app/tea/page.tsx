export const dynamic = 'force-dynamic';

import { Suspense } from 'react';
import { Metadata } from 'next';
import { TeaShell } from '@/components/TeaShell';

export const metadata: Metadata = {
  title: 'Tea — Artifacts & Lines | CultPop',
  description: 'Explore cultural feed Artifacts and community Lines on CultPop.',
};

export default function TeaPage() {
  return (
    <Suspense fallback={null}>
      <TeaShell initialTab="artifacts" />
    </Suspense>
  );
}
