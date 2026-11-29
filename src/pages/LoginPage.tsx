import React, { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Eye, EyeOff, ArrowRight } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { getApiErrorMessage } from '../services/api';

export default function LoginPage() {
  const { login } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const redirectTarget = (location.state as { from?: string } | null)?.from || '/dashboard';

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError('');

    if (!email.trim() || !password) {
      setError('Please enter both your email address and password.');
      return;
    }

    setSubmitting(true);
    try {
      const { profile } = await login(email.trim(), password);
      showToast('Signed in successfully.', 'success');
      if (profile && !profile.onboarding_completed) {
        navigate('/onboarding', { replace: true });
      } else {
        navigate(redirectTarget, { replace: true });
      }
    } catch (err) {
      setError(getApiErrorMessage(err, 'Unable to sign in. Check your email and password.'));
    } finally {
      setSubmitting(false);
    }
  }

  async function handleDemoLogin() {
    setError('');
    setSubmitting(true);
    try {
      await login('demo@devora.dev', 'DevoraDemo2026!');
      showToast('Signed in with Demo Student account.', 'success');
      navigate('/dashboard', { replace: true });
    } catch (err) {
      setError(getApiErrorMessage(err, 'Demo account login failed.'));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="min-h-screen bg-[#0B1020] text-[#F8FAFC] flex flex-col">
      <header className="px-6 py-5 border-b border-slate-800/80 flex items-center justify-between max-w-7xl w-full mx-auto">
        <Link to="/" className="font-display text-xl font-bold tracking-tight text-[#F8FAFC]">
          DEVORA
        </Link>
        <Link to="/register" className="text-sm font-medium text-[#22D3EE] hover:underline">
          Create account
        </Link>
      </header>

      <main className="flex-1 flex items-center justify-center px-4 py-12">
        <div className="w-full max-w-md rounded-2xl bg-[#151C30] border border-slate-800 p-8">
          <h1 className="font-display text-2xl font-bold text-[#F8FAFC] mb-2">
            Sign in to Devora
          </h1>
          <p className="text-sm text-[#94A3B8] mb-6">
            Continue your career roadmap and active project builds.
          </p>

          {error && (
            <div
              role="alert"
              className="mb-5 rounded-xl border border-red-500/40 bg-red-950/40 px-4 py-3 text-sm text-red-200"
            >
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4" noValidate>
            <div>
              <label htmlFor="login-email" className="block text-sm font-medium text-[#F8FAFC] mb-1.5">
                Email address
              </label>
              <input
                id="login-email"
                type="email"
                autoComplete="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@university.edu"
                className="w-full rounded-xl bg-[#0B1020] border border-slate-700 px-3.5 py-2.5 text-sm text-[#F8FAFC] placeholder-[#64748B] focus:outline-none focus:border-[#22D3EE]"
              />
            </div>

            <div>
              <label htmlFor="login-password" className="block text-sm font-medium text-[#F8FAFC] mb-1.5">
                Password
              </label>
              <div className="relative">
                <input
                  id="login-password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter your password"
                  className="w-full rounded-xl bg-[#0B1020] border border-slate-700 px-3.5 py-2.5 pr-10 text-sm text-[#F8FAFC] placeholder-[#64748B] focus:outline-none focus:border-[#22D3EE]"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-[#94A3B8] hover:text-[#F8FAFC]"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full flex items-center justify-center gap-2 rounded-xl bg-[#22D3EE] text-[#0B1020] font-semibold text-sm py-2.5 px-4 hover:bg-[#38BDF8] disabled:opacity-60 transition-colors"
            >
              <span>{submitting ? 'Signing in...' : 'Sign In'}</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </form>

          <div className="mt-6 pt-6 border-t border-slate-800 space-y-3">
            <button
              type="button"
              onClick={handleDemoLogin}
              disabled={submitting}
              className="w-full rounded-xl bg-[#0B1020] border border-slate-700 hover:border-[#22D3EE]/60 text-sm font-medium text-[#F8FAFC] py-2.5 px-4 transition-colors disabled:opacity-60"
            >
              Use Demo Student Account (Aarav · B.Tech CSE)
            </button>
            <p className="text-xs text-center text-[#94A3B8]">
              New to Devora?{' '}
              <Link to="/register" className="text-[#22D3EE] hover:underline font-medium">
                Register as a student
              </Link>
            </p>
          </div>
        </div>
      </main>
    </div>
  );
}
