import React, { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { ArrowRight, ShieldCheck } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { ThemeToggle } from '../components/ThemeToggle';

function getFirebaseAuthMessage(err: unknown): string {
  const code = (err as { code?: string } | null)?.code;
  if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') {
    return 'Google sign-in popup was closed before completing.';
  }
  if (code === 'auth/popup-blocked') {
    return 'Browser blocked the Google sign-in popup. Please allow popups for this site and try again.';
  }
  if (code === 'auth/network-request-failed') {
    return 'Network error while connecting to Google Authentication. Please try again.';
  }
  if (err instanceof Error && err.message) {
    return err.message;
  }
  return 'Unable to sign in with Google. Please try again.';
}

export default function LoginPage() {
  const { user, profile, signInWithGoogle } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const redirectTarget = (location.state as { from?: string } | null)?.from || '/dashboard';

  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (user) {
      if (profile && !profile.onboarding_completed) {
        navigate('/onboarding', { replace: true });
      } else {
        navigate(redirectTarget, { replace: true });
      }
    }
  }, [user, profile, navigate, redirectTarget]);

  async function handleGoogleLogin() {
    setError('');
    setSubmitting(true);
    try {
      const { profile: syncedProfile } = await signInWithGoogle();
      showToast('Signed in with Google.', 'success');
      if (syncedProfile && !syncedProfile.onboarding_completed) {
        navigate('/onboarding', { replace: true });
      } else {
        navigate(redirectTarget, { replace: true });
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
            <Link to="/careers" className="text-sm font-semibold text-indigo-600 dark:text-indigo-400 hover:underline">
              Explore Careers
            </Link>
          </div>
        </div>
      </header>

      <main className="flex-1 flex items-center justify-center px-4 py-12">
        <div className="w-full max-w-md rounded-2xl surface-card p-8 space-y-6">
          <div>
            <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-slate-50 mb-2">
              Sign in to Devora
            </h1>
            <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
              Access your personalised learning roadmap, project progress tracker, and synced workspace notes with your Google account.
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
            onClick={handleGoogleLogin}
            disabled={submitting}
            className="w-full btn-primary py-3 text-sm"
          >
            <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
              <path
                fill="currentColor"
                d="M21.35 11.1h-9.17v2.73h6.51c-.33 3.81-3.5 5.44-6.5 5.44C8.36 19.27 5 16.25 5 12c0-4.1 3.2-7.27 7.2-7.27c3.09 0 4.9 1.97 4.9 1.97L19 4.72S16.56 2 12.1 2C6.42 2 2.03 6.8 2.03 12c0 5.05 4.13 10 10.22 10c5.35 0 9.25-3.67 9.25-9.09c0-1.15-.15-1.81-.15-1.81Z"
              />
            </svg>
            <span>{submitting ? 'Connecting with Google...' : 'Continue with Google'}</span>
            <ArrowRight className="w-4 h-4" />
          </button>

          <div className="pt-4 border-t border-slate-200 dark:border-slate-800 space-y-2">
            <p className="text-xs text-slate-600 dark:text-slate-400 flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-teal-600 dark:text-teal-400 shrink-0" />
              <span>Verified Google Authentication protects your roadmap, builds, and insights.</span>
            </p>
            <p className="text-xs text-center text-slate-500 dark:text-slate-400 pt-2">
              First time on Devora?{' '}
              <Link to="/register" className="text-indigo-600 dark:text-indigo-400 hover:underline font-medium">
                Start student onboarding
              </Link>
            </p>
          </div>
        </div>
      </main>
    </div>
  );
}
