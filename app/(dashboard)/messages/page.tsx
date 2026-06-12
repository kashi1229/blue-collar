'use client';

import { useState, useRef, useEffect } from 'react';
import {
  MessageSquare, Send, Mic, MicOff, Sparkles,
  Search, Settings, Clock, Phone,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { ScrollAnimate } from '@/components/ui/scroll-animate';
import { useVoice } from '@/hooks/use-voice';
import { formatRelativeTime, cn } from '@/lib/utils';
import toast from 'react-hot-toast';

interface Contact {
  id: string;
  name: string;
  phone: string;
  lastMessage: string;
  time: string;
  unread: number;
  aiEnabled: boolean;
}

interface Message {
  id: string;
  contactId: string;
  content: string;
  direction: 'inbound' | 'outbound';
  aiGenerated: boolean;
  timestamp: Date;
}

const mockContacts: Contact[] = [
  { id: '1', name: 'Sarah Chen', phone: '(555) 123-4567', lastMessage: 'When can you start the kitchen project?', time: '2h ago', unread: 2, aiEnabled: true },
  { id: '2', name: 'Mike Rodriguez', phone: '(555) 234-5678', lastMessage: 'Payment sent for the panel upgrade!', time: '5h ago', unread: 0, aiEnabled: true },
  { id: '3', name: 'James Walker', phone: '(555) 345-6789', lastMessage: 'Can you add another outlet in the garage?', time: '1d ago', unread: 1, aiEnabled: false },
  { id: '4', name: 'Emily Davis', phone: '(555) 456-7890', lastMessage: 'Thanks for the quote!', time: '2d ago', unread: 0, aiEnabled: true },
];

const mockMessages: Message[] = [
  { id: '1', contactId: '1', content: 'Hi, I saw your estimate for the kitchen rewiring. When can you start?', direction: 'inbound', aiGenerated: false, timestamp: new Date(Date.now() - 7200000) },
  { id: '2', contactId: '1', content: 'Hi Sarah! I can start the kitchen project as early as next Monday. Would you prefer morning or afternoon? I\'ll need about 2-3 days to complete everything.', direction: 'outbound', aiGenerated: true, timestamp: new Date(Date.now() - 7000000) },
  { id: '3', contactId: '1', content: 'Morning works best for me. What time should I expect you?', direction: 'inbound', aiGenerated: false, timestamp: new Date(Date.now() - 6800000) },
  { id: '4', contactId: '1', content: 'I\'ll arrive at 8:00 AM on Monday. I\'ll bring all materials listed in the estimate. Please make sure the kitchen area is clear of small appliances. See you then!', direction: 'outbound', aiGenerated: true, timestamp: new Date(Date.now() - 6600000) },
];

export default function MessagesPage() {
  const [contacts] = useState<Contact[]>(mockContacts);
  const [selectedContact, setSelectedContact] = useState<Contact>(mockContacts[0]);
  const [messages, setMessages] = useState<Message[]>(mockMessages);
  const [newMessage, setNewMessage] = useState('');
  const [isGenerating, setIsGenerating] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const { isRecording, startRecording, stopRecording } = useVoice();

  const contactMessages = messages.filter(m => m.contactId === selectedContact.id);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [contactMessages.length]);

  const handleSend = () => {
    if (!newMessage.trim()) return;
    setMessages(prev => [...prev, {
      id: Math.random().toString(),
      contactId: selectedContact.id,
      content: newMessage,
      direction: 'outbound',
      aiGenerated: false,
      timestamp: new Date(),
    }]);
    setNewMessage('');
    toast.success('Message sent!');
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

  return (
    <div className="flex h-[calc(100vh-8rem)] lg:h-[calc(100vh-4rem)] gap-0 -m-4 lg:-m-6">
      {/* Contact List */}
      <div className={cn(
        'w-full lg:w-80 border-r border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-950 flex flex-col',
        selectedContact && 'hidden lg:flex'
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
          {contacts.map(contact => (
            <button
              key={contact.id}
              onClick={() => setSelectedContact(contact)}
              className={cn(
                'w-full p-4 text-left hover:bg-neutral-50 dark:hover:bg-neutral-900 transition-colors border-b border-neutral-100 dark:border-neutral-800/50',
                selectedContact.id === contact.id && 'bg-brand-500/5 border-l-2 border-l-brand-500'
              )}
            >
              <div className="flex items-center justify-between mb-1">
                <span className="font-medium text-sm text-neutral-900 dark:text-white">{contact.name}</span>
                <span className="text-xs text-neutral-400">{contact.time}</span>
              </div>
              <p className="text-xs text-neutral-500 truncate">{contact.lastMessage}</p>
              <div className="flex items-center gap-2 mt-1">
                {contact.aiEnabled && <Badge className="text-[10px] py-0 bg-brand-500/10 text-brand-600">AI On</Badge>}
                {contact.unread > 0 && (
                  <span className="h-4 w-4 rounded-full bg-brand-500 text-white text-[10px] flex items-center justify-center">
                    {contact.unread}
                  </span>
                )}
              </div>
            </button>
          ))}
        </div>
      </div>

      {/* Message Thread */}
      <div className={cn(
        'flex-1 flex flex-col bg-neutral-50 dark:bg-neutral-950',
        !selectedContact && 'hidden lg:flex'
      )}>
        {selectedContact ? (
          <>
            <div className="h-16 px-4 flex items-center justify-between border-b border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-950">
              <div className="flex items-center gap-3">
                <button onClick={() => setSelectedContact(null as unknown as Contact)} className="lg:hidden p-1 rounded text-neutral-500">
                  ←
                </button>
                <div>
                  <h3 className="font-medium text-neutral-900 dark:text-white text-sm">{selectedContact.name}</h3>
                  <p className="text-xs text-neutral-500">{selectedContact.phone}</p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <Badge className={selectedContact.aiEnabled ? 'bg-brand-500/10 text-brand-600' : 'bg-neutral-100 text-neutral-500'}>
                  <Sparkles className="h-3 w-3 mr-1" />
                  AI {selectedContact.aiEnabled ? 'On' : 'Off'}
                </Badge>
              </div>
            </div>

            <div className="flex-1 overflow-y-auto p-4 space-y-3">
              {contactMessages.map(msg => (
                <div key={msg.id} className={cn('flex', msg.direction === 'outbound' ? 'justify-end' : 'justify-start')}>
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
                      <span>{msg.timestamp.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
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
