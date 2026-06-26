'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Mail, Lock, Eye, EyeOff, User } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useAuth } from '@/hooks/use-auth';
import toast from 'react-hot-toast';

const signUpSchema = z.object({
  name: z.string().min(2, 'Name must be at least 2 characters'),
  email: z.string().email('Please enter a valid email address'),
  password: z
    .string()
    .min(8, 'Password must be at least 8 characters')
    .regex(/[A-Z]/, 'Password must contain at least one uppercase letter')
    .regex(/[0-9]/, 'Password must contain at least one number'),
  confirmPassword: z.string(),
  agreeToTerms: z.boolean().refine(val => val === true, 'You must agree to the terms'),
}).refine(data => data.password === data.confirmPassword, {
  message: 'Passwords do not match',
  path: ['confirmPassword'],
});

type SignUpFormData = z.infer<typeof signUpSchema>;

export default function SignUpPage() {
  const router = useRouter();
  const { register: registerUser, isAuthenticated, isLoading } = useAuth();
  const [showPassword, setShowPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [justRegistered, setJustRegistered] = useState(false);

  // Redirect to dashboard if already authenticated (skip during onboarding redirect)
  useEffect(() => {
    if (!isLoading && isAuthenticated && !justRegistered) {
      router.replace('/dashboard');
    }
  }, [isAuthenticated, isLoading, justRegistered, router]);

  const {
    register,
    handleSubmit,
    watch,
    formState: { errors },
  } = useForm<SignUpFormData>({
    resolver: zodResolver(signUpSchema),
    defaultValues: { agreeToTerms: false },
  });

  const password = watch('password', '');

  const getPasswordStrength = () => {
    let strength = 0;
    if (password.length >= 8) strength++;
    if (/[A-Z]/.test(password)) strength++;
    if (/[0-9]/.test(password)) strength++;
    if (/[^A-Za-z0-9]/.test(password)) strength++;
    return strength;
  };

  const strength = getPasswordStrength();
  const strengthLabels = ['', 'Weak', 'Fair', 'Good', 'Strong'];
  const strengthColors = ['', 'bg-red-500', 'bg-orange-500', 'bg-yellow-500', 'bg-green-500'];

  const onSubmit = async (data: SignUpFormData) => {
    if (isSubmitting) return;
    setIsSubmitting(true);
    // Set guard BEFORE registerUser — refreshUser inside register() triggers the
    // useEffect redirect, and this flag needs to be true before that render
    setJustRegistered(true);
    try {
      await registerUser(data.email, data.password, data.name);
      toast.success("Account created! Let's set up your business.");
      router.replace('/sign-up/onboarding');
    } catch (err: unknown) {
      setJustRegistered(false);
      toast.error(err instanceof Error ? err.message : 'Failed to create account');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div>
      <h2 className="text-2xl font-bold text-neutral-900 dark:text-white mb-2">
        Create your account
      </h2>
      <p className="text-sm text-neutral-500 dark:text-neutral-400 mb-8">
        Start your 14-day free trial. No credit card required.
      </p>

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
        <Input
          label="Full Name"
          placeholder="John Smith"
          icon={<User className="h-4 w-4" />}
          error={errors.name?.message}
          {...register('name')}
        />

        <Input
          label="Email"
          type="email"
          placeholder="you@example.com"
          icon={<Mail className="h-4 w-4" />}
          error={errors.email?.message}
          {...register('email')}
        />

        <div>
          <Input
            label="Password"
            type={showPassword ? 'text' : 'password'}
            placeholder="Create a strong password"
            icon={<Lock className="h-4 w-4" />}
            suffix={
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="text-neutral-400 hover:text-neutral-600 dark:hover:text-neutral-300"
              >
                {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            }
            error={errors.password?.message}
            {...register('password')}
          />
          {password && (
            <div className="mt-2">
              <div className="flex gap-1">
                {[1, 2, 3, 4].map(i => (
                  <div
                    key={i}
                    className={`h-1 flex-1 rounded-full transition-colors ${
                      i <= strength ? strengthColors[strength] : 'bg-neutral-200 dark:bg-neutral-800'
                    }`}
                  />
                ))}
              </div>
              <p className="text-xs text-neutral-500 mt-1">{strengthLabels[strength]}</p>
            </div>
          )}
        </div>

        <Input
          label="Confirm Password"
          type={showPassword ? 'text' : 'password'}
          placeholder="Confirm your password"
          icon={<Lock className="h-4 w-4" />}
          error={errors.confirmPassword?.message}
          {...register('confirmPassword')}
        />

        <label className="flex items-start gap-2 text-sm text-neutral-600 dark:text-neutral-400">
          <input
            type="checkbox"
            className="mt-0.5 rounded border-neutral-300 dark:border-neutral-700 text-brand-500 focus:ring-brand-500/20"
            {...register('agreeToTerms')}
          />
          <span>
            I agree to the{' '}
            <a href="#" className="text-brand-500 hover:underline">Terms of Service</a>
            {' '}and{' '}
            <a href="#" className="text-brand-500 hover:underline">Privacy Policy</a>
          </span>
        </label>
        {errors.agreeToTerms && (
          <p className="text-sm text-error-500">{errors.agreeToTerms.message}</p>
        )}

        <Button type="submit" className="w-full" size="lg" isLoading={isSubmitting}>
          Create Account
        </Button>
      </form>

      <p className="mt-8 text-center text-sm text-neutral-500 dark:text-neutral-400">
        Already have an account?{' '}
        <Link href="/sign-in" className="font-medium text-brand-500 hover:text-brand-600">
          Sign in
        </Link>
      </p>
    </div>
  );
}
