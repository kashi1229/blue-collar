'use client';

import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Mic, Pause, Play, Square, Trash2,
  FileText, Plus, ArrowRight,
  CheckCircle2, Loader2, Sparkles,
  RotateCcw,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { ScrollAnimate } from '@/components/ui/scroll-animate';
import { useVoice } from '@/hooks/use-voice';
import { useAuth } from '@/hooks/use-auth';
import { authFetch } from '@/lib/auth-fetch';
import { createJob, createQuote } from '@/lib/database';
import { cn, formatCurrency, generateId, calculateSubtotal, calculateTax } from '@/lib/utils';
import toast from 'react-hot-toast';

type Step = 'record' | 'transcribe' | 'review' | 'quote' | 'export';

interface LineItem {
  id: string;
  description: string;
  quantity: number;
  unitPrice: number;
}

function formatDuration(seconds: number): string {
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
}

function AudioLevelBars({ frequencyData, isActive }: { frequencyData: number[]; isActive: boolean }) {
  return (
    <div className="flex items-end justify-center gap-[3px] h-16 px-4">
      {frequencyData.map((level, i) => {
        const height = isActive ? Math.max(4, level * 64) : 4;
        const opacity = isActive ? 0.4 + level * 0.6 : 0.3;
        return (
          <motion.div
            key={i}
            className="w-2 rounded-full bg-brand-500"
            animate={{ height, opacity }}
            transition={{ duration: 0.05, ease: 'easeOut' }}
          />
        );
      })}
    </div>
  );
}

export default function EstimatorPage() {
  const { user } = useAuth();
  const [step, setStep] = useState<Step>('record');
  const [transcription, setTranscription] = useState('');
  const [quoteItems, setQuoteItems] = useState<LineItem[]>([]);
  const [notes, setNotes] = useState('');
  const [clientName, setClientName] = useState('');
  const [clientEmail, setClientEmail] = useState('');
  const [clientPhone, setClientPhone] = useState('');
  const [clientAddress, setClientAddress] = useState('');
  const [isSaving, setIsSaving] = useState(false);

  const {
    isRecording, isPaused, duration, frequencyData,
    transcript, interimTranscript, isSpeechSupported,
    startRecording, stopRecording, pauseRecording,
    resumeRecording, cancelRecording, transcribeWithWhisper, error,
  } = useVoice();

  const handleStartRecording = async () => {
    await startRecording();
  };

  const handleStopRecording = async () => {
    const recording = await stopRecording();
    if (recording) {
      setStep('transcribe');

      // Try Web Speech API transcript first
      let finalText = transcript.trim();

      // If Web Speech API didn't produce text (network error, unsupported, no speech),
      // always try local Whisper as fallback
      if (!finalText) {
        try {
          finalText = await transcribeWithWhisper(recording.blob);
        } catch (whisperErr) {
          console.error('Whisper fallback failed:', whisperErr);
          toast.error('Transcription failed. Please type your job description instead.');
          setStep('record');
          return;
        }
      }

      if (!finalText) {
        toast.error('No speech detected. Please try again or type your description.');
        setStep('record');
        return;
      }

      // Show transcription for user review BEFORE sending to AI
      setTranscription(finalText);
      setStep('review');
    }
  };

  const handleGenerateQuote = async () => {
    if (!transcription.trim()) {
      toast.error('Please enter a job description.');
      return;
    }

    if (transcription.trim().length < 10) {
      toast.error('Description is too short. Please provide more detail about the job.');
      return;
    }

    setStep('transcribe');

    try {
      const response = await authFetch('/api/ai/quote', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ transcription: transcription.trim() }),
      });

      const data = await response.json();

      if (!response.ok) {
        if (response.status === 422 && data.empty) {
          toast.error(
            'Could not generate a quote. Please describe the job in more detail — include what work needs to be done, materials, and scope.',
            { duration: 6000 }
          );
          setStep('review');
          return;
        }
        throw new Error(data.error || 'Failed to generate quote');
      }

      if (data.data?.items) {
        setQuoteItems(data.data.items.map((item: { description: string; quantity: number; unitPrice: number }) => ({
          ...item,
          id: generateId(),
        })));
        if (data.data.notes) setNotes(data.data.notes);
        toast.success('Quote generated successfully!');
        setStep('quote');
      } else {
        throw new Error('Invalid quote response');
      }
    } catch (err) {
      console.error('Quote generation error:', err);
      toast.error(err instanceof Error ? err.message : 'Failed to generate quote. Please try again.');
      setStep('review');
    }
  };

  const handleCancel = () => {
    cancelRecording();
    setStep('record');
  };

  const addLineItem = () => {
    setQuoteItems(prev => [...prev, {
      id: generateId(),
      description: '',
      quantity: 1,
      unitPrice: 0,
    }]);
  };

  const updateLineItem = (id: string, field: keyof LineItem, value: string | number) => {
    setQuoteItems(prev => prev.map(item =>
      item.id === id ? { ...item, [field]: value } : item
    ));
  };

  const removeLineItem = (id: string) => {
    setQuoteItems(prev => prev.filter(item => item.id !== id));
  };

  const subtotal = calculateSubtotal(quoteItems);
  const tax = calculateTax(subtotal);
  const total = subtotal + tax;

  const handleExport = async () => {
    if (!user?.$id) {
      toast.error('You must be logged in');
      return;
    }
    setIsSaving(true);
    try {
      // Create a job first
      const job = await createJob({
        userId: user.$id,
        title: clientName ? `Job for ${clientName}` : 'Voice Estimate',
        description: transcription.slice(0, 200),
        status: 'draft',
        clientName,
        clientEmail,
        clientPhone,
        address: clientAddress,
        quoteAmount: total,
        invoiceAmount: 0,
      });

      // Create the quote
      await createQuote({
        jobId: job.$id,
        userId: user.$id,
        items: quoteItems.map(item => ({
          ...item,
          total: item.quantity * item.unitPrice,
        })),
        subtotal,
        tax,
        taxRate: 0.08,
        total,
        status: 'draft',
        notes,
      });

      toast.success('Quote saved to Appwrite!');
      setStep('export');
    } catch (error) {
      console.error('Failed to save quote:', error);
      toast.error('Failed to save quote');
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="space-y-6 max-w-4xl mx-auto">
      <ScrollAnimate>
        <div>
          <h1 className="text-2xl font-bold text-neutral-900 dark:text-white">Voice Estimator</h1>
          <p className="text-neutral-500 text-sm mt-1">Describe your job. Get a professional quote in seconds.</p>
        </div>
      </ScrollAnimate>

      <ScrollAnimate delay={0.1}>
        <div className="flex items-center gap-2 mb-6">
          {(['record', 'review', 'quote', 'export'] as Step[]).map((s, i) => (
            <div key={s} className="flex items-center">
              <div className={cn(
                'h-8 w-8 rounded-full flex items-center justify-center text-xs font-medium transition-colors',
                step === s ? 'bg-brand-500 text-white' :
                (['record', 'review', 'quote', 'export'].indexOf(step) > i)
                  ? 'bg-green-500 text-white' : 'bg-neutral-200 dark:bg-neutral-800 text-neutral-500'
              )}>
                {(['record', 'review', 'quote', 'export'].indexOf(step) > i)
                  ? <CheckCircle2 className="h-4 w-4" /> : i + 1}
              </div>
              {i < 3 && <div className={cn(
                'w-12 h-0.5 mx-1',
                (['record', 'review', 'quote', 'export'].indexOf(step) > i)
                  ? 'bg-green-500' : 'bg-neutral-200 dark:bg-neutral-800'
              )} />}
            </div>
          ))}
          <div className="flex gap-2 ml-auto text-xs text-neutral-500">
            <span>Record</span>
            <span>→</span>
            <span>Review</span>
            <span>→</span>
            <span>Quote</span>
            <span>→</span>
            <span>Export</span>
          </div>
        </div>
      </ScrollAnimate>

      <AnimatePresence mode="wait">
        {step === 'record' && (
          <motion.div
            key="record"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
          >
            <Card className="text-center py-12">
              {error && (
                <div className="mb-6 p-3 rounded-lg bg-error-50 dark:bg-error-500/10 text-error-500 text-sm">
                  {error}
                </div>
              )}

              {!isSpeechSupported && (
                <div className="mb-6 p-3 rounded-lg bg-amber-50 dark:bg-amber-500/10 text-amber-600 dark:text-amber-400 text-sm">
                  Speech recognition will use server-side transcription (requires OPENAI_API_KEY). For free client-side transcription, use Chrome, Edge, or Safari.
                </div>
              )}

              <div className="mb-8">
                <AudioLevelBars frequencyData={frequencyData} isActive={isRecording && !isPaused} />
              </div>

              <div className="text-4xl font-mono font-bold text-neutral-900 dark:text-white mb-2">
                {formatDuration(duration)}
              </div>
              <p className="text-sm text-neutral-500 mb-2">
                {isRecording ? (isPaused ? 'Paused' : 'Recording...') : 'Tap to start recording'}
              </p>

              {/* Show live transcript while recording */}
              {isRecording && (transcript || interimTranscript) && (
                <div className="max-w-md mx-auto mb-6 p-3 rounded-lg bg-neutral-50 dark:bg-neutral-800/50 text-left">
                  <p className="text-xs text-neutral-400 mb-1">Live transcript:</p>
                  <p className="text-sm text-neutral-700 dark:text-neutral-300">
                    {transcript}
                    {interimTranscript && (
                      <span className="text-neutral-400 dark:text-neutral-500">{interimTranscript}</span>
                    )}
                  </p>
                </div>
              )}

              <div className="flex items-center justify-center gap-4">
                {!isRecording ? (
                  <button
                    onClick={handleStartRecording}
                    className="h-20 w-20 rounded-full bg-brand-500 hover:bg-brand-600 flex items-center justify-center text-white shadow-lg shadow-brand-500/30 transition-all hover:scale-105 active:scale-95"
                  >
                    <Mic className="h-8 w-8" />
                  </button>
                ) : (
                  <>
                    <button
                      onClick={handleCancel}
                      className="h-12 w-12 rounded-full bg-neutral-200 dark:bg-neutral-800 hover:bg-neutral-300 dark:hover:bg-neutral-700 flex items-center justify-center text-neutral-600 dark:text-neutral-400 transition-all"
                    >
                      <Trash2 className="h-5 w-5" />
                    </button>
                    {isPaused ? (
                      <button
                        onClick={resumeRecording}
                        className="h-20 w-20 rounded-full bg-brand-500 hover:bg-brand-600 flex items-center justify-center text-white shadow-lg shadow-brand-500/30 transition-all"
                      >
                        <Play className="h-8 w-8" />
                      </button>
                    ) : (
                      <button
                        onClick={pauseRecording}
                        className="h-16 w-16 rounded-full bg-amber-500 hover:bg-amber-600 flex items-center justify-center text-white shadow-lg shadow-amber-500/30 transition-all"
                      >
                        <Pause className="h-6 w-6" />
                      </button>
                    )}
                    <button
                      onClick={handleStopRecording}
                      className="h-12 w-12 rounded-full bg-error-500 hover:bg-error-600 flex items-center justify-center text-white shadow-lg shadow-error-500/30 transition-all"
                    >
                      <Square className="h-5 w-5 fill-current" />
                    </button>
                  </>
                )}
              </div>

              <p className="mt-8 text-xs text-neutral-400 max-w-sm mx-auto">
                Describe the job in detail — include materials, labor hours, and any special requirements for the most accurate quote.
              </p>
            </Card>
          </motion.div>
        )}

        {step === 'transcribe' && (
          <motion.div
            key="transcribe"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
          >
            <Card className="text-center py-12">
              <Loader2 className="h-12 w-12 text-brand-500 animate-spin mx-auto mb-4" />
              <h3 className="text-lg font-semibold text-neutral-900 dark:text-white mb-2">
                Generating your quote...
              </h3>
              <p className="text-sm text-neutral-500">
                AI is analyzing your description and creating line items
              </p>
            </Card>
          </motion.div>
        )}

        {step === 'review' && (
          <motion.div
            key="review"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            className="space-y-6"
          >
            <Card>
              <div className="flex items-center justify-between mb-4">
                <h3 className="font-semibold text-neutral-900 dark:text-white flex items-center gap-2">
                  <Sparkles className="h-4 w-4 text-brand-500" />
                  Your Transcription
                </h3>
                <Button variant="ghost" size="sm" onClick={() => setStep('record')}>
                  <RotateCcw className="h-4 w-4" />
                  Re-record
                </Button>
              </div>
              <p className="text-sm text-neutral-500 mb-3">
                Review and edit your description below, then tap &quot;Generate Quote&quot;.
              </p>
              <Textarea
                value={transcription}
                onChange={e => setTranscription(e.target.value)}
                placeholder="Describe the electrical job in detail — what work needs to be done, which rooms, what materials, etc."
                className="text-sm min-h-[120px]"
              />
              <div className="mt-3 flex items-center justify-between">
                <p className="text-xs text-neutral-400">
                  {transcription.length} characters
                </p>
                <p className="text-xs text-neutral-400">
                  {transcription.trim().length < 10 ? 'Need at least 10 characters' : 'Ready to generate'}
                </p>
              </div>
            </Card>

            <div className="flex gap-3">
              <Button variant="secondary" onClick={() => setStep('record')} className="flex-1">
                <RotateCcw className="h-4 w-4" />
                Start Over
              </Button>
              <Button
                onClick={handleGenerateQuote}
                className="flex-1"
                disabled={transcription.trim().length < 10}
              >
                <Sparkles className="h-4 w-4" />
                Generate Quote
                <ArrowRight className="h-4 w-4" />
              </Button>
            </div>
          </motion.div>
        )}

        {step === 'quote' && (
          <motion.div
            key="quote"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            className="space-y-6"
          >
            <Card>
              <div className="flex items-center justify-between mb-4">
                <h3 className="font-semibold text-neutral-900 dark:text-white flex items-center gap-2">
                  <Sparkles className="h-4 w-4 text-brand-500" />
                  Transcription
                </h3>
                <Button variant="ghost" size="sm" onClick={() => setStep('record')}>
                  <RotateCcw className="h-4 w-4" />
                  Re-record
                </Button>
              </div>
              <Textarea
                value={transcription}
                onChange={e => setTranscription(e.target.value)}
                className="text-sm"
              />
            </Card>

            <Card>
              <div className="flex items-center justify-between mb-4">
                <h3 className="font-semibold text-neutral-900 dark:text-white">Client Information</h3>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <Input
                  label="Client Name"
                  placeholder="John Smith"
                  value={clientName}
                  onChange={e => setClientName(e.target.value)}
                />
                <Input
                  label="Email"
                  type="email"
                  placeholder="john@example.com"
                  value={clientEmail}
                  onChange={e => setClientEmail(e.target.value)}
                />
                <Input
                  label="Phone"
                  type="tel"
                  placeholder="(555) 123-4567"
                  value={clientPhone}
                  onChange={e => setClientPhone(e.target.value)}
                />
                <Input
                  label="Address"
                  placeholder="123 Main St, City, State"
                  value={clientAddress}
                  onChange={e => setClientAddress(e.target.value)}
                />
              </div>
            </Card>

            <Card>
              <div className="flex items-center justify-between mb-4">
                <h3 className="font-semibold text-neutral-900 dark:text-white">Line Items</h3>
                <Button variant="ghost" size="sm" onClick={addLineItem}>
                  <Plus className="h-4 w-4" />
                  Add Item
                </Button>
              </div>

              <div className="space-y-3">
                <div className="grid grid-cols-12 gap-2 text-xs font-medium text-neutral-500 px-1">
                  <div className="col-span-5">Description</div>
                  <div className="col-span-2 text-center">Qty</div>
                  <div className="col-span-2 text-right">Unit Price</div>
                  <div className="col-span-2 text-right">Total</div>
                  <div className="col-span-1" />
                </div>

                {quoteItems.map(item => (
                  <div key={item.id} className="grid grid-cols-12 gap-2 items-center">
                    <div className="col-span-5">
                      <input
                        value={item.description}
                        onChange={e => updateLineItem(item.id, 'description', e.target.value)}
                        className="w-full h-9 px-2 rounded border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-900 text-sm text-neutral-900 dark:text-neutral-100 focus:outline-none focus:ring-1 focus:ring-brand-500"
                        placeholder="Item description"
                      />
                    </div>
                    <div className="col-span-2">
                      <input
                        type="number"
                        value={item.quantity}
                        onChange={e => updateLineItem(item.id, 'quantity', Number(e.target.value))}
                        className="w-full h-9 px-2 rounded border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-900 text-sm text-center text-neutral-900 dark:text-neutral-100 focus:outline-none focus:ring-1 focus:ring-brand-500"
                        min="1"
                      />
                    </div>
                    <div className="col-span-2">
                      <input
                        type="number"
                        value={item.unitPrice}
                        onChange={e => updateLineItem(item.id, 'unitPrice', Number(e.target.value))}
                        className="w-full h-9 px-2 rounded border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-900 text-sm text-right text-neutral-900 dark:text-neutral-100 focus:outline-none focus:ring-1 focus:ring-brand-500"
                        min="0"
                        step="0.01"
                      />
                    </div>
                    <div className="col-span-2 text-right text-sm font-medium text-neutral-900 dark:text-white">
                      {formatCurrency(item.quantity * item.unitPrice)}
                    </div>
                    <div className="col-span-1 flex justify-end">
                      <button
                        onClick={() => removeLineItem(item.id)}
                        className="p-1 rounded text-neutral-400 hover:text-error-500 transition-colors"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>

              <div className="mt-6 pt-4 border-t border-neutral-200 dark:border-neutral-800 space-y-2">
                <div className="flex justify-between text-sm">
                  <span className="text-neutral-500">Subtotal</span>
                  <span className="font-medium text-neutral-900 dark:text-white">{formatCurrency(subtotal)}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-neutral-500">Tax (8%)</span>
                  <span className="font-medium text-neutral-900 dark:text-white">{formatCurrency(tax)}</span>
                </div>
                <div className="flex justify-between text-lg font-bold pt-2 border-t border-neutral-200 dark:border-neutral-800">
                  <span className="text-neutral-900 dark:text-white">Total</span>
                  <span className="text-brand-500">{formatCurrency(total)}</span>
                </div>
              </div>
            </Card>

            <Card>
              <Textarea
                label="Notes (optional)"
                placeholder="Additional notes or terms..."
                value={notes}
                onChange={e => setNotes(e.target.value)}
              />
            </Card>

            <div className="flex gap-3">
              <Button variant="secondary" onClick={() => setStep('record')} className="flex-1">
                <RotateCcw className="h-4 w-4" />
                Start Over
              </Button>
              <Button onClick={handleExport} className="flex-1" disabled={isSaving}>
                {isSaving ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <>
                    <FileText className="h-4 w-4" />
                    Save Quote
                    <ArrowRight className="h-4 w-4" />
                  </>
                )}
              </Button>
            </div>
          </motion.div>
        )}

        {step === 'export' && (
          <motion.div
            key="export"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            className="space-y-6"
          >
            <Card className="text-center py-8">
              <CheckCircle2 className="h-16 w-16 text-green-500 mx-auto mb-4" />
              <h3 className="text-xl font-bold text-neutral-900 dark:text-white mb-2">
                Quote Saved!
              </h3>
              <p className="text-neutral-500 mb-6">
                Your quote has been saved to your account
              </p>

              <div className="bg-neutral-50 dark:bg-neutral-800/50 rounded-xl p-6 max-w-md mx-auto text-left mb-6">
                <div className="flex items-center gap-2 mb-4">
                  <div className="h-8 w-8 rounded bg-brand-500 flex items-center justify-center">
                    <FileText className="h-4 w-4 text-white" />
                  </div>
                  <div>
                    <div className="font-semibold text-neutral-900 dark:text-white text-sm">Quote Saved</div>
                    <div className="text-xs text-neutral-500">{quoteItems.length} line items</div>
                  </div>
                </div>
                <div className="space-y-2 text-sm">
                  <div className="flex justify-between">
                    <span className="text-neutral-500">Total</span>
                    <span className="font-bold text-brand-500">{formatCurrency(total)}</span>
                  </div>
                </div>
              </div>

              <div className="flex gap-3 justify-center">
                <Button variant="secondary" onClick={() => {
                  setStep('record');
                  setTranscription('');
                  setQuoteItems([]);
                  setNotes('');
                  setClientName('');
                  setClientEmail('');
                  setClientPhone('');
                  setClientAddress('');
                }}>
                  <Mic className="h-4 w-4" />
                  New Estimate
                </Button>
              </div>
            </Card>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
