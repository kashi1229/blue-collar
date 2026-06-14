'use client';

import { useState, useMemo } from 'react';
import { Search, Plus } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';

export interface Contact {
  phone: string;
  name: string;
  lastMessage: string;
  time: string;
  unread: number;
}

interface ContactListProps {
  contacts: readonly Contact[];
  selectedPhone: string | null;
  onSelect: (phone: string) => void;
  onNewConversation: () => void;
}

function formatRelativeTime(isoString: string): string {
  if (!isoString) return '';
  try {
    const date = new Date(isoString);
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffSec = Math.floor(diffMs / 1000);
    const diffMin = Math.floor(diffSec / 60);
    const diffHr = Math.floor(diffMin / 60);
    const diffDay = Math.floor(diffHr / 24);

    if (diffMin < 1) return 'now';
    if (diffMin < 60) return `${diffMin}m`;
    if (diffHr < 24) return `${diffHr}h`;
    if (diffDay < 7) return `${diffDay}d`;
    return date.toLocaleDateString([], { month: 'short', day: 'numeric' });
  } catch {
    return '';
  }
}

export function ContactList({ contacts, selectedPhone, onSelect, onNewConversation }: ContactListProps) {
  const [search, setSearch] = useState('');

  const filteredContacts = useMemo(() => {
    if (!search.trim()) return contacts;
    const q = search.toLowerCase();
    return contacts.filter(c =>
      c.name.toLowerCase().includes(q) ||
      c.phone.includes(q) ||
      c.lastMessage.toLowerCase().includes(q)
    );
  }, [contacts, search]);

  const sortedContacts = useMemo(() => {
    return [...filteredContacts].sort((a, b) => {
      if (a.time && b.time) return new Date(b.time).getTime() - new Date(a.time).getTime();
      if (a.time) return -1;
      if (b.time) return 1;
      return 0;
    });
  }, [filteredContacts]);

  return (
    <div className="flex flex-col h-full">
      <div className="p-4 border-b border-neutral-200 dark:border-neutral-800">
        <div className="flex items-center justify-between mb-3">
          <h2 className="font-semibold text-neutral-900 dark:text-white">Messages</h2>
          <Button variant="ghost" size="sm" onClick={onNewConversation} title="New conversation">
            <Plus className="h-4 w-4" />
          </Button>
        </div>
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-neutral-400" />
          <input
            value={search}
            onChange={e => setSearch(e.target.value)}
            placeholder="Search contacts..."
            className="w-full h-9 pl-9 pr-3 rounded-lg border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-neutral-900 text-sm focus:outline-none focus:ring-1 focus:ring-brand-500"
          />
        </div>
      </div>
      <div className="flex-1 overflow-y-auto">
        {sortedContacts.length === 0 ? (
          <div className="p-4 text-center text-sm text-neutral-500">
            {search ? 'No matching contacts' : 'No conversations yet'}
          </div>
        ) : (
          sortedContacts.map(contact => (
            <button
              key={contact.phone}
              onClick={() => onSelect(contact.phone)}
              className={cn(
                'w-full p-4 text-left hover:bg-neutral-50 dark:hover:bg-neutral-900 transition-colors border-b border-neutral-100 dark:border-neutral-800/50',
                selectedPhone === contact.phone && 'bg-brand-500/5 border-l-2 border-l-brand-500'
              )}
            >
              <div className="flex items-center justify-between mb-1">
                <span className="font-medium text-sm text-neutral-900 dark:text-white truncate max-w-[180px]">
                  {contact.name}
                </span>
                {contact.time && (
                  <span className="text-[10px] text-neutral-400 flex-shrink-0 ml-2">
                    {formatRelativeTime(contact.time)}
                  </span>
                )}
              </div>
              <div className="flex items-center justify-between">
                <p className="text-xs text-neutral-500 truncate max-w-[200px]">{contact.lastMessage}</p>
                {contact.unread > 0 && (
                  <Badge variant="info" className="ml-2 h-5 min-w-[20px] flex items-center justify-center text-[10px] px-1.5 flex-shrink-0">
                    {contact.unread}
                  </Badge>
                )}
              </div>
            </button>
          ))
        )}
      </div>
    </div>
  );
}
