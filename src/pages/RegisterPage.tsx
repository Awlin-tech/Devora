import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Eye, EyeOff, ArrowRight } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { getApiErrorMessage } from '../services/api';

export default function RegisterPage() {
  const { register } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError('');

    if (name.trim().length < 2) {
      setError('Please enter your full name (at least 2 characters).');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setError('Please enter a valid email address.');
      return;
    }
    if (password.length < 8) {
      setError('Password must be at least 8 characters long.');
      return;
    }

    setSubmitting(true);
    try {
      await register(name.trim(), email.trim(), password);
      showToast('Account created! Let us set up your student profile.', 'success');
      navigate('/onboarding', { replace: true });
    } catch (err) {
      setError(getApiErrorMessage(err, 'Registration failed. Please check your details.'));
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
        <Link to="/login" className="text-sm font-medium text-[#22D3EE] hover:underline">
          Sign in
        </Link>
      </header>

      <main className="flex-1 flex items-center justify-center px-4 py-12">
        <div className="w-full max-w-md rounded-2xl bg-[#151C30] border border-slate-800 p-8">
          <h1 className="font-display text-2xl font-bold text-[#F8FAFC] mb-2">
            Create your Devora account
          </h1>
          <p className="text-sm text-[#94A3B8] mb-6">
            Start discovering careers, assessing skills, and building real projects.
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
              <label htmlFor="reg-name" className="block text-sm font-medium text-[#F8FAFC] mb-1.5">
                Full name
              </label>
              <input
                id="reg-name"
                type="text"
                autoComplete="name"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Aarav Sharma"
                className="w-full rounded-xl bg-[#0B1020] border border-slate-700 px-3.5 py-2.5 text-sm text-[#F8FAFC] placeholder-[#64748B] focus:outline-none focus:border-[#22D3EE]"
              />
            </div>

            <div>
              <label htmlFor="reg-email" className="block text-sm font-medium text-[#F8FAFC] mb-1.5">
                Email address
              </label>
              <input
                id="reg-email"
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
              <label htmlFor="reg-password" className="block text-sm font-medium text-[#F8FAFC] mb-1.5">
                Password (min. 8 characters)
              </label>
              <div className="relative">
                <input
                  id="reg-password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="new-password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Create a strong password"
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
              <span>{submitting ? 'Creating account...' : 'Create Account'}</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </form>

          <p className="mt-6 text-xs text-center text-[#94A3B8]">
            Already have an account?{' '}
            <Link to="/login" className="text-[#22D3EE] hover:underline font-medium">
              Sign in here
            </Link>
          </p>
        </div>
      </main>
    </div>
  );
}
