'use client';

import { Suspense } from 'react';
import { InboxMessagesPanel } from '@/components/InboxMessagesPanel';

export default function MessagesPage() {
  return (
    <div className="fixed inset-x-0 top-14 bottom-0 z-30 w-full bg-[var(--background)] text-[var(--text-primary)] overflow-hidden">
      <Suspense fallback={null}>
        <InboxMessagesPanel />
      </Suspense>
    </div>
  );
}
