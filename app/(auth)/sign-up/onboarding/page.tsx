'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Zap, Wrench, Thermometer, HardHat, ChevronRight,
  Building2, Phone, MapPin, CheckCircle2, Check, Crown,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { useAuth } from '@/hooks/use-auth';
import { updateUserPrefs } from '@/lib/auth';
import { PLANS, type PlanId } from '@/lib/plans';
import toast from 'react-hot-toast';

const trades = [
  { id: 'electrician', name: 'Electrician', icon: Zap, description: 'Residential and commercial electrical work' },
  { id: 'plumber', name: 'Plumber', icon: Wrench, description: 'Pipe fitting, repair, and installation' },
  { id: 'hvac', name: 'HVAC', icon: Thermometer, description: 'Heating, ventilation, and air conditioning' },
  { id: 'general', name: 'General Contractor', icon: HardHat, description: 'Multi-trade project management' },
] as const;

const experienceLevels = [
  'Less than 1 year',
  '1-3 years',
  '3-5 years',
  '5-10 years',
  '10+ years',
];

export default function OnboardingPage() {
  const router = useRouter();
  const { user, refreshUser } = useAuth();
  const [step, setStep] = useState(1);
  const [selectedTrade, setSelectedTrade] = useState('');
  const [businessName, setBusinessName] = useState('');
  const [phone, setPhone] = useState('');
  const [serviceArea, setServiceArea] = useState('');
  const [experience, setExperience] = useState('');
  const [selectedPlan, setSelectedPlan] = useState<PlanId>('free');
  const [isSaving, setIsSaving] = useState(false);

  const handleComplete = async () => {
    if (isSaving) return;
    setIsSaving(true);
    try {
      if (user) {
        await updateUserPrefs({
          trade: (selectedTrade || 'electrician') as 'electrician' | 'plumber' | 'hvac' | 'general',
          businessName,
          phone,
          serviceArea,
          plan: selectedPlan,
        });
        await refreshUser();
      }
      toast.success('Welcome to Blue-Collar AI!');
      router.push('/dashboard');
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : 'Failed to save setup. Please try again.');
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="min-h-screen bg-white dark:bg-neutral-950 flex items-center justify-center p-4">
      <div className="w-full max-w-2xl">
        {/* Step indicators */}
        <div className="text-center mb-8">
          <div className="flex items-center justify-center gap-2 mb-4">
            {[1, 2, 3, 4].map(s => (
              <div key={s} className="flex items-center">
                <div className={`h-8 w-8 rounded-full flex items-center justify-center text-sm font-medium transition-colors ${
                  s <= step
                    ? 'bg-brand-500 text-white'
                    : 'bg-neutral-200 dark:bg-neutral-800 text-neutral-500'
                }`}>
                  {s < step ? <CheckCircle2 className="h-4 w-4" /> : s}
                </div>
                {s < 4 && (
                  <div className={`w-12 h-0.5 mx-1 ${s < step ? 'bg-brand-500' : 'bg-neutral-200 dark:bg-neutral-800'}`} />
                )}
              </div>
            ))}
          </div>
          <h1 className="text-2xl font-bold text-neutral-900 dark:text-white">
            {step === 1 && "What's your trade?"}
            {step === 2 && 'Tell us about your business'}
            {step === 3 && 'Choose your plan'}
            {step === 4 && 'Almost there!'}
          </h1>
          <p className="text-sm text-neutral-500 mt-2">
            {step === 1 && 'Select your primary trade to customize your experience'}
            {step === 2 && 'This helps us tailor the app to your needs'}
            {step === 3 && 'Start free, upgrade anytime'}
            {step === 4 && 'Review your information and complete setup'}
          </p>
        </div>

        <AnimatePresence mode="wait">
          {step === 1 && (
            <motion.div
              key="step1"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              className="grid grid-cols-1 sm:grid-cols-2 gap-4"
            >
              {trades.map(trade => (
                <button
                  key={trade.id}
                  onClick={() => setSelectedTrade(trade.id)}
                  className={`p-6 rounded-xl border-2 text-left transition-all ${
                    selectedTrade === trade.id
                      ? 'border-brand-500 bg-brand-500/5'
                      : 'border-neutral-200 dark:border-neutral-800 hover:border-neutral-300 dark:hover:border-neutral-700'
                  }`}
                >
                  <trade.icon className={`h-8 w-8 mb-3 ${
                    selectedTrade === trade.id ? 'text-brand-500' : 'text-neutral-400'
                  }`} />
                  <h3 className="font-semibold text-neutral-900 dark:text-white">{trade.name}</h3>
                  <p className="text-sm text-neutral-500 mt-1">{trade.description}</p>
                </button>
              ))}
            </motion.div>
          )}

          {step === 2 && (
            <motion.div
              key="step2"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              className="space-y-4"
            >
              <Input
                label="Business Name"
                placeholder="Your business name"
                icon={<Building2 className="h-4 w-4" />}
                value={businessName}
                onChange={e => setBusinessName(e.target.value)}
              />
              <Input
                label="Phone Number"
                type="tel"
                placeholder="(555) 123-4567"
                icon={<Phone className="h-4 w-4" />}
                value={phone}
                onChange={e => setPhone(e.target.value)}
              />
              <Input
                label="Service Area"
                placeholder="City, State"
                icon={<MapPin className="h-4 w-4" />}
                value={serviceArea}
                onChange={e => setServiceArea(e.target.value)}
              />
              <div>
                <label className="block text-sm font-medium text-neutral-700 dark:text-neutral-300 mb-1.5">
                  Years of Experience
                </label>
                <div className="grid grid-cols-3 gap-2">
                  {experienceLevels.map(level => (
                    <button
                      key={level}
                      onClick={() => setExperience(level)}
                      className={`px-3 py-2 rounded-lg border text-sm transition-all ${
                        experience === level
                          ? 'border-brand-500 bg-brand-500/5 text-brand-600 dark:text-brand-400'
                          : 'border-neutral-200 dark:border-neutral-800 text-neutral-600 dark:text-neutral-400 hover:border-neutral-300'
                      }`}
                    >
                      {level}
                    </button>
                  ))}
                </div>
              </div>
            </motion.div>
          )}

          {step === 3 && (
            <motion.div
              key="step3"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              className="grid grid-cols-1 sm:grid-cols-2 gap-4"
            >
              {PLANS.map(plan => (
                <button
                  key={plan.id}
                  onClick={() => setSelectedPlan(plan.id)}
                  className={`p-6 rounded-xl border-2 text-left transition-all relative ${
                    selectedPlan === plan.id
                      ? 'border-brand-500 bg-brand-500/5'
                      : 'border-neutral-200 dark:border-neutral-800 hover:border-neutral-300 dark:hover:border-neutral-700'
                  }`}
                >
                  {plan.highlighted && (
                    <Badge className="absolute -top-2.5 right-4 bg-brand-500 text-white text-xs">
                      <Crown className="h-3 w-3 mr-1" /> Popular
                    </Badge>
                  )}
                  <div className="flex items-center justify-between mb-2">
                    <h3 className="font-semibold text-neutral-900 dark:text-white">{plan.name}</h3>
                    {selectedPlan === plan.id && (
                      <CheckCircle2 className="h-5 w-5 text-brand-500" />
                    )}
                  </div>
                  <p className="text-2xl font-bold text-neutral-900 dark:text-white mb-1">
                    {plan.monthlyPrice === 0 ? 'Free' : `$${plan.monthlyPrice}`}
                    {plan.monthlyPrice > 0 && <span className="text-sm font-normal text-neutral-500">/mo</span>}
                  </p>
                  <p className="text-sm text-neutral-500 mb-3">{plan.description}</p>
                  <ul className="space-y-1.5">
                    {plan.features.slice(0, 4).map((f, i) => (
                      <li key={i} className="flex items-center gap-1.5 text-xs">
                        <Check className={`h-3.5 w-3.5 shrink-0 ${f.included ? 'text-success-500' : 'text-neutral-300 dark:text-neutral-600'}`} />
                        <span className={f.included ? 'text-neutral-700 dark:text-neutral-300' : 'text-neutral-400 dark:text-neutral-500'}>
                          {f.label}
                        </span>
                      </li>
                    ))}
                  </ul>
                </button>
              ))}
            </motion.div>
          )}

          {step === 4 && (
            <motion.div
              key="step4"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
            >
              <Card>
                <h3 className="font-semibold text-neutral-900 dark:text-white mb-4">Your Setup</h3>
                <div className="space-y-3 text-sm">
                  <div className="flex justify-between">
                    <span className="text-neutral-500">Trade</span>
                    <span className="font-medium text-neutral-900 dark:text-white capitalize">{selectedTrade || 'Electrician'}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-neutral-500">Business</span>
                    <span className="font-medium text-neutral-900 dark:text-white">{businessName || 'Not set'}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-neutral-500">Phone</span>
                    <span className="font-medium text-neutral-900 dark:text-white">{phone || 'Not set'}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-neutral-500">Service Area</span>
                    <span className="font-medium text-neutral-900 dark:text-white">{serviceArea || 'Not set'}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-neutral-500">Experience</span>
                    <span className="font-medium text-neutral-900 dark:text-white">{experience || 'Not set'}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-neutral-500">Plan</span>
                    <span className="font-medium text-neutral-900 dark:text-white">
                      {PLANS.find(p => p.id === selectedPlan)?.name || 'Free'}
                      {selectedPlan !== 'free' && ` — $${PLANS.find(p => p.id === selectedPlan)?.monthlyPrice}/mo`}
                    </span>
                  </div>
                </div>
              </Card>
            </motion.div>
          )}
        </AnimatePresence>

        <div className="flex justify-between mt-8">
          {step > 1 ? (
            <Button variant="ghost" onClick={() => setStep(s => s - 1)}>
              Back
            </Button>
          ) : (
            <div />
          )}

          {step < 4 ? (
            <Button
              onClick={() => setStep(s => s + 1)}
              disabled={step === 1 && !selectedTrade}
            >
              Continue
              <ChevronRight className="h-4 w-4" />
            </Button>
          ) : (
            <Button onClick={handleComplete} isLoading={isSaving}>
              Complete Setup
              <CheckCircle2 className="h-4 w-4" />
            </Button>
          )}
        </div>

        <button
          onClick={() => router.push('/sign-in')}
          className="w-full mt-4 text-sm text-neutral-500 hover:text-neutral-700 dark:hover:text-neutral-300 text-center"
        >
          Skip for now
        </button>
      </div>
    </div>
  );
}
