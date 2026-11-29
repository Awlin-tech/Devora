import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, Sparkles } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { ThemeToggle } from '../components/ThemeToggle';

function getFirebaseAuthMessage(err: unknown): string {
  const code = (err as { code?: string } | null)?.code;
  if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') {
    return 'Google sign-in popup was closed before completing.';
  }
  if (code === 'auth/popup-blocked') {
    return 'Browser blocked the Google sign-in popup. Please allow popups and try again.';
  }
  if (err instanceof Error && err.message) {
    return err.message;
  }
  return 'Could not complete Google registration. Please try again.';
}

export default function RegisterPage() {
  const { user, profile, signInWithGoogle } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (user) {
      if (profile && !profile.onboarding_completed) {
        navigate('/onboarding', { replace: true });
      } else {
        navigate('/dashboard', { replace: true });
      }
    }
  }, [user, profile, navigate]);

  async function handleGoogleRegister() {
    setError('');
    setSubmitting(true);
    try {
      const { profile: syncedProfile } = await signInWithGoogle();
      showToast('Welcome to Devora!', 'success');
      if (syncedProfile && !syncedProfile.onboarding_completed) {
        navigate('/onboarding', { replace: true });
      } else {
        navigate('/dashboard', { replace: true });
      }
    } catch (err) {
      setError(getFirebaseAuthMessage(err));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-[#090D16] text-slate-900 dark:text-slate-50 flex flex-col transition-colors duration-200">
      <header className="border-b border-slate-200 dark:border-slate-800/80 bg-white/80 dark:bg-[#090D16]/80">
        <div className="px-6 py-4 flex items-center justify-between max-w-7xl w-full mx-auto">
          <Link to="/" className="font-display text-xl font-bold tracking-tight text-slate-900 dark:text-slate-50">
            DEVORA
          </Link>
          <div className="flex items-center gap-3">
            <ThemeToggle />
            <Link to="/login" className="text-sm font-semibold text-indigo-600 dark:text-indigo-400 hover:underline">
              Sign in
            </Link>
          </div>
        </div>
      </header>

      <main className="flex-1 flex items-center justify-center px-4 py-12">
        <div className="w-full max-w-md rounded-2xl surface-card p-8 space-y-6">
          <div>
            <div className="inline-flex items-center gap-2 text-xs font-semibold text-teal-700 dark:text-teal-300 mb-2">
              <Sparkles className="w-3.5 h-3.5" />
              <span>Student Onboarding</span>
            </div>
            <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-slate-50 mb-2">
              Get started with Devora
            </h1>
            <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
              Continue with your Google account to discover technology careers, assess your current skills, and build verifiable portfolio projects.
            </p>
          </div>

          {error && (
            <div
              role="alert"
              className="rounded-xl border border-red-500/40 bg-red-50 dark:bg-red-950/40 px-4 py-3 text-sm text-red-700 dark:text-red-200"
            >
              {error}
            </div>
          )}

          <button
            type="button"
            onClick={handleGoogleRegister}
            disabled={submitting}
            className="w-full btn-primary py-3 text-sm"
          >
            <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
              <path
                fill="currentColor"
                d="M21.35 11.1h-9.17v2.73h6.51c-.33 3.81-3.5 5.44-6.5 5.44C8.36 19.27 5 16.25 5 12c0-4.1 3.2-7.27 7.2-7.27c3.09 0 4.9 1.97 4.9 1.97L19 4.72S16.56 2 12.1 2C6.42 2 2.03 6.8 2.03 12c0 5.05 4.13 10 10.22 10c5.35 0 9.25-3.67 9.25-9.09c0-1.15-.15-1.81-.15-1.81Z"
              />
            </svg>
            <span>{submitting ? 'Setting up account...' : 'Continue with Google'}</span>
            <ArrowRight className="w-4 h-4" />
          </button>

          <p className="text-xs text-center text-slate-600 dark:text-slate-400">
            Already have a Devora profile?{' '}
            <Link to="/login" className="text-indigo-600 dark:text-indigo-400 hover:underline font-medium">
              Sign in here
            </Link>
          </p>
        </div>
      </main>
    </div>
  );
}
