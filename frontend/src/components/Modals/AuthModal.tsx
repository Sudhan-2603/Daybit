import React, { useState, useEffect, useCallback } from 'react';
import { X, Lock, Mail, CheckCircle2, UserCheck, AlertCircle, Sun, Moon, Sparkles } from 'lucide-react';
import authIllustration from '../../assets/auth-illustration.jpg';
import { api } from '../../services/api';
import { firebaseAuth, googleProvider } from '../../services/firebase';
import {
  GoogleAuthProvider,
  getRedirectResult,
  signInWithCredential,
  signInWithPopup,
  signInWithRedirect,
  signOut,
} from 'firebase/auth';
import { isNativeAndroid, signInWithNativeGoogle } from '../../services/nativeGoogleAuth';
import type { User } from '../../types';
import { useEscapeKey } from '../../hooks/useEscapeKey';
import { TermsModal } from './TermsModal';

interface AuthModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: (user: User) => void;
  standalone?: boolean;
  darkMode?: boolean;
  onToggleDarkMode?: () => void;
}

export const AuthModal: React.FC<AuthModalProps> = ({
  isOpen,
  onClose,
  onSuccess,
  standalone = false,
  darkMode = false,
  onToggleDarkMode,
}) => {
  const [isRegister, setIsRegister] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [rememberMe, setRememberMe] = useState(true);
  const [agreedTerms, setAgreedTerms] = useState(false);
  const [termsModalOpen, setTermsModalOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [oauthLoading, setOauthLoading] = useState(false);
  const [emailExists, setEmailExists] = useState<boolean | null>(null);
  const [checkingEmail, setCheckingEmail] = useState(false);

  useEscapeKey(isOpen, onClose);

  // Auto-check email existence as user types
  const checkEmail = useCallback(async (targetEmail: string) => {
    const trimmed = targetEmail.trim();
    if (!trimmed.includes('@') || !trimmed.includes('.') || trimmed.length < 5) {
      setEmailExists(null);
      return;
    }

    setCheckingEmail(true);
    try {
      const res = await api.checkEmail(trimmed);
      if (res === null) {
        setEmailExists(null);
      } else {
        setEmailExists(res.exists);
        setIsRegister(!res.exists);
      }
    } catch {
      setEmailExists(null);
    } finally {
      setCheckingEmail(false);
    }
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => {
      if (email.trim()) {
        checkEmail(email);
      } else {
        setEmailExists(null);
      }
    }, 400);

    return () => clearTimeout(timer);
  }, [email, checkEmail]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (isRegister && confirmPassword && password !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    if (isRegister && !agreedTerms) {
      setError('Please accept the terms of service to create your account.');
      return;
    }

    setLoading(true);

    try {
      let tokens;
      if (isRegister) {
        try {
          tokens = await api.register(email.trim(), password);
        } catch (regErr: any) {
          const msg = (regErr?.message || '').toLowerCase();
          if (msg.includes('exist') || msg.includes('409')) {
            tokens = await api.login(email.trim(), password);
          } else {
            throw regErr;
          }
        }
      } else {
        tokens = await api.login(email.trim(), password);
      }
      api.setTokens(tokens);

      let user = tokens.user || null;
      if (!user) {
        try {
          user = await api.getMe();
        } catch {
          user = {
            id: 'user_' + Date.now().toString(36),
            email: email.trim(),
            created_at: new Date().toISOString(),
          };
        }
      }

      api.setUser(user);
      onSuccess(user);
    } catch (err: any) {
      setError(err.message || 'Authentication failed. Please verify credentials.');
    } finally {
      setLoading(false);
    }
  };

  const processFirebaseUser = useCallback(async (firebaseUser: any) => {
    const idToken = await firebaseUser.getIdToken();
    try {
      const res = await api.signInWithFirebase(idToken, firebaseUser.email);
      api.setTokens(res);
      const user = res.user || await api.getMe();
      if (user) {
        api.setUser(user);
        onSuccess(user);
      }
    } catch (backendErr: any) {
      console.error('Failed to sync Firebase session with MongoDB backend:', backendErr);
      setError(backendErr.message || 'Failed to authenticate with backend database. Please try again.');
    }
  }, [onSuccess]);

  // Check for redirect sign-in result on mount (web/desktop only; Android uses native Credential Manager)
  useEffect(() => {
    if (isNativeAndroid()) return;
    let active = true;
    getRedirectResult(firebaseAuth)
      .then(async (result) => {
        if (!active || !result?.user) return;
        setOauthLoading(true);
        await processFirebaseUser(result.user);
      })
      .catch((err: any) => {
        if (!active) return;
        const code = err?.code;
        if (
          code &&
          code !== 'auth/null-user' &&
          code !== 'auth/network-request-failed' &&
          code !== 'auth/internal-error'
        ) {
          console.warn('Redirect sign-in error:', err);
          setError(err.message || 'Redirect sign-in failed.');
        } else if (code === 'auth/network-request-failed') {
          console.warn('Firebase redirect check skipped (network unavailable):', err.message);
        }
      })
      .finally(() => {
        if (active) setOauthLoading(false);
      });

    return () => {
      active = false;
    };
  }, [processFirebaseUser]);

  const isTauriApp = typeof window !== 'undefined' && '__TAURI_INTERNALS__' in window;

  const handleGoogleSignIn = async (useRedirect = false) => {
    setError(null);
    setOauthLoading(true);
    try {
      if (isNativeAndroid()) {
        const nativeResult = await signInWithNativeGoogle();

        // Best-effort sync with JS Firebase Auth SDK so web-side Firebase helpers stay aligned.
        if (nativeResult.googleIdToken) {
          const cred = GoogleAuthProvider.credential(nativeResult.googleIdToken);
          await signInWithCredential(firebaseAuth, cred).catch(() => undefined);
        }

        const res = await api.signInWithFirebase(nativeResult.idToken, nativeResult.email);
        api.setTokens(res);
        const user = res.user || (await api.getMe());
        if (user) {
          api.setUser(user);
          onSuccess(user);
        }
        return;
      }

      if (useRedirect && !isTauriApp) {
        await signInWithRedirect(firebaseAuth, googleProvider);
        return;
      }

      try {
        const result = await signInWithPopup(firebaseAuth, googleProvider);
        await processFirebaseUser(result.user);
      } catch (popupErr: any) {
        if (!isTauriApp && (popupErr?.code === 'auth/popup-blocked' || popupErr?.message?.includes('popup-blocked'))) {
          console.warn('Popup blocked by browser. Falling back to redirect sign-in...');
          setError('Sign-in pop-up was blocked. Redirecting directly to Google...');
          await signInWithRedirect(firebaseAuth, googleProvider);
          return;
        }
        throw popupErr;
      }
    } catch (err: unknown) {
      await signOut(firebaseAuth).catch(() => undefined);
      const code = (err as any)?.code;
      if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request' || code === 'CANCELLED') {
        return;
      }
      if (code === 'auth/network-request-failed') {
        setError('Unable to reach Google Sign-In (network error). Check your connection or sign in using Email & Password below.');
      } else if (code === 'auth/unauthorized-domain') {
        setError('Add "tauri.localhost" to Firebase Authorised domains for desktop Google Sign-In, or sign in with Email & Password below.');
      } else {
        const message =
          err instanceof Error
            ? err.message
            : typeof (err as { message?: unknown })?.message === 'string'
              ? (err as { message: string }).message
              : 'Google sign-in failed.';
        setError(message);
      }
    } finally {
      setOauthLoading(false);
    }
  };

  const toggleMode = () => {
    setIsRegister((prev) => !prev);
    setEmailExists(null);
    setError(null);
    setConfirmPassword('');
  };

  if (!isOpen && !standalone) return null;

  return (
    <div
      className={
        standalone
          ? 'min-h-screen w-full flex bg-white dark:bg-zinc-950 relative animate-linear-enter transition-colors duration-200'
          : 'fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm animate-linear-enter'
      }
      onClick={!standalone ? onClose : undefined}
    >
      {standalone && onToggleDarkMode && (
        <button
          type="button"
          onClick={onToggleDarkMode}
          aria-label="Toggle theme"
          className="fixed top-4 right-4 sm:top-6 sm:right-6 z-20 p-2.5 rounded-full border border-zinc-200 dark:border-zinc-800 bg-white/90 dark:bg-zinc-900/90 text-zinc-700 dark:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors shadow-xs"
        >
          {darkMode ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
        </button>
      )}

      <div
        className={
          standalone
            ? 'w-full min-h-screen grid grid-cols-1 md:grid-cols-2 bg-white dark:bg-zinc-950 relative'
            : 'w-full max-w-[900px] bg-white dark:bg-zinc-900 rounded-[20px] shadow-[0_15px_50px_rgba(0,0,0,0.06)] dark:shadow-[0_15px_50px_rgba(0,0,0,0.5)] border border-zinc-100/90 dark:border-zinc-800 relative overflow-hidden'
        }
        onClick={(e) => e.stopPropagation()}
      >
        {!standalone && (
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="absolute top-5 right-5 z-10 p-1.5 rounded-full text-zinc-400 hover:text-zinc-800 dark:hover:text-white hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        )}

        <div
          className={
            standalone
              ? 'contents'
              : 'grid grid-cols-1 md:grid-cols-2 items-center gap-8 md:gap-12 px-7 py-10 sm:px-14 sm:py-16'
          }
        >
          {/* Left Column: Full-height Illustration + Mode Switch Link */}
          <div
            className={
              standalone
                ? 'hidden md:flex flex-col items-center justify-center gap-10 p-12 bg-[#f8f9fa] dark:bg-zinc-900 border-r border-zinc-200/70 dark:border-zinc-800'
                : 'hidden md:flex flex-col items-center justify-center gap-8'
            }
          >
            <div className={standalone ? 'w-full max-w-[420px] flex items-center justify-center rounded-3xl bg-white p-6 shadow-sm' : 'w-full max-w-[300px] flex items-center justify-center rounded-2xl dark:bg-white dark:p-3'}>
              <img
                src={authIllustration}
                alt="Daybit workspace illustration"
                className="w-full h-auto object-contain select-none mix-blend-multiply dark:mix-blend-normal"
              />
            </div>

            <div className="flex flex-col items-center gap-2 text-center">
              <button
                type="button"
                onClick={toggleMode}
                className="text-sm font-medium text-zinc-700 dark:text-zinc-300 underline underline-offset-4 decoration-zinc-400 hover:text-[#6dabe4] dark:hover:text-[#6dabe4] transition-colors"
              >
                {isRegister ? 'I am already a member' : 'Create an account'}
              </button>
              {standalone && (
                <p className="text-xs text-zinc-400">
                  Daybit — Plan better. Focus deeper. Achieve more.
                </p>
              )}
            </div>
          </div>

          {/* Right Column: Clean Minimal Form */}
          <div
            className={
              standalone
                ? 'flex flex-col justify-center w-full max-w-[380px] mx-auto px-7 py-12 sm:px-10'
                : 'w-full max-w-[340px] mx-auto'
            }
          >
            {standalone && !isTauriApp && !isNativeAndroid() && (
              <div className="mb-6">
                <h1 className="text-lg font-bold tracking-tight text-zinc-900 dark:text-white">
                  Daybit — Task Manager &amp; Productivity Suite
                </h1>
                <p className="mt-2 text-sm leading-relaxed text-zinc-600 dark:text-zinc-400">
                  Plan tasks, track habits and goals, write notes, and focus with Daybit by Sudhan. Available on Web, Windows, Linux, and Android.
                </p>
                <a href="/about/" className="mt-3 inline-block text-sm font-medium underline underline-offset-4 text-zinc-700 dark:text-zinc-300">
                  Explore features and downloads
                </a>
              </div>
            )}
            <h2 className="text-[32px] sm:text-[36px] font-bold tracking-tight text-[#222222] dark:text-white mb-8 leading-tight">
              {isRegister ? 'Sign up' : 'Log in'}
            </h2>

            <form onSubmit={handleSubmit} className="space-y-6">
              {error && (
                <div className="space-y-2">
                  <div className="p-3 text-xs rounded-lg bg-rose-50 dark:bg-rose-950/40 text-rose-600 dark:text-rose-300 border border-rose-200 dark:border-rose-900 flex items-start gap-2">
                    <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                    <span>{error}</span>
                  </div>
                  {(error.toLowerCase().includes('pop-up') || error.toLowerCase().includes('popup')) && (
                    <button
                      type="button"
                      disabled={oauthLoading}
                      onClick={() => handleGoogleSignIn(true)}
                      className="w-full py-2 px-4 rounded-md bg-[#6dabe4] hover:bg-[#4f92d4] text-white font-medium text-xs transition-colors flex items-center justify-center gap-2"
                    >
                      <Sparkles className="w-3.5 h-3.5" />
                      <span>Sign in with Google Redirect</span>
                    </button>
                  )}
                </div>
              )}

              {/* Email Field (Underline Style) */}
              <div>
                <div className="relative flex items-center border-b border-zinc-400/80 dark:border-zinc-600 focus-within:border-[#6dabe4] dark:focus-within:border-[#6dabe4] transition-colors">
                  <Mail className="w-4 h-4 text-zinc-700 dark:text-zinc-300 absolute left-0 pointer-events-none" />
                  <input
                    type="email"
                    autoComplete="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="Your Email"
                    className="w-full bg-transparent pl-7 pr-2 py-2.5 text-[13px] text-[#222222] dark:text-white placeholder:text-zinc-400 focus:outline-none"
                  />
                </div>
                {checkingEmail && (
                  <p className="mt-1.5 text-[11px] text-zinc-400 animate-pulse">Checking account...</p>
                )}
                {!checkingEmail && emailExists === true && (
                  <p className="mt-1.5 text-[11px] font-medium text-emerald-600 dark:text-emerald-400 flex items-center gap-1">
                    <CheckCircle2 className="w-3 h-3" /> Account found — enter password to log in
                  </p>
                )}
                {!checkingEmail && emailExists === false && email.includes('@') && (
                  <p className="mt-1.5 text-[11px] font-medium text-[#4f92d4] flex items-center gap-1">
                    <UserCheck className="w-3 h-3" /> New account — choose a password to sign up
                  </p>
                )}
              </div>

              {/* Password Field (Underline Style) */}
              <div className="relative flex items-center border-b border-zinc-400/80 dark:border-zinc-600 focus-within:border-[#6dabe4] dark:focus-within:border-[#6dabe4] transition-colors">
                <Lock className="w-4 h-4 text-zinc-700 dark:text-zinc-300 absolute left-0 pointer-events-none" />
                <input
                  type="password"
                  autoComplete={isRegister ? 'new-password' : 'current-password'}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Password"
                  className="w-full bg-transparent pl-7 pr-2 py-2.5 text-[13px] text-[#222222] dark:text-white placeholder:text-zinc-400 focus:outline-none"
                />
              </div>

              {/* Confirm Password Field (Only on Sign up) */}
              {isRegister && (
                <div className="relative flex items-center border-b border-zinc-400/80 dark:border-zinc-600 focus-within:border-[#6dabe4] dark:focus-within:border-[#6dabe4] transition-colors">
                  <Lock className="w-4 h-4 text-zinc-700 dark:text-zinc-300 absolute left-0 pointer-events-none" />
                  <input
                    type="password"
                    autoComplete="new-password"
                    required
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="Repeat your password"
                    className="w-full bg-transparent pl-7 pr-2 py-2.5 text-[13px] text-[#222222] dark:text-white placeholder:text-zinc-400 focus:outline-none"
                  />
                </div>
              )}

              {/* Checkbox Row */}
              <div className="pt-1">
                {isRegister ? (
                  <label className="inline-flex items-center gap-2.5 cursor-pointer select-none text-[13px] text-zinc-700 dark:text-zinc-300">
                    <input
                      type="checkbox"
                      checked={agreedTerms}
                      onChange={(e) => setAgreedTerms(e.target.checked)}
                      className="w-3.5 h-3.5 rounded-[3px] border-zinc-400 text-[#6dabe4] focus:ring-[#6dabe4]"
                    />
                    <span>
                      I agree all statements in{' '}
                      <button
                        type="button"
                        onClick={(e) => {
                          e.preventDefault();
                          setTermsModalOpen(true);
                        }}
                        className="underline underline-offset-2 text-zinc-900 dark:text-white hover:text-[#6dabe4] dark:hover:text-[#6dabe4] transition-colors"
                      >
                        Terms of service
                      </button>
                    </span>
                  </label>
                ) : (
                  <label className="inline-flex items-center gap-2.5 cursor-pointer select-none text-[13px] text-zinc-700 dark:text-zinc-300">
                    <input
                      type="checkbox"
                      checked={rememberMe}
                      onChange={(e) => setRememberMe(e.target.checked)}
                      className="w-3.5 h-3.5 rounded-[3px] border-zinc-400 text-[#6dabe4] focus:ring-[#6dabe4]"
                    />
                    <span>Remember me</span>
                  </label>
                )}
              </div>

              {/* Primary Submit Button */}
              <div className="pt-2">
                <button
                  type="submit"
                  disabled={loading}
                  className="inline-flex items-center justify-center min-w-[120px] px-9 py-3 rounded-[6px] bg-[#6dabe4] hover:bg-[#4f92d4] active:scale-[0.98] disabled:opacity-60 text-white text-[13px] font-medium transition-all shadow-xs"
                >
                  {loading ? (
                    <span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                  ) : isRegister ? (
                    'Register'
                  ) : (
                    'Log in'
                  )}
                </button>
              </div>
            </form>

            {/* Social Login Row */}
            <div className="mt-10 flex flex-wrap items-center gap-3">
              <span className="text-[13px] text-zinc-600 dark:text-zinc-400">
                {isRegister ? 'Or sign up with' : 'Or login with'}
              </span>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={oauthLoading}
                  onClick={() => handleGoogleSignIn(false)}
                  title="Continue with Google"
                  aria-label="Continue with Google"
                  className="w-8 h-8 rounded-[6px] bg-[#e72734] hover:bg-[#cf1f2b] text-white flex items-center justify-center transition-transform hover:-translate-y-0.5 active:translate-y-0 shadow-xs disabled:opacity-60"
                >
                  {oauthLoading ? (
                    <span className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                  ) : (
                    <span className="text-[13px] font-bold leading-none">G</span>
                  )}
                </button>
              </div>
            </div>

            {/* Terms & Copyright Footer */}
            <div className="mt-8 text-[11px] text-zinc-400 flex flex-wrap items-center gap-x-2 gap-y-1">
              <span>By continuing, you agree to Daybit&apos;s</span>
              <button
                type="button"
                onClick={() => setTermsModalOpen(true)}
                className="underline underline-offset-2 text-zinc-600 dark:text-zinc-300 hover:text-[#6dabe4] dark:hover:text-[#6dabe4] transition-colors"
              >
                Terms &amp; Conditions
              </button>
              <span className="w-full text-[10px] text-zinc-400/80 mt-1">
                © 2026 Daybit · Operated by Sudhan
              </span>
            </div>

            {/* Mobile Toggle Link */}
            <div className="mt-6 md:hidden text-center">
              <button
                type="button"
                onClick={toggleMode}
                className="text-[13px] font-medium text-zinc-700 dark:text-zinc-300 underline underline-offset-4 decoration-zinc-400 hover:text-[#6dabe4] transition-colors"
              >
                {isRegister ? 'I am already a member' : 'Create an account'}
              </button>
            </div>
          </div>
        </div>
      </div>

      <TermsModal
        isOpen={termsModalOpen}
        onClose={() => setTermsModalOpen(false)}
        onAccept={() => setAgreedTerms(true)}
      />
    </div>
  );
};
