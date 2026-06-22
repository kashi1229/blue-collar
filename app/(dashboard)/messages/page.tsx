'use client';

import { useState, useRef, useEffect, useCallback } from 'react';
import {
  MessageSquare, ArrowLeft, UserPlus,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Modal } from '@/components/ui/modal';
import { useVoice } from '@/hooks/use-voice';
import { useAI } from '@/hooks/use-ai';
import { useAuth } from '@/hooks/use-auth';
import { PlanGate } from '@/components/ui/plan-gate';
import { useRealtime } from '@/hooks/use-realtime';
import { getMessages, deleteMessage } from '@/lib/database';
import { authFetch } from '@/lib/auth-fetch';
import { cn } from '@/lib/utils';
import {
  loadAutoResponseConfig,
  isWithinBusinessHours,
} from '@/components/messages/auto-response-config';
import { ContactList, type Contact } from '@/components/messages/contact-list';
import { MessageThread } from '@/components/messages/message-thread';
import { MessageInput } from '@/components/messages/message-input';
import { AutoResponseConfigPanel } from '@/components/messages/auto-response-config';
import toast from 'react-hot-toast';
import type { ClientMessage } from '@/types';

export default function MessagesPage() {
  const { user } = useAuth();
  const { generateMessageResponse } = useAI();
  const {
    isRecording,
    isTranscribing,
    startRecording,
    stopRecording,
    transcribeWithWhisper,
  } = useVoice();

  const [messages, setMessages] = useState<ClientMessage[]>([]);
  const [selectedPhone, setSelectedPhone] = useState<string | null>(null);
  const [isGenerating, setIsGenerating] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [showNewConversation, setShowNewConversation] = useState(false);
  const [newPhone, setNewPhone] = useState('');
  const [newName, setNewName] = useState('');
  const [sendLoading, setSendLoading] = useState(false);
  const [voiceText, setVoiceText] = useState('');

  const generatingRef = useRef(false);
  const selectedPhoneRef = useRef(selectedPhone);
  const sendOutboundMessageRef = useRef<((phone: string, content: string, aiGenerated?: boolean, clientName?: string) => Promise<unknown>) | null>(null);
  const generateMessageResponseRef = useRef(generateMessageResponse);
  const userRef = useRef(user);

  // Keep refs fresh without triggering re-renders
  useEffect(() => {
    selectedPhoneRef.current = selectedPhone;
  }, [selectedPhone]);
  useEffect(() => {
    generateMessageResponseRef.current = generateMessageResponse;
  }, [generateMessageResponse]);
  useEffect(() => {
    userRef.current = user;
  }, [user]);

  // ─── Data Fetch ───────────────────────────────────────
  useEffect(() => {
    async function fetchMessages() {
      if (!user?.$id) return;
      try {
        const result = await getMessages(user.$id);
        setMessages(result.documents as unknown as ClientMessage[]);
        if (result.documents.length > 0) {
          const phoneMap = new Map<string, ClientMessage>();
          for (const doc of result.documents) {
            const msg = doc as unknown as ClientMessage;
            const existing = phoneMap.get(msg.clientPhone);
            if (!existing || (msg.sentAt && existing.sentAt && new Date(msg.sentAt) > new Date(existing.sentAt))) {
              phoneMap.set(msg.clientPhone, msg);
            }
          }
          const sorted = [...phoneMap.entries()].sort((a, b) => {
            if (a[1].sentAt && b[1].sentAt) {
              return new Date(b[1].sentAt!).getTime() - new Date(a[1].sentAt!).getTime();
            }
            return 0;
          });
          if (sorted.length > 0) {
            setSelectedPhone(sorted[0][0]);
          }
        }
      } catch (error) {
        console.error('Failed to fetch messages:', error);
      } finally {
        setIsLoading(false);
      }
    }
    fetchMessages();
  }, [user?.$id]);

  // ─── Real-Time Subscription ───────────────────────────
  useRealtime({
    collection: 'messages',
    onCreate: (payload) => {
      const msg = payload as unknown as ClientMessage;
      if (msg.userId === userRef.current?.$id) {
        setMessages(prev => {
          if (prev.some(m => m.$id === msg.$id)) return prev;
          return [...prev, msg];
        });

        if (msg.direction === 'inbound') {
          toast.success(`New message from ${msg.clientName || msg.clientPhone}`);

          const config = loadAutoResponseConfig();
          if (config.enabled && isWithinBusinessHours(config) && !generatingRef.current) {
            handleAutoResponse(msg);
          }
        }
      }
    },
    onDelete: (payload) => {
      const msg = payload as unknown as ClientMessage;
      if (msg.userId === userRef.current?.$id) {
        setMessages(prev => prev.filter(m => m.$id !== msg.$id));
      }
    },
    enabled: !!user?.$id,
  });

  // ─── Auto-Response ────────────────────────────────────
  // Uses refs to avoid dependency on sendOutboundMessage/generateMessageResponse
  const handleAutoResponse = useCallback((inboundMsg: ClientMessage) => {
    const config = loadAutoResponseConfig();
    if (!config.enabled || !isWithinBusinessHours(config)) return;
    if (generatingRef.current) return;

    generatingRef.current = true;
    setIsGenerating(true);

    setMessages(prev => {
      const contextMsgs = prev
        .filter(m => m.clientPhone === inboundMsg.clientPhone)
        .slice(-6)
        .map(m => `${m.direction === 'inbound' ? 'Client' : 'You'}: ${m.content}`);

      generateMessageResponseRef.current(inboundMsg.content, {
        clientName: inboundMsg.clientName || undefined,
        recentMessages: contextMsgs,
      }).then(result => {
        if (result?.response && sendOutboundMessageRef.current) {
          return sendOutboundMessageRef.current(inboundMsg.clientPhone, result.response, true, inboundMsg.clientName);
        }
      }).catch(err => {
        console.error('Auto-response AI failed:', err);
      }).finally(() => {
        generatingRef.current = false;
        setIsGenerating(false);
      });

      return prev;
    });
  }, []);

  // ─── Contact List ─────────────────────────────────────
  const contacts: Contact[] = (() => {
    const phoneMap = new Map<string, Contact>();
    for (const msg of messages) {
      const existing = phoneMap.get(msg.clientPhone);
      if (existing) {
        existing.lastMessage = msg.content;
        if (msg.sentAt) existing.time = msg.sentAt;
        if (msg.direction === 'inbound' && msg.sentAt) {
          const existingTime = existing.time ? new Date(existing.time).getTime() : 0;
          const msgTime = new Date(msg.sentAt).getTime();
          if (msgTime > existingTime) {
            existing.unread++;
          }
        }
      } else {
        phoneMap.set(msg.clientPhone, {
          phone: msg.clientPhone,
          name: msg.clientName || msg.clientPhone,
          lastMessage: msg.content,
          time: msg.sentAt ?? '',
          unread: msg.direction === 'inbound' ? 1 : 0,
        });
      }
    }
    return [...phoneMap.values()];
  })();

  const contactMessages = messages.filter(m => m.clientPhone === selectedPhone);

  // ─── Send Message ─────────────────────────────────────
  const sendOutboundMessage = useCallback(async (
    phone: string,
    content: string,
    aiGenerated: boolean = false,
    clientName?: string
  ) => {
    if (!user?.$id) return;

    try {
      const response = await authFetch('/api/sms/send', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          phone,
          message: content,
          clientName: clientName || '',
          aiGenerated,
        }),
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.error || 'Failed to send message');
      }

      const newMsg: ClientMessage = {
        $id: result.data.$id,
        userId: user.$id,
        clientPhone: phone,
        clientName: clientName || '',
        direction: 'outbound',
        content,
        aiGenerated,
        sentAt: new Date().toISOString(),
      };

      setMessages(prev => {
        if (prev.some(m => m.$id === newMsg.$id)) return prev;
        return [...prev, newMsg];
      });

      return result.data;
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Failed to send';
      toast.error(msg);
      throw err;
    }
  }, [user]);

  // Keep ref fresh
  useEffect(() => {
    sendOutboundMessageRef.current = sendOutboundMessage;
  }, [sendOutboundMessage]);

  const handleSend = useCallback(async (content: string) => {
    if (!selectedPhone || !user?.$id || sendLoading) return;
    setSendLoading(true);
    try {
      await sendOutboundMessage(selectedPhone, content, false);
      toast.success('Message sent');
    } catch {
      // Error already toasted in sendOutboundMessage
    } finally {
      setSendLoading(false);
    }
  }, [selectedPhone, user, sendLoading, sendOutboundMessage]);

  // ─── AI Suggest ───────────────────────────────────────
  const handleAISuggest = useCallback(async () => {
    if (!selectedPhone || isGenerating) return;
    setIsGenerating(true);
    try {
      const contextMsgs = contactMessages
        .slice(-6)
        .map(m => `${m.direction === 'inbound' ? 'Client' : 'You'}: ${m.content}`);

      const lastInbound = [...contactMessages].reverse().find(m => m.direction === 'inbound');

      const result = await generateMessageResponse(
        lastInbound?.content || 'No recent client message',
        {
          clientName: contacts.find(c => c.phone === selectedPhone)?.name || undefined,
          recentMessages: contextMsgs.length > 0 ? contextMsgs : undefined,
        }
      );

      if (result?.response) {
        toast.success('AI suggestion ready — edit and send');
        return result.response;
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'AI suggestion failed';
      toast.error(msg);
    } finally {
      setIsGenerating(false);
    }
    return undefined;
  }, [selectedPhone, isGenerating, contactMessages, contacts, generateMessageResponse]);

  // ─── Voice Input ──────────────────────────────────────
  const handleToggleVoice = useCallback(async () => {
    if (isRecording) {
      try {
        const recording = await stopRecording();
        if (recording?.blob) {
          const text = await transcribeWithWhisper(recording.blob);
          if (text.trim()) {
            setVoiceText(text.trim());
            toast.success('Voice transcribed');
          } else {
            toast.error('Could not understand the audio');
          }
        }
      } catch {
        toast.error('Voice transcription failed');
      }
    } else {
      await startRecording();
    }
  }, [isRecording, stopRecording, startRecording, transcribeWithWhisper]);

  // ─── Delete Message ───────────────────────────────────
  const handleDeleteMessage = useCallback(async (messageId: string) => {
    try {
      await deleteMessage(messageId);
      setMessages(prev => prev.filter(m => m.$id !== messageId));
      toast.success('Message deleted');
    } catch {
      toast.error('Failed to delete message');
    }
  }, []);

  // ─── New Conversation ─────────────────────────────────
  const handleNewConversation = useCallback(() => {
    setNewPhone('');
    setNewName('');
    setShowNewConversation(true);
  }, []);

  const handleCreateConversation = useCallback(() => {
    if (!newPhone.trim()) {
      toast.error('Phone number is required');
      return;
    }
    const cleaned = newPhone.replace(/\D/g, '');
    if (cleaned.length < 7) {
      toast.error('Enter a valid phone number');
      return;
    }
    setSelectedPhone(cleaned);
    setShowNewConversation(false);
    toast.success('Conversation started');
  }, [newPhone]);

  // ─── Loading State ────────────────────────────────────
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
    <PlanGate requiredPlan="pro" feature="Client Texting AI">
    <div className="flex h-[calc(100vh-8rem)] lg:h-[calc(100vh-4rem)] gap-0 -m-4 lg:-m-6">
      {/* ─── Contact List Sidebar ──────────────────── */}
      <div className={cn(
        'w-full lg:w-80 border-r border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-950 flex flex-col flex-shrink-0',
        selectedPhone && 'hidden lg:flex'
      )}>
        <ContactList
          contacts={contacts}
          selectedPhone={selectedPhone}
          onSelect={setSelectedPhone}
          onNewConversation={handleNewConversation}
        />
        <AutoResponseConfigPanel />
      </div>

      {/* ─── Message Thread ────────────────────────── */}
      <div className={cn(
        'flex-1 flex flex-col bg-neutral-50 dark:bg-neutral-950 min-w-0',
        !selectedPhone && 'hidden lg:flex'
      )}>
        {selectedPhone ? (
          <>
            {/* Thread Header */}
            <div className="h-14 px-4 flex items-center justify-between border-b border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-950 flex-shrink-0">
              <div className="flex items-center gap-3 min-w-0">
                <button
                  onClick={() => setSelectedPhone(null)}
                  className="lg:hidden p-1.5 rounded-lg text-neutral-500 hover:bg-neutral-100 dark:hover:bg-neutral-800 transition-colors"
                >
                  <ArrowLeft className="h-4 w-4" />
                </button>
                <div className="min-w-0">
                  <h3 className="font-medium text-neutral-900 dark:text-white text-sm truncate">
                    {contacts.find(c => c.phone === selectedPhone)?.name || selectedPhone}
                  </h3>
                  <p className="text-xs text-neutral-500 truncate">{selectedPhone}</p>
                </div>
              </div>
            </div>

            {/* Messages */}
            <MessageThread
              messages={contactMessages}
              isGenerating={isGenerating}
              onDeleteMessage={handleDeleteMessage}
            />

            {/* Input */}
            <MessageInput
              onSend={handleSend}
              onAISuggest={handleAISuggest}
              onToggleVoice={handleToggleVoice}
              isGenerating={isGenerating}
              isRecording={isRecording}
              isTranscribing={isTranscribing}
              voiceText={voiceText}
              disabled={sendLoading}
            />
          </>
        ) : (
          <div className="flex-1 flex items-center justify-center">
            <div className="text-center">
              <MessageSquare className="h-12 w-12 text-neutral-300 dark:text-neutral-700 mx-auto mb-4" />
              <h3 className="text-lg font-semibold text-neutral-900 dark:text-white mb-2">Select a Conversation</h3>
              <p className="text-sm text-neutral-500 mb-4">Choose a contact to view messages</p>
              <Button variant="secondary" size="sm" onClick={handleNewConversation}>
                <UserPlus className="h-4 w-4 mr-1.5" />
                New Conversation
              </Button>
            </div>
          </div>
        )}
      </div>

      {/* ─── New Conversation Modal ────────────────── */}
      <Modal
        isOpen={showNewConversation}
        onClose={() => setShowNewConversation(false)}
        title="New Conversation"
        size="sm"
      >
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-neutral-700 dark:text-neutral-300 mb-1">
              Phone Number *
            </label>
            <input
              type="tel"
              value={newPhone}
              onChange={e => setNewPhone(e.target.value)}
              placeholder="(555) 123-4567"
              className="w-full h-10 px-3 rounded-lg border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-neutral-900 text-sm focus:outline-none focus:ring-1 focus:ring-brand-500"
              autoFocus
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-neutral-700 dark:text-neutral-300 mb-1">
              Client Name
            </label>
            <input
              type="text"
              value={newName}
              onChange={e => setNewName(e.target.value)}
              placeholder="John Smith"
              className="w-full h-10 px-3 rounded-lg border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-neutral-900 text-sm focus:outline-none focus:ring-1 focus:ring-brand-500"
            />
          </div>
          <div className="flex gap-2 justify-end">
            <Button variant="ghost" size="sm" onClick={() => setShowNewConversation(false)}>
              Cancel
            </Button>
            <Button size="sm" onClick={handleCreateConversation} disabled={!newPhone.trim()}>
              Start Chat
            </Button>
          </div>
        </div>
      </Modal>
    </div>
    </PlanGate>
  );
}
