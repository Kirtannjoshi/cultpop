'use client';

import { InboxMessagesPanel } from '@/components/InboxMessagesPanel';

export default function MessagesPage() {
  return (
    <div className="h-[calc(100dvh-3.5rem)] w-full bg-[var(--background)] text-[var(--text-primary)] overflow-hidden pb-14 md:pb-0">
      <InboxMessagesPanel />
    </div>
  );
}
