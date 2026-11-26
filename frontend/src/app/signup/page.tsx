'use client';

import { useState, useEffect, Suspense } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { signIn } from 'next-auth/react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Check,
  X,
  AlertCircle,
  Eye,
  EyeOff,
  ArrowRight,
  ArrowLeft,
  Loader2,
  ShieldCheck,
  UserCheck,
} from 'lucide-react';
import { useTheme } from '@/components/ThemeProvider';

const CURRENT_TERMS_VERSION = '1.0';

export default function SignupPage() {
  return (
    <Suspense
      fallback={
        <div className="w-full min-h-dvh bg-[var(--background)] flex items-center justify-center">
          <div className="w-8 h-8 rounded-full border-2 border-t-[var(--accent)] border-[var(--border)] animate-spin" />
        </div>
      }
    >
      <SignupForm />
    </Suspense>
  );
}

function SignupForm() {
  const router = useRouter();
  const { resolvedTheme } = useTheme();

  // Steps: 1 = Username, 2 = Password, 3 = Terms, 4 = Done
  const [step, setStep] = useState<1 | 2 | 3 | 4>(1);

  // Form Fields
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [termsAccepted, setTermsAccepted] = useState(false);

  // UI state
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [isCheckingUsername, setIsCheckingUsername] = useState(false);
  const [usernameAvailable, setUsernameAvailable] = useState<boolean | null>(null);
  const [usernameError, setUsernameError] = useState<string | null>(null);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Client-side username validator (for UX)
  const validateClientUsername = (val: string) => {
    const normalized = val.trim().toLowerCase();
    if (normalized.length === 0) return 'Username is required.';
    if (normalized.length < 3) return 'Username must be at least 3 characters.';
    if (normalized.length > 20) return 'Username cannot exceed 20 characters.';
    if (!/^[a-z0-9_]+$/.test(normalized)) {
      return 'Only lowercase letters, numbers, and underscores are allowed.';
    }
    return null;
  };

  // Debounced live username availability check
  useEffect(() => {
    const trimmed = username.trim().toLowerCase();
    const localErr = validateClientUsername(trimmed);

    if (localErr) {
      setUsernameError(localErr);
      setUsernameAvailable(null);
      setIsCheckingUsername(false);
      return;
    }

    setUsernameError(null);
    setIsCheckingUsername(true);

    const timer = setTimeout(async () => {
      try {
        const res = await fetch(
          `/api/auth/check-username?username=${encodeURIComponent(trimmed)}`
        );
        const data = await res.json();
        if (data.available) {
          setUsernameAvailable(true);
          setUsernameError(null);
        } else {
          setUsernameAvailable(false);
          setUsernameError(data.error || 'Username is already taken.');
        }
      } catch {
        setUsernameAvailable(null);
      } finally {
        setIsCheckingUsername(false);
      }
    }, 350);

    return () => clearTimeout(timer);
  }, [username]);

  // Step 1 Validation
  const isStep1Valid =
    username.trim().length >= 3 &&
    username.trim().length <= 20 &&
    usernameAvailable === true &&
    !usernameError &&
    !isCheckingUsername;

  // Step 2 Validation
  const passwordLengthValid = password.length >= 8;
  const passwordsMatch = password.length > 0 && password === confirmPassword;
  const isStep2Valid = passwordLengthValid && passwordsMatch;

  // Step 3 Validation
  const isStep3Valid = termsAccepted;

  // Handle final submission (Re-validated on server)
  const handleFinalSubmit = async () => {
    if (!isStep3Valid) return;
    setIsSubmitting(true);
    setSubmitError(null);

    try {
      const res = await fetch('/api/auth/signup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          username: username.trim().toLowerCase(),
          password,
          termsAccepted,
          termsVersion: CURRENT_TERMS_VERSION,
        }),
      });

      const data = await res.json();

      if (!res.ok) {
        setSubmitError(data.error || 'Failed to create account.');
        setIsSubmitting(false);
        // If username was rejected by server, go back to step 1
        if (res.status === 409 || data.error?.toLowerCase().includes('username')) {
          setStep(1);
          setUsernameAvailable(false);
          setUsernameError(data.error);
        }
        return;
      }

      // Step 4: Done! Sign in automatically via NextAuth
      setStep(4);
      const signinRes = await signIn('credentials', {
        redirect: false,
        username: username.trim().toLowerCase(),
        password,
      });

      if (!signinRes?.error) {
        setTimeout(() => {
          router.push('/profile');
        }, 1500);
      }
    } catch {
      setSubmitError('Network error. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="w-full min-h-dvh bg-[var(--background)] text-[var(--text-primary)] flex flex-col items-center justify-center p-4 sm:p-6 lg:p-12 relative overflow-y-auto select-none">
      
      {/* SVG Wordmark */}
      <div className="flex justify-center mb-6 z-10">
        <Link href="/" className="inline-block focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] rounded-[6px]" aria-label="CultPop Home">
          <Image
            src={resolvedTheme === 'light' ? '/brand/logo/wordmark-on-light.svg' : '/brand/logo/wordmark-on-dark.svg'}
            alt="CultPop"
            width={140}
            height={32}
            priority
            className="w-auto h-7 object-contain hover:opacity-85 transition-opacity duration-150"
          />
        </Link>
      </div>

      {/* Card Container */}
      <div className="w-full max-w-md bg-[var(--surface)] border border-[var(--border)] rounded-[16px] p-6 sm:p-8 z-10">
        
        {/* Step Progress Indicator */}
        <div className="flex items-center justify-between mb-8 pb-4 border-b border-[var(--border-subtle)]">
          {[
            { num: 1, label: 'Username' },
            { num: 2, label: 'Password' },
            { num: 3, label: 'Terms' },
            { num: 4, label: 'Done' },
          ].map((s) => (
            <div key={s.num} className="flex flex-col items-center gap-1.5 flex-1">
              <div
                className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-medium tabular-nums transition-colors duration-150 ${
                  step === s.num
                    ? 'bg-[var(--accent)] text-white'
                    : step > s.num
                    ? 'bg-[var(--success)]/15 text-[var(--success)] border border-[var(--success)]/30'
                    : 'bg-[var(--surface-elevated)] text-[var(--text-muted)] border border-[var(--border-subtle)]'
                }`}
              >
                {step > s.num ? <Check size={14} strokeWidth={1.5} /> : s.num}
              </div>
              <span
                className={`text-xs font-medium ${
                  step === s.num ? 'text-[var(--text-primary)]' : 'text-[var(--text-muted)]'
                }`}
              >
                {s.label}
              </span>
            </div>
          ))}
        </div>

        {/* Global Error Banner */}
        {submitError && (
          <div className="mb-5 flex items-start gap-2.5 p-3 rounded-[8px] bg-[var(--error)]/10 border border-[var(--error)]/30 text-[var(--error)] text-xs leading-relaxed">
            <AlertCircle size={16} strokeWidth={1.5} className="shrink-0 mt-0.5" />
            <span>{submitError}</span>
          </div>
        )}

        <AnimatePresence mode="wait">
          {/* STEP 1: USERNAME */}
          {step === 1 && (
            <motion.div
              key="step1"
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
              className="space-y-5"
            >
              <div>
                <h1 className="font-display text-2xl font-medium text-[var(--text-primary)] tracking-tight">
                  Choose your username
                </h1>
                <p className="text-xs text-[var(--text-secondary)] mt-1">
                  Your unique handle on CultPop. Only lowercase letters, numbers, and underscores.
                </p>
              </div>

              <div>
                <label className="block text-xs font-medium text-[var(--text-secondary)] mb-2">
                  Username
                </label>
                <div className="relative">
                  <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[var(--text-muted)] text-sm font-mono select-none">
                    @
                  </span>
                  <input
                    type="text"
                    value={username}
                    onChange={(e) => setUsername(e.target.value.toLowerCase().replace(/[^a-z0-9_]/g, ''))}
                    placeholder="cult_watcher"
                    maxLength={20}
                    autoFocus
                    className="w-full h-11 bg-[var(--background)] border border-[var(--border)] focus:border-[var(--accent)] focus:ring-1 focus:ring-[var(--accent)] text-[var(--text-primary)] text-sm rounded-[8px] pl-8 pr-10 transition-colors duration-150 outline-none font-mono"
                  />
                  <div className="absolute right-3.5 top-1/2 -translate-y-1/2">
                    {isCheckingUsername && (
                      <Loader2 size={16} strokeWidth={1.5} className="animate-spin text-[var(--text-muted)]" />
                    )}
                    {!isCheckingUsername && usernameAvailable === true && (
                      <Check size={16} strokeWidth={1.5} className="text-[var(--success)]" />
                    )}
                    {!isCheckingUsername && usernameAvailable === false && (
                      <X size={16} strokeWidth={1.5} className="text-[var(--error)]" />
                    )}
                  </div>
                </div>

                {/* Validation text */}
                <div className="mt-2 text-xs">
                  {usernameError ? (
                    <p className="text-[var(--error)] flex items-center gap-1.5">
                      <AlertCircle size={14} strokeWidth={1.5} />
                      {usernameError}
                    </p>
                  ) : usernameAvailable ? (
                    <p className="text-[var(--success)] flex items-center gap-1.5">
                      <Check size={14} strokeWidth={1.5} />
                      Username is available
                    </p>
                  ) : (
                    <p className="text-[var(--text-muted)]">3 to 20 characters, lowercase letters, numbers, and _</p>
                  )}
                </div>
              </div>

              <button
                type="button"
                disabled={!isStep1Valid}
                onClick={() => setStep(2)}
                className="w-full h-10 px-4 bg-[var(--accent)] hover:bg-[var(--primary-hover)] disabled:opacity-40 text-white font-medium text-sm rounded-[8px] transition-colors duration-150 flex items-center justify-center gap-2 cursor-pointer disabled:cursor-not-allowed"
              >
                <span>Continue to password</span>
                <ArrowRight size={16} strokeWidth={1.5} />
              </button>

              <div className="text-center pt-2">
                <Link
                  href="/login"
                  className="text-xs text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors duration-150"
                >
                  Already have an account? <span className="text-[var(--accent)] underline">Sign in</span>
                </Link>
              </div>
            </motion.div>
          )}

          {/* STEP 2: PASSWORD */}
          {step === 2 && (
            <motion.div
              key="step2"
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
              className="space-y-5"
            >
              <div>
                <h1 className="font-display text-2xl font-medium text-[var(--text-primary)] tracking-tight">
                  Set a secure password
                </h1>
                <p className="text-xs text-[var(--text-secondary)] mt-1">
                  At least 8 characters. Protected with salted password hashing.
                </p>
              </div>

              {/* Password */}
              <div>
                <label className="block text-xs font-medium text-[var(--text-secondary)] mb-2">
                  Password
                </label>
                <div className="relative">
                  <input
                    type={showPassword ? 'text' : 'password'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="At least 8 characters"
                    maxLength={128}
                    autoFocus
                    className="w-full h-11 bg-[var(--background)] border border-[var(--border)] focus:border-[var(--accent)] focus:ring-1 focus:ring-[var(--accent)] text-[var(--text-primary)] text-sm rounded-[8px] px-3.5 pr-10 transition-colors duration-150 outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3.5 top-1/2 -translate-y-1/2 text-[var(--text-muted)] hover:text-[var(--text-primary)] transition-colors duration-150 cursor-pointer"
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                  >
                    {showPassword ? <EyeOff size={16} strokeWidth={1.5} /> : <Eye size={16} strokeWidth={1.5} />}
                  </button>
                </div>
                <div className="mt-1.5 flex items-center gap-1.5 text-xs">
                  {password.length > 0 && (
                    <span
                      className={`flex items-center gap-1 ${
                        passwordLengthValid ? 'text-[var(--success)]' : 'text-[var(--error)]'
                      }`}
                    >
                      {passwordLengthValid ? <Check size={14} strokeWidth={1.5} /> : <X size={14} strokeWidth={1.5} />}
                      {passwordLengthValid ? 'Meets length requirement' : 'Must be at least 8 characters'}
                    </span>
                  )}
                </div>
              </div>

              {/* Confirm Password */}
              <div>
                <label className="block text-xs font-medium text-[var(--text-secondary)] mb-2">
                  Confirm password
                </label>
                <div className="relative">
                  <input
                    type={showConfirmPassword ? 'text' : 'password'}
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="Repeat password"
                    maxLength={128}
                    className="w-full h-11 bg-[var(--background)] border border-[var(--border)] focus:border-[var(--accent)] focus:ring-1 focus:ring-[var(--accent)] text-[var(--text-primary)] text-sm rounded-[8px] px-3.5 pr-10 transition-colors duration-150 outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                    className="absolute right-3.5 top-1/2 -translate-y-1/2 text-[var(--text-muted)] hover:text-[var(--text-primary)] transition-colors duration-150 cursor-pointer"
                    aria-label={showConfirmPassword ? 'Hide confirm password' : 'Show confirm password'}
                  >
                    {showConfirmPassword ? <EyeOff size={16} strokeWidth={1.5} /> : <Eye size={16} strokeWidth={1.5} />}
                  </button>
                </div>
                <div className="mt-1.5 flex items-center gap-1.5 text-xs">
                  {confirmPassword.length > 0 && (
                    <span
                      className={`flex items-center gap-1 ${
                        passwordsMatch ? 'text-[var(--success)]' : 'text-[var(--error)]'
                      }`}
                    >
                      {passwordsMatch ? <Check size={14} strokeWidth={1.5} /> : <X size={14} strokeWidth={1.5} />}
                      {passwordsMatch ? 'Passwords match' : 'Passwords do not match'}
                    </span>
                  )}
                </div>
              </div>

              {/* Action Buttons */}
              <div className="flex gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setStep(1)}
                  className="h-10 px-4 bg-[var(--surface-elevated)] hover:bg-[var(--background)] border border-[var(--border)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] font-medium text-sm rounded-[8px] transition-colors duration-150 flex items-center justify-center gap-2 cursor-pointer"
                >
                  <ArrowLeft size={16} strokeWidth={1.5} />
                  <span>Back</span>
                </button>
                <button
                  type="button"
                  disabled={!isStep2Valid}
                  onClick={() => setStep(3)}
                  className="flex-1 h-10 px-4 bg-[var(--accent)] hover:bg-[var(--primary-hover)] disabled:opacity-40 text-white font-medium text-sm rounded-[8px] transition-colors duration-150 flex items-center justify-center gap-2 cursor-pointer disabled:cursor-not-allowed"
                >
                  <span>Continue to terms</span>
                  <ArrowRight size={16} strokeWidth={1.5} />
                </button>
              </div>
            </motion.div>
          )}

          {/* STEP 3: TERMS */}
          {step === 3 && (
            <motion.div
              key="step3"
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
              className="space-y-5"
            >
              <div>
                <h1 className="font-display text-2xl font-medium text-[var(--text-primary)] tracking-tight">
                  Terms & privacy
                </h1>
                <p className="text-xs text-[var(--text-secondary)] mt-1">
                  Please review and accept our policies before creating your account.
                </p>
              </div>

              <div className="p-4 rounded-[12px] bg-[var(--background)] border border-[var(--border-subtle)] space-y-3 text-xs text-[var(--text-secondary)] leading-relaxed">
                <div className="flex items-center gap-2 text-[var(--text-primary)] font-medium">
                  <ShieldCheck size={16} strokeWidth={1.5} className="text-[var(--accent)]" />
                  <span>CultPop terms summary (v{CURRENT_TERMS_VERSION})</span>
                </div>
                <p>
                  By creating an account, you agree that your entertainment logs and ratings are stored
                  in accordance with our{' '}
                  <Link
                    href="/terms"
                    target="_blank"
                    className="text-[var(--text-primary)] hover:text-[var(--accent)] underline transition-colors duration-150"
                  >
                    Terms of Service
                  </Link>{' '}
                  and{' '}
                  <Link
                    href="/privacy"
                    target="_blank"
                    className="text-[var(--text-primary)] hover:text-[var(--accent)] underline transition-colors duration-150"
                  >
                    Privacy Policy
                  </Link>
                  .
                </p>
                <p className="text-xs text-[var(--text-muted)]">
                  CultPop does not collect your email address for username-based accounts. Passwords are
                  never stored in plaintext.
                </p>
              </div>

              {/* Terms Checkbox */}
              <label className="flex items-start gap-3 cursor-pointer select-none group">
                <input
                  type="checkbox"
                  checked={termsAccepted}
                  onChange={(e) => setTermsAccepted(e.target.checked)}
                  className="mt-0.5 w-4 h-4 rounded-[4px] border-[var(--border)] bg-[var(--background)] accent-[var(--accent)] cursor-pointer"
                />
                <span className="text-xs text-[var(--text-primary)] leading-relaxed">
                  I accept the{' '}
                  <Link
                    href="/terms"
                    target="_blank"
                    className="text-[var(--accent)] underline underline-offset-2"
                  >
                    Terms of Service
                  </Link>{' '}
                  and{' '}
                  <Link
                    href="/privacy"
                    target="_blank"
                    className="text-[var(--accent)] underline underline-offset-2"
                  >
                    Privacy Policy
                  </Link>
                  .
                </span>
              </label>

              {/* Action Buttons */}
              <div className="flex gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setStep(2)}
                  disabled={isSubmitting}
                  className="h-10 px-4 bg-[var(--surface-elevated)] hover:bg-[var(--background)] border border-[var(--border)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] font-medium text-sm rounded-[8px] transition-colors duration-150 flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
                >
                  <ArrowLeft size={16} strokeWidth={1.5} />
                  <span>Back</span>
                </button>
                <button
                  type="button"
                  disabled={!isStep3Valid || isSubmitting}
                  onClick={handleFinalSubmit}
                  className="flex-1 h-10 px-4 bg-[var(--accent)] hover:bg-[var(--primary-hover)] disabled:opacity-40 text-white font-medium text-sm rounded-[8px] transition-colors duration-150 flex items-center justify-center gap-2 cursor-pointer disabled:cursor-not-allowed"
                >
                  {isSubmitting ? (
                    <>
                      <Loader2 size={16} strokeWidth={1.5} className="animate-spin" />
                      <span>Creating account...</span>
                    </>
                  ) : (
                    <>
                      <UserCheck size={16} strokeWidth={1.5} />
                      <span>Create account</span>
                    </>
                  )}
                </button>
              </div>
            </motion.div>
          )}

          {/* STEP 4: DONE */}
          {step === 4 && (
            <motion.div
              key="step4"
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
              className="text-center py-6 space-y-4"
            >
              <div className="w-12 h-12 mx-auto rounded-full bg-[var(--success)]/15 border border-[var(--success)]/30 text-[var(--success)] flex items-center justify-center">
                <Check size={20} strokeWidth={1.5} />
              </div>

              <div>
                <h1 className="font-display text-2xl font-medium text-[var(--text-primary)]">
                  Account created
                </h1>
                <p className="text-xs text-[var(--text-secondary)] mt-1">
                  Welcome to CultPop, <span className="text-[var(--accent)] font-mono">@{username}</span>
                </p>
              </div>

              <div className="pt-4">
                <button
                  type="button"
                  onClick={() => router.push('/profile')}
                  className="w-full h-10 px-4 bg-[var(--accent)] hover:bg-[var(--primary-hover)] text-white font-medium text-sm rounded-[8px] transition-colors duration-150 flex items-center justify-center gap-2 cursor-pointer"
                >
                  <span>Go to profile</span>
                  <ArrowRight size={16} strokeWidth={1.5} />
                </button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

      </div>
    </div>
  );
}

