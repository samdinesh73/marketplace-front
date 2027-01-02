'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Eye,
  EyeOff,
  Loader2,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { apiRequest } from '@/lib/api';
import { useStore } from '@/context/StoreContext';

const steps = [
  { id: 'account', title: 'Account', description: 'Login email & password' },
  { id: 'store', title: 'Store details', description: 'Name & description' },
  { id: 'location', title: 'Location', description: 'Where you ship from' },
  { id: 'review', title: 'Review', description: 'Confirm & submit' },
];

interface SellerFormData {
  name: string;
  email: string;
  password: string;
  phone: string;
  storeName: string;
  description: string;
  address: string;
  city: string;
  state: string;
  postalCode: string;
  country: string;
}

const contentVariants = {
  hidden: { opacity: 0, x: 18 },
  visible: { opacity: 1, x: 0, transition: { duration: 0.22 } },
  exit: { opacity: 0, x: -18, transition: { duration: 0.14 } },
};

function toPreviewSlug(value: string) {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

const fieldClass =
  'w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#0f1c2e] focus:outline-none focus:ring-2 focus:ring-[#0f1c2e]/10 transition';

export function SellerMultistepForm() {
  const { registerSeller, settings, notify } = useStore();
  const [currentStep, setCurrentStep] = useState(0);
  const [showPassword, setShowPassword] = useState(false);
  const [checkingEmail, setCheckingEmail] = useState(false);
  const [emailError, setEmailError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submittedStore, setSubmittedStore] = useState<{
    storeName: string;
    email: string;
    name: string;
  } | null>(null);

  const [formData, setFormData] = useState<SellerFormData>({
    name: '',
    email: '',
    password: '',
    phone: '',
    storeName: '',
    description: '',
    address: '',
    city: '',
    state: '',
    postalCode: '',
    country: 'India',
  });

  const updateField = (field: keyof SellerFormData, value: string) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
    if (field === 'email' && emailError) {
      setEmailError('');
    }
  };

  const checkEmailAvailability = async (emailRaw: string): Promise<boolean> => {
    const clean = emailRaw.trim().toLowerCase();
    if (!/\S+@\S+\.\S+/.test(clean)) return true;
    setCheckingEmail(true);
    try {
      const res = await apiRequest<{ exists: boolean }>('/auth/check-email', {
        method: 'POST',
        body: JSON.stringify({ email: clean }),
      });
      if (res.exists) {
        setEmailError('An account with this email already exists.');
        return false;
      }
      setEmailError('');
      return true;
    } catch {
      // Allow submit step to validate authoritatively if check fails
      return true;
    } finally {
      setCheckingEmail(false);
    }
  };

  const isEmailValid = /\S+@\S+\.\S+/.test(formData.email.trim());
  const isPasswordValid = formData.password.length >= 6;

  const isStepValid = () => {
    switch (currentStep) {
      case 0:
        return (
          formData.name.trim().length >= 2 &&
          isEmailValid &&
          !emailError &&
          isPasswordValid
        );
      case 1:
        return formData.storeName.trim().length >= 2;
      case 2:
        return formData.city.trim().length >= 2 && formData.country.trim().length >= 2;
      default:
        return true;
    }
  };

  const nextStep = async () => {
    if (currentStep >= steps.length - 1 || !isStepValid()) return;
    if (currentStep === 0) {
      const available = await checkEmailAvailability(formData.email);
      if (!available) return;
    }
    setCurrentStep((prev) => prev + 1);
  };

  const prevStep = () => {
    if (currentStep > 0) {
      setCurrentStep((prev) => prev - 1);
    }
  };

  const handleSubmit = async () => {
    setIsSubmitting(true);
    try {
      await registerSeller({
        name: formData.name.trim(),
        email: formData.email.trim().toLowerCase(),
        password: formData.password,
        phone: formData.phone.trim() || undefined,
        storeName: formData.storeName.trim(),
        description: formData.description.trim() || undefined,
        address: formData.address.trim() || undefined,
        city: formData.city.trim() || undefined,
        state: formData.state.trim() || undefined,
        postalCode: formData.postalCode.trim() || undefined,
        country: formData.country.trim() || undefined,
      });
      setSubmittedStore({
        storeName: formData.storeName.trim(),
        email: formData.email.trim().toLowerCase(),
        name: formData.name.trim(),
      });
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Seller application failed', 'error');
    } finally {
      setIsSubmitting(false);
    }
  };

  if (submittedStore) {
    return (
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3 }}
        className="mx-auto max-w-lg py-6"
      >
        <div className="rounded-xl border border-slate-200 bg-white p-8 sm:p-10 space-y-6">
          <div className="space-y-3">
            <CheckCircle2 className="h-9 w-9 text-emerald-600 stroke-[1.6]" />
            <h1 className="text-2xl font-semibold tracking-tight text-slate-900">
              Application submitted
            </h1>
            <p className="text-sm text-slate-600 leading-relaxed">
              Thanks, <strong className="text-slate-900">{submittedStore.name}</strong>. Our admin
              team will review <strong className="text-slate-900">{submittedStore.storeName}</strong>{' '}
              and send an update soon.
            </p>
          </div>

          <dl className="divide-y divide-slate-100 rounded-lg border border-slate-200 bg-slate-50/70 px-4 text-sm">
            <div className="flex items-center justify-between gap-4 py-3">
              <dt className="text-slate-500">Store</dt>
              <dd className="font-medium text-slate-900">{submittedStore.storeName}</dd>
            </div>
            <div className="flex items-center justify-between gap-4 py-3">
              <dt className="text-slate-500">Email</dt>
              <dd className="font-medium text-slate-900 truncate">{submittedStore.email}</dd>
            </div>
            <div className="flex items-center justify-between gap-4 py-3">
              <dt className="text-slate-500">Status</dt>
              <dd className="inline-flex items-center gap-1.5 font-medium text-amber-700">
                <span className="h-1.5 w-1.5 rounded-full bg-amber-400" />
                Pending review
              </dd>
            </div>
          </dl>

          <p className="text-xs text-slate-500 leading-relaxed">
            Once approved, sign in to add your products, bank/KYC payout details, and start
            accepting orders.
          </p>

          <div className="flex flex-col sm:flex-row gap-2.5">
            <Link
              href="/"
              className="flex-1 inline-flex items-center justify-center rounded-lg bg-[#0f1c2e] px-5 py-2.5 text-sm font-medium text-white hover:bg-slate-800 transition"
            >
              Back to marketplace
            </Link>
            <Link
              href="/seller"
              className="flex-1 inline-flex items-center justify-center rounded-lg border border-slate-300 bg-white px-5 py-2.5 text-sm font-medium text-slate-800 hover:bg-slate-50 transition"
            >
              Check status
            </Link>
          </div>
        </div>
      </motion.div>
    );
  }

  const slugPreview = toPreviewSlug(formData.storeName) || 'your-store';

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-start">
      {/* Left Rail: Intro & Vertical Stepper */}
      <aside className="lg:col-span-4 space-y-8 lg:sticky lg:top-8">
        <div className="space-y-2">
          <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-slate-900">
            Open your seller store
          </h1>
          <p className="text-sm text-slate-500 leading-relaxed">
            Apply in four quick steps. Once approved, you get your own storefront and dashboard.
          </p>
        </div>

        {/* Desktop Vertical Stepper */}
        <nav aria-label="Registration steps" className="hidden lg:block">
          <ol className="relative space-y-5">
            {steps.map((step, index) => {
              const completed = index < currentStep;
              const active = index === currentStep;
              const clickable = index <= currentStep;
              return (
                <li key={step.id} className="relative">
                  {index < steps.length - 1 && (
                    <span
                      aria-hidden="true"
                      className={cn(
                        'absolute left-[13px] top-7 h-[calc(100%+4px)] w-px transition-colors',
                        completed ? 'bg-[#0f1c2e]' : 'bg-slate-200'
                      )}
                    />
                  )}
                  <button
                    type="button"
                    disabled={!clickable}
                    onClick={() => clickable && setCurrentStep(index)}
                    className={cn(
                      'flex w-full items-start gap-3.5 text-left transition',
                      clickable ? 'cursor-pointer' : 'cursor-default'
                    )}
                  >
                    <span
                      className={cn(
                        'relative z-10 flex h-7 w-7 shrink-0 items-center justify-center rounded-full border text-xs font-semibold transition-colors',
                        completed
                          ? 'border-[#0f1c2e] bg-[#0f1c2e] text-white'
                          : active
                            ? 'border-[#0f1c2e] bg-white text-[#0f1c2e] ring-4 ring-[#0f1c2e]/10'
                            : 'border-slate-300 bg-white text-slate-400'
                      )}
                    >
                      {completed ? <Check className="h-3.5 w-3.5 stroke-[2.5]" /> : index + 1}
                    </span>
                    <div className="pt-0.5">
                      <p
                        className={cn(
                          'text-sm leading-tight',
                          active
                            ? 'font-semibold text-slate-900'
                            : completed
                              ? 'font-medium text-slate-800'
                              : 'text-slate-400'
                        )}
                      >
                        {step.title}
                      </p>
                      <p className="text-xs text-slate-500 mt-0.5">{step.description}</p>
                    </div>
                  </button>
                </li>
              );
            })}
          </ol>
        </nav>

        {/* Mobile Compact Stepper */}
        <div className="lg:hidden space-y-2">
          <div className="flex items-center justify-between text-xs">
            <span className="font-semibold text-slate-900">
              {currentStep + 1}. {steps[currentStep].title}
            </span>
            <span className="text-slate-500">
              {currentStep + 1} of {steps.length}
            </span>
          </div>
          <div className="h-1.5 w-full rounded-full bg-slate-200 overflow-hidden">
            <motion.div
              className="h-full bg-[#0f1c2e]"
              initial={false}
              animate={{ width: `${((currentStep + 1) / steps.length) * 100}%` }}
              transition={{ duration: 0.25 }}
            />
          </div>
        </div>

        <dl className="hidden lg:block border-t border-slate-200 pt-5 space-y-2.5 text-xs">
          <div className="flex justify-between">
            <dt className="text-slate-500">Commission fee</dt>
            <dd className="font-medium text-slate-900">
              {settings.defaultCommissionPercent ?? 10}% per sale
            </dd>
          </div>
          <div className="flex justify-between">
            <dt className="text-slate-500">Payout cycle</dt>
            <dd className="font-medium text-slate-900">Every 3 days</dd>
          </div>
          <div className="flex justify-between">
            <dt className="text-slate-500">Approval</dt>
            <dd className="font-medium text-slate-900">Manual admin review</dd>
          </div>
        </dl>
      </aside>

      {/* Right Column: Main Form Sheet */}
      <div className="lg:col-span-8">
        <div className="rounded-xl border border-slate-200 bg-white overflow-hidden">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (currentStep === steps.length - 1) {
                void handleSubmit();
              } else {
                void nextStep();
              }
            }}
          >
            <AnimatePresence mode="wait">
              <motion.div
                key={currentStep}
                initial="hidden"
                animate="visible"
                exit="exit"
                variants={contentVariants}
                className="p-6 sm:p-8 space-y-6"
              >
                {/* Step 1: Account */}
                {currentStep === 0 && (
                  <>
                    <div className="space-y-1 border-b border-slate-100 pb-4">
                      <h2 className="text-lg font-semibold text-slate-900">Your account</h2>
                      <p className="text-sm text-slate-500">
                        You&apos;ll use these credentials to sign in to your seller dashboard.
                      </p>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div className="space-y-1.5">
                        <label
                          htmlFor="seller-name"
                          className="block text-xs font-medium text-slate-700"
                        >
                          Full name <span className="text-rose-500">*</span>
                        </label>
                        <input
                          id="seller-name"
                          required
                          autoComplete="name"
                          placeholder="Your full name"
                          value={formData.name}
                          onChange={(e) => updateField('name', e.target.value)}
                          className={fieldClass}
                        />
                      </div>

                      <div className="space-y-1.5">
                        <label
                          htmlFor="seller-phone"
                          className="block text-xs font-medium text-slate-700"
                        >
                          Support phone <span className="text-slate-400">(optional)</span>
                        </label>
                        <input
                          id="seller-phone"
                          type="tel"
                          autoComplete="tel"
                          placeholder="+91 98765 43210"
                          value={formData.phone}
                          onChange={(e) => updateField('phone', e.target.value)}
                          className={fieldClass}
                        />
                      </div>

                      <div className="sm:col-span-2 space-y-1.5">
                        <label
                          htmlFor="seller-email"
                          className="block text-xs font-medium text-slate-700"
                        >
                          Login email <span className="text-rose-500">*</span>
                        </label>
                        <input
                          id="seller-email"
                          type="email"
                          required
                          autoComplete="email"
                          placeholder="you@yourbrand.com"
                          value={formData.email}
                          onChange={(e) => updateField('email', e.target.value)}
                          onBlur={() => void checkEmailAvailability(formData.email)}
                          className={cn(
                            fieldClass,
                            emailError && 'border-rose-400 focus:border-rose-500 focus:ring-rose-500/15'
                          )}
                        />
                        {checkingEmail && (
                          <p className="text-xs text-slate-400">Checking email availability...</p>
                        )}
                        {!checkingEmail && emailError && (
                          <p className="text-xs text-rose-600">
                            {emailError}{' '}
                            <Link
                              href="/login?redirect=/seller"
                              className="font-semibold underline hover:text-rose-700"
                            >
                              Sign in instead
                            </Link>
                          </p>
                        )}
                      </div>

                      <div className="sm:col-span-2 space-y-1.5">
                        <label
                          htmlFor="seller-password"
                          className="block text-xs font-medium text-slate-700"
                        >
                          Password <span className="text-rose-500">*</span>
                        </label>
                        <div className="relative">
                          <input
                            id="seller-password"
                            type={showPassword ? 'text' : 'password'}
                            required
                            minLength={6}
                            autoComplete="new-password"
                            placeholder="At least 6 characters"
                            value={formData.password}
                            onChange={(e) => updateField('password', e.target.value)}
                            className={`${fieldClass} pr-10`}
                          />
                          <button
                            type="button"
                            onClick={() => setShowPassword((v) => !v)}
                            aria-label={showPassword ? 'Hide password' : 'Show password'}
                            className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-slate-700 transition"
                          >
                            {showPassword ? (
                              <EyeOff className="h-4 w-4" />
                            ) : (
                              <Eye className="h-4 w-4" />
                            )}
                          </button>
                        </div>
                        <p
                          className={cn(
                            'text-xs',
                            formData.password.length === 0
                              ? 'text-slate-400'
                              : isPasswordValid
                                ? 'text-emerald-600'
                                : 'text-amber-600'
                          )}
                        >
                          {isPasswordValid
                            ? 'Password length looks good.'
                            : 'Minimum 6 characters required.'}
                        </p>
                      </div>
                    </div>
                  </>
                )}

                {/* Step 2: Store Details */}
                {currentStep === 1 && (
                  <>
                    <div className="space-y-1 border-b border-slate-100 pb-4">
                      <h2 className="text-lg font-semibold text-slate-900">Store details</h2>
                      <p className="text-sm text-slate-500">
                        This name and description appear on your public storefront.
                      </p>
                    </div>

                    <div className="space-y-4">
                      <div className="space-y-1.5">
                        <label
                          htmlFor="store-name"
                          className="block text-xs font-medium text-slate-700"
                        >
                          Store name <span className="text-rose-500">*</span>
                        </label>
                        <input
                          id="store-name"
                          required
                          placeholder="e.g. Studio North"
                          value={formData.storeName}
                          onChange={(e) => updateField('storeName', e.target.value)}
                          className={fieldClass}
                        />
                        <p className="text-xs text-slate-500">
                          Storefront URL:{' '}
                          <span className="font-mono text-slate-800">/stores/{slugPreview}</span>
                        </p>
                      </div>

                      <div className="space-y-1.5">
                        <label
                          htmlFor="store-desc"
                          className="block text-xs font-medium text-slate-700"
                        >
                          Description <span className="text-slate-400">(optional)</span>
                        </label>
                        <textarea
                          id="store-desc"
                          rows={4}
                          placeholder="What kinds of products do you sell?"
                          value={formData.description}
                          onChange={(e) => updateField('description', e.target.value)}
                          className={fieldClass}
                        />
                      </div>

                      <p className="rounded-lg border border-slate-200 bg-slate-50 px-4 py-3 text-xs text-slate-600">
                        You can upload your logo, banner, and bank/KYC payout details anytime from
                        Store Profile after approval.
                      </p>
                    </div>
                  </>
                )}

                {/* Step 3: Location */}
                {currentStep === 2 && (
                  <>
                    <div className="space-y-1 border-b border-slate-100 pb-4">
                      <h2 className="text-lg font-semibold text-slate-900">Business location</h2>
                      <p className="text-sm text-slate-500">
                        Used for dispatch origin and verification.
                      </p>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div className="sm:col-span-2 space-y-1.5">
                        <label
                          htmlFor="store-address"
                          className="block text-xs font-medium text-slate-700"
                        >
                          Street address <span className="text-slate-400">(optional)</span>
                        </label>
                        <input
                          id="store-address"
                          placeholder="Building, street, or area"
                          value={formData.address}
                          onChange={(e) => updateField('address', e.target.value)}
                          className={fieldClass}
                        />
                      </div>

                      <div className="space-y-1.5">
                        <label
                          htmlFor="store-city"
                          className="block text-xs font-medium text-slate-700"
                        >
                          City <span className="text-rose-500">*</span>
                        </label>
                        <input
                          id="store-city"
                          required
                          placeholder="Bengaluru"
                          value={formData.city}
                          onChange={(e) => updateField('city', e.target.value)}
                          className={fieldClass}
                        />
                      </div>

                      <div className="space-y-1.5">
                        <label
                          htmlFor="store-state"
                          className="block text-xs font-medium text-slate-700"
                        >
                          State <span className="text-slate-400">(optional)</span>
                        </label>
                        <input
                          id="store-state"
                          placeholder="Karnataka"
                          value={formData.state}
                          onChange={(e) => updateField('state', e.target.value)}
                          className={fieldClass}
                        />
                      </div>

                      <div className="space-y-1.5">
                        <label
                          htmlFor="store-postal"
                          className="block text-xs font-medium text-slate-700"
                        >
                          Postal code <span className="text-slate-400">(optional)</span>
                        </label>
                        <input
                          id="store-postal"
                          placeholder="560001"
                          value={formData.postalCode}
                          onChange={(e) => updateField('postalCode', e.target.value)}
                          className={fieldClass}
                        />
                      </div>

                      <div className="space-y-1.5">
                        <label
                          htmlFor="store-country"
                          className="block text-xs font-medium text-slate-700"
                        >
                          Country <span className="text-rose-500">*</span>
                        </label>
                        <input
                          id="store-country"
                          required
                          placeholder="India"
                          value={formData.country}
                          onChange={(e) => updateField('country', e.target.value)}
                          className={fieldClass}
                        />
                      </div>
                    </div>
                  </>
                )}

                {/* Step 4: Review */}
                {currentStep === 3 && (
                  <>
                    <div className="space-y-1 border-b border-slate-100 pb-4">
                      <h2 className="text-lg font-semibold text-slate-900">
                        Review your application
                      </h2>
                      <p className="text-sm text-slate-500">
                        Double-check everything before submitting for admin approval.
                      </p>
                    </div>

                    <div className="divide-y divide-slate-100 rounded-lg border border-slate-200 bg-slate-50/50 text-sm">
                      <div className="flex items-start justify-between gap-4 p-4">
                        <div className="space-y-0.5 min-w-0">
                          <p className="text-xs font-medium text-slate-500">Account</p>
                          <p className="font-medium text-slate-900">{formData.name}</p>
                          <p className="text-xs text-slate-600 truncate">{formData.email}</p>
                          {formData.phone && (
                            <p className="text-xs text-slate-600">{formData.phone}</p>
                          )}
                        </div>
                        <button
                          type="button"
                          onClick={() => setCurrentStep(0)}
                          className="text-xs font-medium text-orange-600 hover:underline shrink-0"
                        >
                          Edit
                        </button>
                      </div>

                      <div className="flex items-start justify-between gap-4 p-4">
                        <div className="space-y-0.5 min-w-0">
                          <p className="text-xs font-medium text-slate-500">Store details</p>
                          <p className="font-medium text-slate-900">{formData.storeName}</p>
                          <p className="font-mono text-xs text-slate-500">/stores/{slugPreview}</p>
                          {formData.description && (
                            <p className="text-xs text-slate-600 pt-1 leading-relaxed">
                              {formData.description}
                            </p>
                          )}
                        </div>
                        <button
                          type="button"
                          onClick={() => setCurrentStep(1)}
                          className="text-xs font-medium text-orange-600 hover:underline shrink-0"
                        >
                          Edit
                        </button>
                      </div>

                      <div className="flex items-start justify-between gap-4 p-4">
                        <div className="space-y-0.5 min-w-0">
                          <p className="text-xs font-medium text-slate-500">Location</p>
                          <p className="text-xs text-slate-700 leading-relaxed">
                            {[
                              formData.address,
                              formData.city,
                              formData.state,
                              formData.postalCode,
                              formData.country,
                            ]
                              .filter(Boolean)
                              .join(', ')}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => setCurrentStep(2)}
                          className="text-xs font-medium text-orange-600 hover:underline shrink-0"
                        >
                          Edit
                        </button>
                      </div>
                    </div>

                    <div className="flex items-start gap-2.5 rounded-lg border border-slate-200 bg-slate-50 px-4 py-3 text-xs text-slate-600">
                      <Clock className="h-4 w-4 text-slate-500 shrink-0 mt-0.5" />
                      <p>
                        New stores start as <strong className="text-slate-900">Pending review</strong>{' '}
                        until approved by a marketplace administrator.
                      </p>
                    </div>
                  </>
                )}
              </motion.div>
            </AnimatePresence>

            {/* Footer Controls */}
            <div className="flex items-center justify-between border-t border-slate-200 bg-[#fafafb] px-6 sm:px-8 py-4">
              <button
                type="button"
                onClick={prevStep}
                disabled={currentStep === 0}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed transition"
              >
                <ChevronLeft className="h-4 w-4" />
                Back
              </button>

              <button
                type="submit"
                disabled={!isStepValid() || isSubmitting || checkingEmail}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#0f1c2e] px-5 py-2 text-sm font-medium text-white hover:bg-slate-800 disabled:opacity-40 disabled:cursor-not-allowed transition"
              >
                {isSubmitting ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Submitting...
                  </>
                ) : checkingEmail ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Checking...
                  </>
                ) : currentStep === steps.length - 1 ? (
                  <>
                    Submit application
                    <Check className="h-4 w-4" />
                  </>
                ) : (
                  <>
                    Continue
                    <ChevronRight className="h-4 w-4" />
                  </>
                )}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
