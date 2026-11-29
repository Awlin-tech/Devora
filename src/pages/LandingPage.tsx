import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Compass, Layers, Hammer, Award, CheckCircle2 } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { ThemeToggle } from '../components/ThemeToggle';
import heroStudioImg from '../assets/images/devora_hero_studio_1795935507846.jpg';
import blueprintImg from '../assets/images/devora_career_blueprint_1795935508120.jpg';

export default function LandingPage() {
  const { user } = useAuth();
  const [heroImgFailed, setHeroImgFailed] = useState(false);
  const [blueprintImgFailed, setBlueprintImgFailed] = useState(false);

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-[#090D16] text-slate-900 dark:text-slate-50 flex flex-col transition-colors duration-200">
      {/* Strict 3-zone Top Bar Contract */}
      <header className="sticky top-0 z-30 bg-white/90 dark:bg-[#090D16]/90 backdrop-blur-sm border-b border-slate-200 dark:border-slate-800/80">
        <div className="max-w-7xl mx-auto px-6 py-4 flex items-center justify-between gap-8">
          <Link
            to="/"
            className="font-display text-xl font-bold tracking-tight text-slate-900 dark:text-slate-50 whitespace-nowrap shrink-0"
          >
            DEVORA
          </Link>

          <nav
            aria-label="Primary navigation"
            className="hidden md:flex items-center gap-7 text-sm font-medium text-slate-600 dark:text-slate-400"
          >
            <a href="#how-it-works" className="hover:text-slate-900 dark:hover:text-slate-50 transition-colors whitespace-nowrap shrink-0">
              How It Works
            </a>
            <a href="#features" className="hover:text-slate-900 dark:hover:text-slate-50 transition-colors whitespace-nowrap shrink-0">
              Core Features
            </a>
            <Link to="/careers" className="hover:text-slate-900 dark:hover:text-slate-50 transition-colors whitespace-nowrap shrink-0">
              Explore Careers
            </Link>
            <Link to={user ? '/dashboard' : '/login'} className="hover:text-slate-900 dark:hover:text-slate-50 transition-colors whitespace-nowrap shrink-0">
              {user ? 'Dashboard' : 'Login'}
            </Link>
          </nav>

          <div className="flex items-center gap-3 shrink-0">
            <ThemeToggle />
            <Link
              to={user ? '/dashboard' : '/register'}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-semibold bg-indigo-600 hover:bg-indigo-700 dark:bg-indigo-500 dark:hover:bg-indigo-400 text-white transition-colors whitespace-nowrap shrink-0"
            >
              <span>{user ? 'Open Workspace' : 'Get Started'}</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        </div>
      </header>

      <main className="flex-1">
        {/* Hero Section with subtle studio gradient backdrop */}
        <section className="relative overflow-hidden">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 top-0 h-[420px] bg-gradient-to-b from-indigo-50/90 via-teal-50/30 to-transparent dark:from-indigo-950/30 dark:via-teal-950/10 dark:to-transparent"
          />
          <div className="relative max-w-7xl mx-auto px-6 pt-12 pb-16 lg:pt-16 lg:pb-24">
            <div className="grid lg:grid-cols-12 gap-10 items-stretch">
              <div className="lg:col-span-6 flex flex-col justify-center">
                <p className="text-sm font-semibold text-indigo-600 dark:text-indigo-400 mb-4">
                  Discover your path. Build your skills. Prove your potential.
                </p>
                <h1
                  className="font-display font-bold tracking-tight text-slate-900 dark:text-slate-50 leading-[1.08] mb-6"
                  style={{ fontSize: 'clamp(2.25rem, 4vw, 3.5rem)', textWrap: 'balance' }}
                >
                  YOUR CAREER. YOUR ROADMAP. YOUR NEXT MOVE.
                </h1>
                <p className="text-base sm:text-lg text-slate-600 dark:text-slate-400 leading-relaxed max-w-xl mb-8">
                  Turn your career ambitions into personalised learning journeys, practical projects and demonstrable skills. Stop collecting scattered tutorials and build projects that prove what you know.
                </p>

                <div className="flex flex-wrap items-center gap-4">
                  <Link
                    to={user ? '/dashboard' : '/register'}
                    className="inline-flex items-center gap-2 px-6 py-3 rounded-xl text-sm font-semibold bg-indigo-600 hover:bg-indigo-700 dark:bg-indigo-500 dark:hover:bg-indigo-400 text-white shadow-sm transition-colors whitespace-nowrap shrink-0"
                  >
                    <span>Get Started</span>
                    <ArrowRight className="w-4 h-4" />
                  </Link>
                  <Link
                    to="/careers"
                    className="inline-flex items-center gap-2 px-5 py-3 rounded-xl text-sm font-medium bg-white dark:bg-[#111827] text-slate-800 dark:text-slate-100 border border-slate-200 dark:border-slate-700 hover:border-indigo-300 dark:hover:border-slate-500 shadow-sm dark:shadow-none transition-colors whitespace-nowrap shrink-0"
                  >
                    <span>Explore Careers</span>
                  </Link>
                  <Link
                    to={user ? '/dashboard' : '/login'}
                    className="inline-flex items-center px-3 py-3 text-sm font-medium text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-50 transition-colors whitespace-nowrap shrink-0"
                  >
                    {user ? 'Go to Dashboard' : 'Login'}
                  </Link>
                </div>
              </div>

              <div className="lg:col-span-6">
                <div className="h-full min-h-[280px] rounded-2xl overflow-hidden border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] shadow-md dark:shadow-none relative">
                  {!heroImgFailed ? (
                    <img
                      src={heroStudioImg}
                      alt="Software engineering workspace with architectural diagrams and code"
                      referrerPolicy="no-referrer"
                      onError={() => setHeroImgFailed(true)}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="w-full h-full p-8 flex flex-col justify-between bg-gradient-to-br from-indigo-50 to-slate-100 dark:from-[#161F33] dark:to-[#090D16]">
                      <Compass className="w-10 h-10 text-indigo-600 dark:text-indigo-400" />
                      <div>
                        <p className="font-display text-xl font-semibold text-slate-900 dark:text-slate-50">
                          Career-to-Project Intelligence
                        </p>
                        <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
                          Assess skills, close gaps, build real projects, and publish verified work.
                        </p>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* Grounded Workflow Summary Strip */}
            <div className="mt-12 grid grid-cols-2 lg:grid-cols-4 gap-6 border-t border-slate-200 dark:border-slate-800/80 pt-8">
              <div className="px-1">
                <p className="font-mono-tabular text-2xl font-bold text-indigo-600 dark:text-indigo-400">10</p>
                <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">Technology career paths with skill maps</p>
              </div>
              <div className="px-1">
                <p className="font-mono-tabular text-2xl font-bold text-teal-600 dark:text-teal-400">7</p>
                <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">Technical assessment domains</p>
              </div>
              <div className="px-1">
                <p className="font-mono-tabular text-2xl font-bold text-slate-900 dark:text-slate-50">12+</p>
                <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">Guided project workspaces with checklists</p>
              </div>
              <div className="px-1">
                <p className="font-mono-tabular text-2xl font-bold text-slate-900 dark:text-slate-50">1</p>
                <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">Unified journey from confusion to portfolio</p>
              </div>
            </div>
          </div>
        </section>

        {/* How Devora Works */}
        <section id="how-it-works" className="border-t border-slate-200 dark:border-slate-800/80 bg-white dark:bg-[#0D1321]">
          <div className="max-w-7xl mx-auto px-6 py-16 lg:py-20">
            <div className="max-w-2xl mb-12">
              <h2 className="font-display text-2xl sm:text-3xl font-bold text-slate-900 dark:text-slate-50 mb-3">
                How Devora Works
              </h2>
              <p className="text-slate-600 dark:text-slate-400 text-base leading-relaxed">
                Don&apos;t just learn skills. Build projects that prove them. Devora connects every step of your growth into one continuous workflow.
              </p>
            </div>

            <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6">
              {[
                {
                  step: '01. Profile & Benchmark',
                  desc: 'Share your degree, existing skills, weekly learning hours, and take a multi-domain skill assessment.',
                },
                {
                  step: '02. AI Skill-Gap Analysis',
                  desc: 'Identify exact missing skills for your target role with clear priority levels and explanations.',
                },
                {
                  step: '03. Personalised Roadmap',
                  desc: 'Follow a week-by-week phase plan adapted to your experience level and schedule.',
                },
                {
                  step: '04. Click "Build This"',
                  desc: 'Launch a guided project workspace, complete actionable tasks, and showcase finished work in your portfolio.',
                },
              ].map((item) => (
                <div
                  key={item.step}
                  className="rounded-xl bg-slate-50 dark:bg-[#111827] border border-slate-200 dark:border-slate-800 p-6 flex flex-col justify-between transition-colors hover:border-indigo-300 dark:hover:border-indigo-500/50"
                >
                  <div>
                    <h3 className="font-display text-base font-semibold text-slate-900 dark:text-slate-50 mb-2">
                      {item.step}
                    </h3>
                    <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">{item.desc}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Core Features & Career-to-Project Intelligence */}
        <section id="features" className="max-w-7xl mx-auto px-6 py-16 lg:py-20">
          <div className="grid lg:grid-cols-12 gap-8 items-stretch">
            <div className="lg:col-span-5 rounded-2xl overflow-hidden border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] shadow-sm dark:shadow-none min-h-[260px]">
              {!blueprintImgFailed ? (
                <img
                  src={blueprintImg}
                  alt="Isometric schematic of interconnected learning modules and career pathways"
                  referrerPolicy="no-referrer"
                  onError={() => setBlueprintImgFailed(true)}
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="w-full h-full p-8 flex items-center justify-center bg-slate-100 dark:bg-[#111827]">
                  <Layers className="w-12 h-12 text-indigo-600 dark:text-indigo-400" />
                </div>
              )}
            </div>

            <div className="lg:col-span-7 grid sm:grid-cols-2 gap-5">
              <div className="rounded-xl surface-card p-6 transition-colors hover:border-indigo-300 dark:hover:border-slate-700">
                <Compass className="w-5 h-5 text-indigo-600 dark:text-indigo-400 mb-3" />
                <h3 className="font-display text-base font-semibold text-slate-900 dark:text-slate-50 mb-2">
                  Career Explorer & Assessment
                </h3>
                <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                  Explore 10 realistic technology roles and separate verified quiz scores from self-reported skills.
                </p>
              </div>

              <div className="rounded-xl surface-card p-6 transition-colors hover:border-indigo-300 dark:hover:border-slate-700">
                <Layers className="w-5 h-5 text-teal-600 dark:text-teal-400 mb-3" />
                <h3 className="font-display text-base font-semibold text-slate-900 dark:text-slate-50 mb-2">
                  Structured Skill-Gap Engine
                </h3>
                <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                  Understand why each missing skill matters, what priority it holds, and what to tackle first.
                </p>
              </div>

              <div className="rounded-xl surface-card p-6 transition-colors hover:border-indigo-300 dark:hover:border-slate-700">
                <Hammer className="w-5 h-5 text-indigo-600 dark:text-indigo-400 mb-3" />
                <h3 className="font-display text-base font-semibold text-slate-900 dark:text-slate-50 mb-2">
                  Signature &ldquo;Build This&rdquo; Workspaces
                </h3>
                <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                  Turn recommended projects into step-by-step checklists with real progress calculations stored in the database.
                </p>
              </div>

              <div className="rounded-xl surface-card p-6 transition-colors hover:border-indigo-300 dark:hover:border-slate-700">
                <Award className="w-5 h-5 text-teal-600 dark:text-teal-400 mb-3" />
                <h3 className="font-display text-base font-semibold text-slate-900 dark:text-slate-50 mb-2">
                  Portfolio & Progress Analytics
                </h3>
                <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                  Showcase completed builds with GitHub links, challenges overcome, and transparent completion metrics.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* Why Devora */}
        <section className="border-t border-slate-200 dark:border-slate-800/80 bg-white dark:bg-[#0D1321]">
          <div className="max-w-7xl mx-auto px-6 py-16 lg:py-20 grid lg:grid-cols-12 gap-10 items-center">
            <div className="lg:col-span-6">
              <h2 className="font-display text-2xl sm:text-3xl font-bold text-slate-900 dark:text-slate-50 mb-4">
                Why Devora?
              </h2>
              <p className="text-slate-600 dark:text-slate-400 leading-relaxed mb-6">
                Most students spend months watching disconnected courses without knowing if those topics match their target job or how to prove their competence. Devora closes the loop between career clarity and shipped software.
              </p>
              <ul className="space-y-3 text-sm text-slate-800 dark:text-slate-200">
                {[
                  'Tailored to your degree, academic year, and weekly study hours',
                  'Transparent separation between AI-generated guidance and deterministic fallback',
                  'Single-click transition from skill gap to hands-on project build checklist',
                ].map((point) => (
                  <li key={point} className="flex items-start gap-3">
                    <CheckCircle2 className="w-4 h-4 text-teal-600 dark:text-teal-400 shrink-0 mt-0.5" />
                    <span>{point}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="lg:col-span-6 rounded-2xl bg-slate-50 dark:bg-[#111827] border border-slate-200 dark:border-slate-800 p-8">
              <p className="text-xs font-semibold text-indigo-600 dark:text-indigo-400 mb-2">
                Ready to move beyond generic advice?
              </p>
              <h3 className="font-display text-2xl font-bold text-slate-900 dark:text-slate-50 mb-3">
                Map your next move in minutes
              </h3>
              <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed mb-6">
                Create your student account or sign in with the demo profile to explore your personalised career roadmap and launch your first project workspace.
              </p>
              <div className="flex flex-wrap items-center gap-4">
                <Link
                  to={user ? '/dashboard' : '/register'}
                  className="btn-primary"
                >
                  <span>{user ? 'Open Dashboard' : 'Create Student Account'}</span>
                  <ArrowRight className="w-4 h-4" />
                </Link>
                <Link
                  to="/careers"
                  className="btn-secondary"
                >
                  Browse 10 Tech Careers
                </Link>
              </div>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-slate-200 dark:border-slate-800/80 bg-slate-50 dark:bg-[#090D16]">
        <div className="max-w-7xl mx-auto px-6 py-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-500 dark:text-slate-400">
          <div className="flex items-center gap-3">
            <span className="font-display font-semibold text-slate-900 dark:text-slate-50">DEVORA</span>
            <span aria-hidden="true">·</span>
            <span>Career-to-Project Intelligence for Students</span>
          </div>
          <div className="flex items-center gap-6">
            <Link to="/careers" className="hover:text-slate-900 dark:hover:text-slate-100 transition-colors">
              Careers
            </Link>
            <Link to="/login" className="hover:text-slate-900 dark:hover:text-slate-100 transition-colors">
              Login
            </Link>
            <Link to="/register" className="hover:text-slate-900 dark:hover:text-slate-100 transition-colors">
              Register
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
