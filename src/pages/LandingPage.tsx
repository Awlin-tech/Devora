import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Compass, Layers, Hammer, Award, CheckCircle2 } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export default function LandingPage() {
  const { user } = useAuth();
  const [heroImgFailed, setHeroImgFailed] = useState(false);
  const [blueprintImgFailed, setBlueprintImgFailed] = useState(false);

  return (
    <div className="min-h-screen bg-[#0B1020] text-[#F8FAFC] flex flex-col">
      {/* Strict 3-zone Top Bar Contract */}
      <header className="sticky top-0 z-30 bg-[#0B1020]/95 backdrop-blur-sm border-b border-slate-800/80">
        <div className="max-w-7xl mx-auto px-6 py-4 flex items-center justify-between gap-8">
          <Link
            to="/"
            className="font-display text-xl font-bold tracking-tight text-[#F8FAFC] whitespace-nowrap shrink-0"
          >
            DEVORA
          </Link>

          <nav aria-label="Primary navigation" className="hidden md:flex items-center gap-7 text-sm font-medium text-[#94A3B8]">
            <a href="#how-it-works" className="hover:text-[#F8FAFC] transition-colors whitespace-nowrap shrink-0">
              How It Works
            </a>
            <a href="#features" className="hover:text-[#F8FAFC] transition-colors whitespace-nowrap shrink-0">
              Core Features
            </a>
            <Link to="/careers" className="hover:text-[#F8FAFC] transition-colors whitespace-nowrap shrink-0">
              Explore Careers
            </Link>
            <Link to={user ? '/dashboard' : '/login'} className="hover:text-[#F8FAFC] transition-colors whitespace-nowrap shrink-0">
              {user ? 'Dashboard' : 'Login'}
            </Link>
          </nav>

          <div className="shrink-0">
            <Link
              to={user ? '/dashboard' : '/register'}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-semibold bg-[#22D3EE] text-[#0B1020] hover:bg-[#38BDF8] transition-colors whitespace-nowrap shrink-0"
            >
              <span>{user ? 'Open Workspace' : 'Get Started'}</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        </div>
      </header>

      <main className="flex-1">
        {/* Hero Section */}
        <section className="max-w-7xl mx-auto px-6 pt-12 pb-16 lg:pt-16 lg:pb-24">
          <div className="grid lg:grid-cols-12 gap-10 items-stretch">
            <div className="lg:col-span-6 flex flex-col justify-center">
              <p className="text-sm font-medium text-[#22D3EE] mb-4">
                Discover your path. Build your skills. Prove your potential.
              </p>
              <h1
                className="font-display font-bold tracking-tight text-[#F8FAFC] leading-[1.1] mb-6"
                style={{ fontSize: 'clamp(2.25rem, 4vw, 3.5rem)', textWrap: 'balance' }}
              >
                YOUR CAREER. YOUR ROADMAP. YOUR NEXT MOVE.
              </h1>
              <p className="text-base sm:text-lg text-[#94A3B8] leading-relaxed max-w-xl mb-8">
                Turn your career ambitions into personalised learning journeys, practical projects and demonstrable skills. Stop collecting scattered tutorials and build projects that prove what you know.
              </p>

              <div className="flex flex-wrap items-center gap-4">
                <Link
                  to={user ? '/dashboard' : '/register'}
                  className="inline-flex items-center gap-2 px-6 py-3 rounded-xl text-sm font-semibold bg-[#22D3EE] text-[#0B1020] hover:bg-[#38BDF8] transition-colors whitespace-nowrap shrink-0"
                >
                  <span>Get Started</span>
                  <ArrowRight className="w-4 h-4" />
                </Link>
                <Link
                  to="/careers"
                  className="inline-flex items-center gap-2 px-5 py-3 rounded-xl text-sm font-medium bg-[#151C30] text-[#F8FAFC] border border-slate-700 hover:border-slate-500 transition-colors whitespace-nowrap shrink-0"
                >
                  <span>Explore Careers</span>
                </Link>
                <Link
                  to={user ? '/dashboard' : '/login'}
                  className="inline-flex items-center px-3 py-3 text-sm font-medium text-[#94A3B8] hover:text-[#F8FAFC] transition-colors whitespace-nowrap shrink-0"
                >
                  {user ? 'Go to Dashboard' : 'Login'}
                </Link>
              </div>
            </div>

            <div className="lg:col-span-6">
              <div className="h-full min-h-[280px] rounded-2xl overflow-hidden border border-slate-800 bg-[#151C30] relative">
                {!heroImgFailed ? (
                  <img
                    src="/src/assets/images/devora_hero_studio_1795935507846.jpg"
                    alt="Software engineering workspace with architectural diagrams and code"
                    referrerPolicy="no-referrer"
                    onError={() => setHeroImgFailed(true)}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="w-full h-full p-8 flex flex-col justify-between bg-gradient-to-br from-[#151C30] to-[#0B1020]">
                    <Compass className="w-10 h-10 text-[#22D3EE]" />
                    <div>
                      <p className="font-display text-xl font-semibold text-[#F8FAFC]">
                        Career-to-Project Intelligence
                      </p>
                      <p className="text-sm text-[#94A3B8] mt-1">
                        Assess skills, close gaps, build real projects, and publish verified work.
                      </p>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Grounded Workflow Summary Strip */}
          <div className="mt-12 grid grid-cols-2 lg:grid-cols-4 gap-4 border-t border-slate-800/80 pt-8">
            <div className="px-2">
              <p className="font-mono-tabular text-2xl font-semibold text-[#F8FAFC]">10</p>
              <p className="text-sm text-[#94A3B8] mt-1">Technology career paths with skill maps</p>
            </div>
            <div className="px-2">
              <p className="font-mono-tabular text-2xl font-semibold text-[#F8FAFC]">7</p>
              <p className="text-sm text-[#94A3B8] mt-1">Technical assessment domains</p>
            </div>
            <div className="px-2">
              <p className="font-mono-tabular text-2xl font-semibold text-[#F8FAFC]">12+</p>
              <p className="text-sm text-[#94A3B8] mt-1">Guided project workspaces with checklists</p>
            </div>
            <div className="px-2">
              <p className="font-mono-tabular text-2xl font-semibold text-[#F8FAFC]">1</p>
              <p className="text-sm text-[#94A3B8] mt-1">Unified journey from confusion to portfolio</p>
            </div>
          </div>
        </section>

        {/* How Devora Works */}
        <section id="how-it-works" className="border-t border-slate-800/80 bg-[#0D1326]">
          <div className="max-w-7xl mx-auto px-6 py-16 lg:py-20">
            <div className="max-w-2xl mb-12">
              <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#F8FAFC] mb-3">
                How Devora Works
              </h2>
              <p className="text-[#94A3B8] text-base leading-relaxed">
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
                  className="rounded-xl bg-[#151C30] border border-slate-800 p-6 flex flex-col justify-between"
                >
                  <div>
                    <h3 className="font-display text-base font-semibold text-[#F8FAFC] mb-2">
                      {item.step}
                    </h3>
                    <p className="text-sm text-[#94A3B8] leading-relaxed">{item.desc}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Core Features & Career-to-Project Intelligence */}
        <section id="features" className="max-w-7xl mx-auto px-6 py-16 lg:py-20">
          <div className="grid lg:grid-cols-12 gap-8 items-stretch">
            <div className="lg:col-span-5 rounded-2xl overflow-hidden border border-slate-800 bg-[#151C30] min-h-[260px]">
              {!blueprintImgFailed ? (
                <img
                  src="/src/assets/images/devora_career_blueprint_1795935508120.jpg"
                  alt="Isometric schematic of interconnected learning modules and career pathways"
                  referrerPolicy="no-referrer"
                  onError={() => setBlueprintImgFailed(true)}
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="w-full h-full p-8 flex items-center justify-center bg-[#151C30]">
                  <Layers className="w-12 h-12 text-[#3B82F6]" />
                </div>
              )}
            </div>

            <div className="lg:col-span-7 grid sm:grid-cols-2 gap-5">
              <div className="rounded-xl bg-[#151C30] border border-slate-800 p-6">
                <Compass className="w-5 h-5 text-[#22D3EE] mb-3" />
                <h3 className="font-display text-base font-semibold text-[#F8FAFC] mb-2">
                  Career Explorer & Assessment
                </h3>
                <p className="text-sm text-[#94A3B8] leading-relaxed">
                  Explore 10 realistic technology roles and separate verified quiz scores from self-reported skills.
                </p>
              </div>

              <div className="rounded-xl bg-[#151C30] border border-slate-800 p-6">
                <Layers className="w-5 h-5 text-[#3B82F6] mb-3" />
                <h3 className="font-display text-base font-semibold text-[#F8FAFC] mb-2">
                  Structured Skill-Gap Engine
                </h3>
                <p className="text-sm text-[#94A3B8] leading-relaxed">
                  Understand why each missing skill matters, what priority it holds, and what to tackle first.
                </p>
              </div>

              <div className="rounded-xl bg-[#151C30] border border-slate-800 p-6">
                <Hammer className="w-5 h-5 text-[#8B5CF6] mb-3" />
                <h3 className="font-display text-base font-semibold text-[#F8FAFC] mb-2">
                  Signature "Build This" Workspaces
                </h3>
                <p className="text-sm text-[#94A3B8] leading-relaxed">
                  Turn recommended projects into step-by-step checklists with real progress calculations stored in the database.
                </p>
              </div>

              <div className="rounded-xl bg-[#151C30] border border-slate-800 p-6">
                <Award className="w-5 h-5 text-[#22D3EE] mb-3" />
                <h3 className="font-display text-base font-semibold text-[#F8FAFC] mb-2">
                  Portfolio & Progress Analytics
                </h3>
                <p className="text-sm text-[#94A3B8] leading-relaxed">
                  Showcase completed builds with GitHub links, challenges overcome, and transparent completion metrics.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* Why Devora */}
        <section className="border-t border-slate-800/80 bg-[#0D1326]">
          <div className="max-w-7xl mx-auto px-6 py-16 lg:py-20 grid lg:grid-cols-12 gap-10 items-center">
            <div className="lg:col-span-6">
              <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#F8FAFC] mb-4">
                Why Devora?
              </h2>
              <p className="text-[#94A3B8] leading-relaxed mb-6">
                Most students spend months watching disconnected courses without knowing if those topics match their target job or how to prove their competence. Devora closes the loop between career clarity and shipped software.
              </p>
              <ul className="space-y-3 text-sm text-[#F8FAFC]">
                {[
                  'Tailored to your degree, academic year, and weekly study hours',
                  'Transparent separation between AI-generated guidance and deterministic fallback',
                  'Single-click transition from skill gap to hands-on project build checklist',
                ].map((point) => (
                  <li key={point} className="flex items-start gap-3">
                    <CheckCircle2 className="w-4 h-4 text-[#22D3EE] shrink-0 mt-0.5" />
                    <span>{point}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="lg:col-span-6 rounded-2xl bg-[#151C30] border border-slate-800 p-8">
              <p className="text-xs font-medium text-[#22D3EE] mb-2">Ready to move beyond generic advice?</p>
              <h3 className="font-display text-2xl font-bold text-[#F8FAFC] mb-3">
                Map your next move in minutes
              </h3>
              <p className="text-sm text-[#94A3B8] leading-relaxed mb-6">
                Create your student account or sign in with the demo profile to explore your personalised career roadmap and launch your first project workspace.
              </p>
              <div className="flex flex-wrap items-center gap-4">
                <Link
                  to={user ? '/dashboard' : '/register'}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-semibold bg-[#22D3EE] text-[#0B1020] hover:bg-[#38BDF8] transition-colors whitespace-nowrap"
                >
                  <span>{user ? 'Open Dashboard' : 'Create Student Account'}</span>
                  <ArrowRight className="w-4 h-4" />
                </Link>
                <Link
                  to="/careers"
                  className="inline-flex items-center px-4 py-2.5 rounded-xl text-sm font-medium border border-slate-700 text-[#F8FAFC] hover:border-slate-500 transition-colors whitespace-nowrap"
                >
                  Browse 10 Tech Careers
                </Link>
              </div>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-slate-800/80 bg-[#0B1020]">
        <div className="max-w-7xl mx-auto px-6 py-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-[#94A3B8]">
          <div className="flex items-center gap-3">
            <span className="font-display font-semibold text-[#F8FAFC]">DEVORA</span>
            <span aria-hidden="true">·</span>
            <span>Career-to-Project Intelligence for Students</span>
          </div>
          <div className="flex items-center gap-6">
            <Link to="/careers" className="hover:text-[#F8FAFC] transition-colors">Careers</Link>
            <Link to="/login" className="hover:text-[#F8FAFC] transition-colors">Login</Link>
            <Link to="/register" className="hover:text-[#F8FAFC] transition-colors">Register</Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
