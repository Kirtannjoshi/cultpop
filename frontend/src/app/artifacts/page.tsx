export const dynamic = 'force-dynamic';

import { Suspense } from 'react';
import { Metadata } from 'next';
import { TeaShell } from '@/components/TeaShell';

export const metadata: Metadata = {
  title: 'Artifacts — Cultural Feed | CultPop',
  description: 'Real-time cultural feed, reviews, and entertainment logs on CultPop.',
};

export default function ArtifactsPage() {
  return (
    <Suspense fallback={null}>
      <TeaShell initialTab="artifacts" />
    </Suspense>
  );
}

