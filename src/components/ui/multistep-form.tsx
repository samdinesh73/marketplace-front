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
  Loader2,
  MapPin,
  Store,
  User as UserIcon,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { useStore } from '@/context/StoreContext';

const steps = [
  { id: 'account', title: 'Account' },
  { id: 'store', title: 'Store Details' },
  { id: 'location', title: 'Location' },
  { id: 'review', title: 'Review' },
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

const fadeInUp = {
  hidden: { opacity: 0, y: 16 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.28 } },
};

const contentVariants = {
  hidden: { opacity: 0, x: 40 },
  visible: { opacity: 1, x: 0, transition: { duration: 0.28 } },
  exit: { opacity: 0, x: -40, transition: { duration: 0.18 } },
};

function toPreviewSlug(value: string) {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

export function SellerMultistepForm() {
  const { registerSeller, settings, notify } = useStore();
  const [currentStep, setCurrentStep] = useState(0);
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
  };

  const isStepValid = () => {
    switch (currentStep) {
      case 0:
        return (
          formData.name.trim().length >= 2 &&
          /\S+@\S+\.\S+/.test(formData.email.trim()) &&
          formData.password.length >= 6
        );
      case 1:
        return formData.storeName.trim().length >= 2;
      case 2:
        return formData.city.trim().length >= 2 && formData.country.trim().length >= 2;
      default:
        return true;
    }
  };

  const nextStep = () => {
    if (currentStep < steps.length - 1 && isStepValid()) {
      setCurrentStep((prev) => prev + 1);
    }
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

  // Submitted Confirmation Screen
  if (submittedStore) {
    return (
      <motion.div
        initial={{ opacity: 0, y: 20, scale: 0.98 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.4 }}
        className="w-full max-w-lg mx-auto py-8"
      >
        <div className="rounded-3xl border border-slate-200 bg-white p-8 sm:p-10 shadow-md text-center space-y-6">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-emerald-50 text-emerald-600 ring-8 ring-emerald-50/60">
            <CheckCircle2 className="h-8 w-8" />
          </div>

          <div className="space-y-2">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-50 border border-amber-200 px-3 py-1 text-[11px] font-semibold uppercase tracking-wider text-amber-700">
              <Clock className="h-3.5 w-3.5" />
              Pending Admin Review
            </span>
            <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 pt-1">
              Your Application Was Submitted
            </h1>
            <p className="text-sm text-slate-600 leading-relaxed max-w-sm mx-auto">
              Thank you, <strong className="text-slate-900">{submittedStore.name}</strong>. Our
              admin team will review your seller store application and update you soon.
            </p>
          </div>

          <div className="rounded-2xl border border-slate-100 bg-slate-50 p-4 text-left text-xs space-y-2">
            <div className="flex items-center justify-between gap-2">
              <span className="text-slate-500">Store Name</span>
              <span className="font-semibold text-slate-900">{submittedStore.storeName}</span>
            </div>
            <div className="flex items-center justify-between gap-2">
              <span className="text-slate-500">Login Email</span>
              <span className="font-medium text-slate-800 truncate">{submittedStore.email}</span>
            </div>
            <div className="flex items-center justify-between gap-2">
              <span className="text-slate-500">Status</span>
              <span className="font-semibold text-amber-700">Awaiting Approval</span>
            </div>
          </div>

          <p className="text-xs text-slate-500">
            Once an administrator approves <strong>{submittedStore.storeName}</strong>, you can
            sign in with your credentials to launch products and manage orders.
          </p>

          <div className="flex flex-col sm:flex-row gap-2.5 pt-1">
            <Link
              href="/"
              className="flex-1 inline-flex items-center justify-center rounded-2xl bg-[#16191c] px-5 py-3 text-xs font-semibold text-white hover:bg-orange-500 transition"
            >
              Back to Marketplace
            </Link>
            <Link
              href="/seller"
              className="flex-1 inline-flex items-center justify-center rounded-2xl border border-slate-200 bg-white px-5 py-3 text-xs font-semibold text-slate-800 hover:bg-slate-50 transition"
            >
              Check Status
            </Link>
          </div>
        </div>
      </motion.div>
    );
  }

  const slugPreview = toPreviewSlug(formData.storeName) || 'your-store';

  return (
    <div className="w-full max-w-lg mx-auto py-4 sm:py-8">
      {/* Progress Indicator */}
      <motion.div
        className="mb-8"
        initial={{ opacity: 0, y: -16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.45 }}
      >
        <div className="flex justify-between mb-2">
          {steps.map((step, index) => (
            <motion.div
              key={step.id}
              className="flex flex-col items-center"
              whileHover={{ scale: index <= currentStep ? 1.08 : 1 }}
            >
              <motion.button
                type="button"
                className={cn(
                  'w-4 h-4 rounded-full transition-colors duration-300',
                  index < currentStep
                    ? 'bg-orange-500 cursor-pointer'
                    : index === currentStep
                    ? 'bg-orange-500 ring-4 ring-orange-500/20 cursor-pointer'
                    : 'bg-slate-200 cursor-default'
                )}
                onClick={() => {
                  if (index <= currentStep) {
                    setCurrentStep(index);
                  }
                }}
                whileTap={{ scale: 0.92 }}
                aria-label={step.title}
              />
              <span
                className={cn(
                  'text-xs mt-1.5 hidden sm:block',
                  index === currentStep
                    ? 'text-orange-600 font-semibold'
                    : 'text-slate-500'
                )}
              >
                {step.title}
              </span>
            </motion.div>
          ))}
        </div>
        <div className="w-full bg-slate-200 h-1.5 rounded-full overflow-hidden mt-2">
          <motion.div
            className="h-full bg-orange-500"
            initial={{ width: 0 }}
            animate={{ width: `${(currentStep / (steps.length - 1)) * 100}%` }}
            transition={{ duration: 0.3 }}
          />
        </div>
      </motion.div>

      {/* Form Card */}
      <motion.div
        initial={{ opacity: 0, y: 18 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.45, delay: 0.1 }}
      >
        <div className="rounded-3xl border border-slate-200 bg-white shadow-md overflow-hidden">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (currentStep === steps.length - 1) {
                void handleSubmit();
              } else {
                nextStep();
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
                className="p-6 sm:p-8 space-y-5"
              >
                {/* Step 1: Account Info */}
                {currentStep === 0 && (
                  <>
                    <div className="space-y-1">
                      <div className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-orange-50 text-orange-600 mb-2">
                        <UserIcon className="h-5 w-5" />
                      </div>
                      <h2 className="text-xl font-bold text-slate-900">Your Seller Account</h2>
                      <p className="text-xs text-slate-500">
                        Create your personal login credentials for your seller dashboard.
                      </p>
                    </div>

                    <div className="space-y-4">
                      <motion.div variants={fadeInUp} className="space-y-1.5">
                        <label htmlFor="seller-name" className="block text-xs font-semibold text-slate-700">
                          Full Name *
                        </label>
                        <input
                          id="seller-name"
                          required
                          placeholder="Rohan Mehta"
                          value={formData.name}
                          onChange={(e) => updateField('name', e.target.value)}
                          className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-orange-500 focus:outline-none focus:ring-2 focus:ring-orange-500/15 transition"
                        />
                      </motion.div>

                      <motion.div variants={fadeInUp} className="space-y-1.5">
                        <label htmlFor="seller-email" className="block text-xs font-semibold text-slate-700">
                          Login Email *
                        </label>
                        <input
                          id="seller-email"
                          type="email"
                          required
                          placeholder="you@yourbrand.com"
                          value={formData.email}
                          onChange={(e) => updateField('email', e.target.value)}
                          className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-orange-500 focus:outline-none focus:ring-2 focus:ring-orange-500/15 transition"
                        />
                      </motion.div>

                      <motion.div variants={fadeInUp} className="space-y-1.5">
                        <label htmlFor="seller-password" className="block text-xs font-semibold text-slate-700">
                          Password * (min 6 characters)
                        </label>
                        <input
                          id="seller-password"
                          type="password"
                          required
                          minLength={6}
                          placeholder="Create a strong password"
                          value={formData.password}
                          onChange={(e) => updateField('password', e.target.value)}
                          className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-orange-500 focus:outline-none focus:ring-2 focus:ring-orange-500/15 transition"
                        />
                      </motion.div>

                      <motion.div variants={fadeInUp} className="space-y-1.5">
                        <label htmlFor="seller-phone" className="block text-xs font-semibold text-slate-700">
                          Support Phone (Optional)
                        </label>
                        <input
                          id="seller-phone"
                          placeholder="+91 98765 43210"
                          value={formData.phone}
                          onChange={(e) => updateField('phone', e.target.value)}
                          className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-orange-500 focus:outline-none focus:ring-2 focus:ring-orange-500/15 transition"
                        />
                      </motion.div>
                    </div>
                  </>
                )}

                {/* Step 2: Store Details */}
                {currentStep === 1 && (
                  <>
                    <div className="space-y-1">
                      <div className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-orange-50 text-orange-600 mb-2">
                        <Store className="h-5 w-5" />
                      </div>
                      <h2 className="text-xl font-bold text-slate-900">Your Store Details</h2>
                      <p className="text-xs text-slate-500">
                        Choose a memorable name and describe what you sell.
                      </p>
                    </div>

                    <div className="space-y-4">
                      <motion.div variants={fadeInUp} className="space-y-1.5">
                        <label htmlFor="store-name" className="block text-xs font-semibold text-slate-700">
                          Store Name *
                        </label>
                        <input
                          id="store-name"
                          required
                          placeholder="Klangwerk Audio"
                          value={formData.storeName}
                          onChange={(e) => updateField('storeName', e.target.value)}
                          className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-orange-500 focus:outline-none focus:ring-2 focus:ring-orange-500/15 transition"
                        />
                        <p className="text-[11px] text-slate-500">
                          Store URL: <span className="font-mono text-slate-800">/stores/{slugPreview}</span>
                        </p>
                      </motion.div>

                      <motion.div variants={fadeInUp} className="space-y-1.5">
                        <label htmlFor="store-desc" className="block text-xs font-semibold text-slate-700">
                          Store Description
                        </label>
                        <textarea
                          id="store-desc"
                          rows={4}
                          placeholder="Tell shoppers what makes your store and products special..."
                          value={formData.description}
                          onChange={(e) => updateField('description', e.target.value)}
                          className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-orange-500 focus:outline-none focus:ring-2 focus:ring-orange-500/15 transition"
                        />
                      </motion.div>

                      <div className="rounded-xl bg-orange-50/70 border border-orange-100 p-3.5 text-xs text-slate-700">
                        Standard marketplace fee:{' '}
                        <strong className="text-orange-700">
                          {settings.defaultCommissionPercent ?? 10}% per completed sale
                        </strong>
                        . You can upload your logo and banner after approval.
                      </div>
                    </div>
                  </>
                )}

                {/* Step 3: Business Location */}
                {currentStep === 2 && (
                  <>
                    <div className="space-y-1">
                      <div className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-orange-50 text-orange-600 mb-2">
                        <MapPin className="h-5 w-5" />
                      </div>
                      <h2 className="text-xl font-bold text-slate-900">Business Location</h2>
                      <p className="text-xs text-slate-500">
                        Let buyers and our admin team know where you ship from.
                      </p>
                    </div>

                    <div className="space-y-4">
                      <motion.div variants={fadeInUp} className="space-y-1.5">
                        <label htmlFor="store-address" className="block text-xs font-semibold text-slate-700">
                          Street Address (Optional)
                        </label>
                        <input
                          id="store-address"
                          placeholder="Shop 12, MG Road"
                          value={formData.address}
                          onChange={(e) => updateField('address', e.target.value)}
                          className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-orange-500 focus:outline-none focus:ring-2 focus:ring-orange-500/15 transition"
                        />
                      </motion.div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                        <motion.div variants={fadeInUp} className="space-y-1.5">
                          <label htmlFor="store-city" className="block text-xs font-semibold text-slate-700">
                            City *
                          </label>
                          <input
                            id="store-city"
                            required
                            placeholder="Bengaluru"
                            value={formData.city}
                            onChange={(e) => updateField('city', e.target.value)}
                            className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-orange-500 focus:outline-none focus:ring-2 focus:ring-orange-500/15 transition"
                          />
                        </motion.div>

                        <motion.div variants={fadeInUp} className="space-y-1.5">
                          <label htmlFor="store-state" className="block text-xs font-semibold text-slate-700">
                            State
                          </label>
                          <input
                            id="store-state"
                            placeholder="Karnataka"
                            value={formData.state}
                            onChange={(e) => updateField('state', e.target.value)}
                            className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-orange-500 focus:outline-none focus:ring-2 focus:ring-orange-500/15 transition"
                          />
                        </motion.div>

                        <motion.div variants={fadeInUp} className="space-y-1.5">
                          <label htmlFor="store-postal" className="block text-xs font-semibold text-slate-700">
                            Postal Code
                          </label>
                          <input
                            id="store-postal"
                            placeholder="560001"
                            value={formData.postalCode}
                            onChange={(e) => updateField('postalCode', e.target.value)}
                            className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-orange-500 focus:outline-none focus:ring-2 focus:ring-orange-500/15 transition"
                          />
                        </motion.div>

                        <motion.div variants={fadeInUp} className="space-y-1.5">
                          <label htmlFor="store-country" className="block text-xs font-semibold text-slate-700">
                            Country *
                          </label>
                          <input
                            id="store-country"
                            required
                            placeholder="India"
                            value={formData.country}
                            onChange={(e) => updateField('country', e.target.value)}
                            className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-orange-500 focus:outline-none focus:ring-2 focus:ring-orange-500/15 transition"
                          />
                        </motion.div>
                      </div>
                    </div>
                  </>
                )}

                {/* Step 4: Review & Submit */}
                {currentStep === 3 && (
                  <>
                    <div className="space-y-1">
                      <div className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600 mb-2">
                        <CheckCircle2 className="h-5 w-5" />
                      </div>
                      <h2 className="text-xl font-bold text-slate-900">Review &amp; Submit</h2>
                      <p className="text-xs text-slate-500">
                        Confirm your details before submitting your seller store for review.
                      </p>
                    </div>

                    <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4 space-y-3 text-xs">
                      <div className="grid grid-cols-3 gap-2">
                        <span className="text-slate-500">Owner</span>
                        <span className="col-span-2 font-semibold text-slate-900">{formData.name}</span>
                      </div>
                      <div className="grid grid-cols-3 gap-2">
                        <span className="text-slate-500">Email</span>
                        <span className="col-span-2 font-medium text-slate-800 truncate">{formData.email}</span>
                      </div>
                      {formData.phone && (
                        <div className="grid grid-cols-3 gap-2">
                          <span className="text-slate-500">Phone</span>
                          <span className="col-span-2 font-medium text-slate-800">{formData.phone}</span>
                        </div>
                      )}
                      <div className="border-t border-slate-200 pt-3 grid grid-cols-3 gap-2">
                        <span className="text-slate-500">Store</span>
                        <span className="col-span-2 font-bold text-slate-900">{formData.storeName}</span>
                      </div>
                      {formData.description && (
                        <div className="grid grid-cols-3 gap-2">
                          <span className="text-slate-500">About</span>
                          <span className="col-span-2 text-slate-700 leading-relaxed">
                            {formData.description}
                          </span>
                        </div>
                      )}
                      <div className="border-t border-slate-200 pt-3 grid grid-cols-3 gap-2">
                        <span className="text-slate-500">Location</span>
                        <span className="col-span-2 text-slate-800">
                          {[formData.address, formData.city, formData.state, formData.postalCode, formData.country]
                            .filter(Boolean)
                            .join(', ')}
                        </span>
                      </div>
                    </div>

                    <div className="flex items-start gap-2.5 rounded-xl border border-amber-200 bg-amber-50/70 p-3.5 text-xs text-amber-900">
                      <Clock className="h-4 w-4 text-amber-600 shrink-0 mt-0.5" />
                      <p>
                        Your store will start in <strong>Pending Approval</strong> status until a
                        marketplace admin reviews and approves it.
                      </p>
                    </div>
                  </>
                )}
              </motion.div>
            </AnimatePresence>

            {/* Footer Navigation */}
            <div className="flex items-center justify-between border-t border-slate-100 px-6 sm:px-8 py-4 bg-slate-50/40">
              <motion.button
                type="button"
                whileHover={{ scale: currentStep === 0 ? 1 : 1.03 }}
                whileTap={{ scale: currentStep === 0 ? 1 : 0.97 }}
                onClick={prevStep}
                disabled={currentStep === 0}
                className="inline-flex items-center gap-1 rounded-2xl border border-slate-200 bg-white px-4 py-2.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed transition"
              >
                <ChevronLeft className="h-4 w-4" /> Back
              </motion.button>

              <motion.button
                type="submit"
                whileHover={{ scale: !isStepValid() || isSubmitting ? 1 : 1.03 }}
                whileTap={{ scale: !isStepValid() || isSubmitting ? 1 : 0.97 }}
                disabled={!isStepValid() || isSubmitting}
                className="inline-flex items-center gap-1.5 rounded-2xl bg-orange-500 px-5 py-2.5 text-xs font-semibold text-white hover:bg-orange-600 disabled:opacity-50 disabled:cursor-not-allowed transition shadow-sm"
              >
                {isSubmitting ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" /> Submitting...
                  </>
                ) : currentStep === steps.length - 1 ? (
                  <>
                    Submit Application <Check className="h-4 w-4" />
                  </>
                ) : (
                  <>
                    Next <ChevronRight className="h-4 w-4" />
                  </>
                )}
              </motion.button>
            </div>
          </form>
        </div>
      </motion.div>

      {/* Step Counter */}
      <motion.p
        className="mt-4 text-center text-xs text-slate-500"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 0.4, delay: 0.25 }}
      >
        Step {currentStep + 1} of {steps.length}:{' '}
        <span className="font-semibold text-slate-800">{steps[currentStep].title}</span>
      </motion.p>
    </div>
  );
}
