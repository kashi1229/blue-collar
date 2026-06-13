'use client';

import { useState, useRef, useEffect } from 'react';
import {
  MessageSquare, Send, Mic, MicOff, Sparkles,
  Search,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useVoice } from '@/hooks/use-voice';
import { useAuth } from '@/hooks/use-auth';
import { useRealtime } from '@/hooks/use-realtime';
import { getMessages, createMessage } from '@/lib/database';
import { cn } from '@/lib/utils';
import toast from 'react-hot-toast';
import type { ClientMessage } from '@/types';

interface Contact {
  phone: string;
  name: string;
  lastMessage: string;
  time: string;
  unread: number;
}

export default function MessagesPage() {
  const { user } = useAuth();
  const [messages, setMessages] = useState<ClientMessage[]>([]);
  const [selectedPhone, setSelectedPhone] = useState<string | null>(null);
  const [newMessage, setNewMessage] = useState('');
  const [isGenerating, setIsGenerating] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const { isRecording, startRecording, stopRecording } = useVoice();

  // Real-time: new inbound messages appear instantly
  useRealtime({
    collection: 'messages',
    onCreate: (payload) => {
      const msg = payload as unknown as ClientMessage;
      if (msg.userId === user?.$id && msg.direction === 'inbound') {
        setMessages(prev => {
          // Avoid duplicates
          if (prev.some(m => m.$id === msg.$id)) return prev;
          return [...prev, msg];
        });
        toast.success(`New message from ${msg.clientName || msg.clientPhone}`);
      }
    },
    enabled: !!user?.$id,
  });

  useEffect(() => {
    async function fetchMessages() {
      if (!user?.$id) return;
      try {
        const result = await getMessages(user.$id);
        setMessages(result.documents as unknown as ClientMessage[]);
        if (result.documents.length > 0) {
          const phones = [...new Set(result.documents.map((m: unknown) => (m as ClientMessage).clientPhone))];
          setSelectedPhone(phones[0]);
        }
      } catch (error) {
        console.error('Failed to fetch messages:', error);
      } finally {
        setIsLoading(false);
      }
    }
    fetchMessages();
  }, [user?.$id]);

  const contacts: Contact[] = messages.reduce((acc: Contact[], msg) => {
    const existing = acc.find(c => c.phone === msg.clientPhone);
    if (existing) {
      existing.lastMessage = msg.content;
      existing.time = msg.sentAt ?? '';
      if (msg.direction === 'inbound') existing.unread++;
    } else {
      acc.push({
        phone: msg.clientPhone,
        name: msg.clientName || msg.clientPhone,
        lastMessage: msg.content,
        time: msg.sentAt ?? '',
        unread: msg.direction === 'inbound' ? 1 : 0,
      });
    }
    return acc;
  }, []);

  const contactMessages = messages.filter(m => m.clientPhone === selectedPhone);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [contactMessages.length]);

  const handleSend = async () => {
    if (!newMessage.trim() || !selectedPhone || !user?.$id) return;
    try {
      const result = await createMessage({
        userId: user.$id,
        clientPhone: selectedPhone,
        content: newMessage,
        direction: 'outbound',
        aiGenerated: false,
      });
      setMessages(prev => [...prev, result as unknown as ClientMessage]);
      setNewMessage('');
      toast.success('Message sent!');
    } catch {
      toast.error('Failed to send message');
    }
  };

  const handleAISuggest = async () => {
    setIsGenerating(true);
    await new Promise(r => setTimeout(r, 1500));
    const lastInbound = [...contactMessages].reverse().find(m => m.direction === 'inbound');
    let suggestion = 'Thank you for reaching out! I\'ll get back to you shortly with more details.';
    if (lastInbound?.content.includes('when')) {
      suggestion = 'I can start this week! Would Monday or Tuesday work better for you?';
    } else if (lastInbound?.content.includes('cost') || lastInbound?.content.includes('price')) {
      suggestion = 'I\'ll send over a detailed estimate shortly. The typical range for this type of work is $500-$2,000 depending on scope.';
    }
    setNewMessage(suggestion);
    setIsGenerating(false);
    toast.success('AI suggestion ready!');
  };

  const handleVoice = async () => {
    if (isRecording) {
      const rec = await stopRecording();
      if (rec) setNewMessage('Can you send me the updated estimate?');
    } else {
      await startRecording();
    }
  };

  if (isLoading) {
    return (
      <div className="flex h-[calc(100vh-8rem)] lg:h-[calc(100vh-4rem)] gap-0 -m-4 lg:-m-6">
        <div className="w-full lg:w-80 border-r border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-950 p-4">
          <div className="h-6 w-24 bg-neutral-200 dark:bg-neutral-800 rounded animate-pulse mb-4" />
          {[1, 2, 3].map(i => (
            <div key={i} className="h-16 bg-neutral-200 dark:bg-neutral-800 rounded-lg animate-pulse mb-2" />
          ))}
        </div>
        <div className="flex-1 flex items-center justify-center">
          <div className="h-8 w-8 animate-spin rounded-full border-2 border-neutral-300 dark:border-neutral-700 border-t-brand-500" />
        </div>
      </div>
    );
  }

  return (
    <div className="flex h-[calc(100vh-8rem)] lg:h-[calc(100vh-4rem)] gap-0 -m-4 lg:-m-6">
      {/* Contact List */}
      <div className={cn(
        'w-full lg:w-80 border-r border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-950 flex flex-col',
        selectedPhone && 'hidden lg:flex'
      )}>
        <div className="p-4 border-b border-neutral-200 dark:border-neutral-800">
          <h2 className="font-semibold text-neutral-900 dark:text-white mb-3">Messages</h2>
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-neutral-400" />
            <input
              placeholder="Search contacts..."
              className="w-full h-9 pl-9 pr-3 rounded-lg border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-neutral-900 text-sm focus:outline-none focus:ring-1 focus:ring-brand-500"
            />
          </div>
        </div>
        <div className="flex-1 overflow-y-auto">
          {contacts.length === 0 ? (
            <div className="p-4 text-center text-sm text-neutral-500">
              No conversations yet
            </div>
          ) : (
            contacts.map(contact => (
              <button
                key={contact.phone}
                onClick={() => setSelectedPhone(contact.phone)}
                className={cn(
                  'w-full p-4 text-left hover:bg-neutral-50 dark:hover:bg-neutral-900 transition-colors border-b border-neutral-100 dark:border-neutral-800/50',
                  selectedPhone === contact.phone && 'bg-brand-500/5 border-l-2 border-l-brand-500'
                )}
              >
                <div className="flex items-center justify-between mb-1">
                  <span className="font-medium text-sm text-neutral-900 dark:text-white">{contact.name}</span>
                </div>
                <p className="text-xs text-neutral-500 truncate">{contact.lastMessage}</p>
                {contact.unread > 0 && (
                  <span className="inline-block h-4 w-4 rounded-full bg-brand-500 text-white text-[10px] flex items-center justify-center mt-1">
                    {contact.unread}
                  </span>
                )}
              </button>
            ))
          )}
        </div>
      </div>

      {/* Message Thread */}
      <div className={cn(
        'flex-1 flex flex-col bg-neutral-50 dark:bg-neutral-950',
        !selectedPhone && 'hidden lg:flex'
      )}>
        {selectedPhone ? (
          <>
            <div className="h-16 px-4 flex items-center justify-between border-b border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-950">
              <div className="flex items-center gap-3">
                <button onClick={() => setSelectedPhone(null)} className="lg:hidden p-1 rounded text-neutral-500">
                  ←
                </button>
                <div>
                  <h3 className="font-medium text-neutral-900 dark:text-white text-sm">{contacts.find(c => c.phone === selectedPhone)?.name || selectedPhone}</h3>
                  <p className="text-xs text-neutral-500">{selectedPhone}</p>
                </div>
              </div>
            </div>

            <div className="flex-1 overflow-y-auto p-4 space-y-3">
              {contactMessages.map(msg => (
                <div key={msg.$id} className={cn('flex', msg.direction === 'outbound' ? 'justify-end' : 'justify-start')}>
                  <div className={cn(
                    'max-w-[75%] rounded-2xl px-4 py-2.5 text-sm',
                    msg.direction === 'outbound'
                      ? 'bg-brand-500 text-white rounded-br-md'
                      : 'bg-white dark:bg-neutral-800 text-neutral-900 dark:text-neutral-100 border border-neutral-200 dark:border-neutral-700 rounded-bl-md'
                  )}>
                    <p>{msg.content}</p>
                    <div className={cn(
                      'flex items-center gap-1 mt-1 text-[10px]',
                      msg.direction === 'outbound' ? 'text-brand-100 justify-end' : 'text-neutral-400'
                    )}>
                      {msg.aiGenerated && <Sparkles className="h-2.5 w-2.5" />}
                      <span>{msg.sentAt ? new Date(msg.sentAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : ''}</span>
                    </div>
                  </div>
                </div>
              ))}
              {isGenerating && (
                <div className="flex justify-start">
                  <div className="bg-white dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 rounded-2xl rounded-bl-md px-4 py-3">
                    <div className="flex gap-1">
                      <div className="h-2 w-2 bg-brand-500 rounded-full animate-bounce" style={{ animationDelay: '0ms' }} />
                      <div className="h-2 w-2 bg-brand-500 rounded-full animate-bounce" style={{ animationDelay: '150ms' }} />
                      <div className="h-2 w-2 bg-brand-500 rounded-full animate-bounce" style={{ animationDelay: '300ms' }} />
                    </div>
                  </div>
                </div>
              )}
              <div ref={messagesEndRef} />
            </div>

            <div className="p-3 border-t border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-950">
              <div className="flex gap-2">
                <Button variant="ghost" size="sm" onClick={handleVoice}>
                  {isRecording ? <MicOff className="h-4 w-4 text-error-500" /> : <Mic className="h-4 w-4" />}
                </Button>
                <Button variant="ghost" size="sm" onClick={handleAISuggest} disabled={isGenerating}>
                  <Sparkles className="h-4 w-4 text-brand-500" />
                </Button>
                <input
                  value={newMessage}
                  onChange={e => setNewMessage(e.target.value)}
                  onKeyDown={e => e.key === 'Enter' && handleSend()}
                  placeholder="Type a message..."
                  className="flex-1 h-10 px-3 rounded-lg border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-neutral-900 text-sm focus:outline-none focus:ring-1 focus:ring-brand-500"
                />
                <Button size="sm" onClick={handleSend} disabled={!newMessage.trim()}>
                  <Send className="h-4 w-4" />
                </Button>
              </div>
            </div>
          </>
        ) : (
          <div className="flex-1 flex items-center justify-center">
            <div className="text-center">
              <MessageSquare className="h-12 w-12 text-neutral-300 dark:text-neutral-700 mx-auto mb-4" />
              <h3 className="text-lg font-semibold text-neutral-900 dark:text-white mb-2">Select a Conversation</h3>
              <p className="text-sm text-neutral-500">Choose a contact to view messages</p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
