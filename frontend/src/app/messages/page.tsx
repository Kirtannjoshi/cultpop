'use client';

import Link from 'next/link';
import InboxSendIcon from '@/components/icons/InboxSendIcon';
import NotificationIcon from '@/components/icons/NotificationIcon';
import { InboxMessagesPanel } from '@/components/InboxMessagesPanel';

export default function MessagesPage() {
  return (
    <div className="min-h-screen bg-[var(--background)] text-[var(--text-primary)] pb-24 md:pb-10">
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 space-y-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[var(--border-subtle)] pb-5">
          <div>
            <h1 className="text-2xl font-medium font-display tracking-[-0.02em] text-[var(--text-primary)] flex items-center gap-2.5">
              <InboxSendIcon size={22} strokeWidth={1.5} className="text-[var(--accent)]" />
              <span>Messages</span>
            </h1>
            <p className="text-xs text-[var(--text-secondary)] mt-1">
              Private direct messages and group chats
            </p>
          </div>

          <Link
            href="/notifications"
            className="h-9 px-3.5 rounded-[8px] bg-[var(--surface)] border border-[var(--border)] text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:border-[var(--accent)]/50 inline-flex items-center gap-2 transition-colors self-start sm:self-auto"
          >
            <NotificationIcon size={16} strokeWidth={1.5} />
            <span>Notifications</span>
          </Link>
        </div>

        <InboxMessagesPanel />
      </div>
    </div>
  );
}

