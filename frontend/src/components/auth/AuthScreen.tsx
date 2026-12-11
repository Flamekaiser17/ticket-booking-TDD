import { useState, type FormEvent } from 'react';
import {
  AlertCircle,
  ArrowRight,
  Calendar,
  Eye,
  EyeOff,
  Loader2,
  MapPin,
  ShieldCheck,
  Sparkles,
  Ticket,
} from 'lucide-react';
import { ApiError } from '../../api/client';
import { useAuth } from '../../context/AuthContext';

type AuthMode = 'login' | 'register';

/**
 * Editorial split-screen authentication page with Sign In and Create Account views.
 */
export function AuthScreen() {
  const { login, register } = useAuth();
  const [mode, setMode] = useState<AuthMode>('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const switchMode = (nextMode: AuthMode) => {
    setMode(nextMode);
    setError(null);
  };

  const validateForm = (): string | null => {
    if (mode === 'register' && name.trim().length === 0) {
      return 'Please enter your full name.';
    }
    const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailPattern.test(email.trim())) {
      return 'Please enter a valid email address.';
    }
    if (mode === 'register' && password.length < 6) {
      return 'Password must be at least 6 characters.';
    }
    if (mode === 'login' && password.length === 0) {
      return 'Please enter your password.';
    }
    return null;
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);

    const validationError = validateForm();
    if (validationError) {
      setError(validationError);
      return;
    }

    setSubmitting(true);
    try {
      if (mode === 'login') {
        await login({ email: email.trim(), password });
      } else {
        await register({ name: name.trim(), email: email.trim(), password });
      }
    } catch (err) {
      if (err instanceof ApiError) {
        setError(err.message);
      } else {
        setError('Something went wrong. Please try again.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#FAF9F6] text-[#111318] grid grid-cols-1 lg:grid-cols-12">
      {/* Editorial Box-Office Showcase Panel */}
      <aside className="hidden lg:flex lg:col-span-6 xl:col-span-7 bg-[#111318] text-[#FAF9F6] p-12 xl:p-16 flex-col justify-between relative overflow-hidden">
        <div
          aria-hidden="true"
          className="absolute inset-0 opacity-[0.07]"
          style={{
            backgroundImage:
              'radial-gradient(circle at 1px 1px, #FAF9F6 1px, transparent 0)',
            backgroundSize: '28px 28px',
          }}
        />

        <div className="relative z-10">
          <div className="inline-flex items-center gap-2.5 px-3.5 py-1.5 rounded-full border border-white/15 bg-white/5">
            <Ticket className="w-4 h-4 text-[#FF4D2D]" />
            <span className="font-mono text-xs tracking-[0.18em] uppercase text-[#FAF9F6]">
              StagePass Box Office
            </span>
          </div>

          <h1 className="mt-10 text-4xl xl:text-5xl font-extrabold tracking-tight leading-[1.08] max-w-xl">
            Front-row access, printed in real time.
          </h1>
          <p className="mt-5 text-base text-[#B6BAC3] max-w-lg leading-relaxed">
            Discover curated concerts, theatre premieres, conferences, and championship
            fixtures. Reserve verified seats instantly with transparent pricing.
          </p>
        </div>

        {/* Sample Editorial Ticket Pass */}
        <div className="relative z-10 my-10 max-w-md">
          <div className="bg-[#FAF9F6] text-[#111318] rounded-2xl border border-[#E6E3DC] shadow-2xl overflow-hidden">
            <div className="p-6">
              <div className="flex items-center justify-between gap-3">
                <span className="font-mono text-[11px] font-semibold tracking-wider uppercase px-2.5 py-1 rounded-md bg-[#111318] text-[#FAF9F6]">
                  EVT-NCPA-042
                </span>
                <span className="font-mono text-[11px] font-semibold uppercase tracking-wider px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
                  42 Seats Left
                </span>
              </div>

              <p className="mt-4 font-mono text-[11px] uppercase tracking-[0.15em] text-[#FF4D2D] font-semibold">
                Concert • Live Premiere
              </p>
              <h2 className="mt-1 text-xl font-bold tracking-tight">
                Midnight Philharmonic Gala
              </h2>

              <div className="mt-4 space-y-1.5 text-xs text-[#555B66]">
                <div className="flex items-center gap-2">
                  <Calendar className="w-3.5 h-3.5 text-[#111318]" />
                  <span className="font-mono">SAT, 19 DEC • 19:30 IST</span>
                </div>
                <div className="flex items-center gap-2">
                  <MapPin className="w-3.5 h-3.5 text-[#111318]" />
                  <span>Jamshed Bhabha Theatre, Mumbai</span>
                </div>
              </div>
            </div>

            <div className="px-6 py-4 bg-[#F5F3EE] border-t border-dashed border-[#D6D1C7] flex items-center justify-between">
              <div>
                <span className="block font-mono text-[10px] uppercase tracking-widest text-[#6B7280]">
                  Admit One
                </span>
                <span className="font-mono text-lg font-bold text-[#111318]">₹1,850</span>
              </div>
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold px-3.5 py-2 rounded-lg bg-[#FF4D2D] text-white">
                Instant Issue
                <ArrowRight className="w-3.5 h-3.5" />
              </span>
            </div>
          </div>
        </div>

        <div className="relative z-10 grid grid-cols-3 gap-6 pt-6 border-t border-white/10 text-xs">
          <div className="flex items-start gap-2.5">
            <ShieldCheck className="w-4 h-4 text-[#FF4D2D] shrink-0 mt-0.5" />
            <div>
              <p className="font-semibold text-white">Atomic Seat Lock</p>
              <p className="text-[#9CA3AF] mt-0.5">Zero overselling guarantee</p>
            </div>
          </div>
          <div className="flex items-start gap-2.5">
            <Sparkles className="w-4 h-4 text-[#FF4D2D] shrink-0 mt-0.5" />
            <div>
              <p className="font-semibold text-white">Price Snapshot</p>
              <p className="text-[#9CA3AF] mt-0.5">Locked at booking time</p>
            </div>
          </div>
          <div className="flex items-start gap-2.5">
            <Ticket className="w-4 h-4 text-[#FF4D2D] shrink-0 mt-0.5" />
            <div>
              <p className="font-semibold text-white">Instant Refund</p>
              <p className="text-[#9CA3AF] mt-0.5">Cancel anytime pre-show</p>
            </div>
          </div>
        </div>
      </aside>

      {/* Authentication Form Panel */}
      <section className="lg:col-span-6 xl:col-span-5 flex flex-col justify-center px-6 py-10 sm:px-12 lg:px-14">
        <div className="w-full max-w-md mx-auto">
          {/* Mobile Brand Header */}
          <div className="flex items-center gap-2.5 mb-8 lg:hidden">
            <div className="w-9 h-9 rounded-xl bg-[#111318] text-[#FAF9F6] flex items-center justify-center">
              <Ticket className="w-4 h-4 text-[#FF4D2D]" />
            </div>
            <div>
              <span className="font-bold text-lg tracking-tight block leading-none">
                StagePass
              </span>
              <span className="font-mono text-[10px] uppercase tracking-[0.16em] text-[#6B7280]">
                Editorial Box Office
              </span>
            </div>
          </div>

          <div className="bg-white border border-[#E6E3DC] rounded-2xl p-7 sm:p-8 shadow-xs">
            {/* Mode Switcher */}
            <div
              role="tablist"
              aria-label="Authentication mode"
              className="grid grid-cols-2 p-1 rounded-xl bg-[#F4F2EC] border border-[#E6E3DC]"
            >
              <button
                type="button"
                role="tab"
                aria-selected={mode === 'login'}
                onClick={() => switchMode('login')}
                className={`py-2.5 text-sm font-semibold rounded-lg transition-colors cursor-pointer ${
                  mode === 'login'
                    ? 'bg-white text-[#111318] shadow-xs border border-[#E6E3DC]'
                    : 'text-[#5C626E] hover:text-[#111318]'
                }`}
              >
                Sign In
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={mode === 'register'}
                onClick={() => switchMode('register')}
                className={`py-2.5 text-sm font-semibold rounded-lg transition-colors cursor-pointer ${
                  mode === 'register'
                    ? 'bg-white text-[#111318] shadow-xs border border-[#E6E3DC]'
                    : 'text-[#5C626E] hover:text-[#111318]'
                }`}
              >
                Create Account
              </button>
            </div>

            <div className="mt-6">
              <h2 className="text-2xl font-bold tracking-tight text-[#111318]">
                {mode === 'login' ? 'Welcome back' : 'Claim your pass'}
              </h2>
              <p className="mt-1 text-sm text-[#5C626E]">
                {mode === 'login'
                  ? 'Sign in to explore upcoming shows and manage your tickets.'
                  : 'Create a StagePass account to reserve seats in seconds.'}
              </p>
            </div>

            {error && (
              <div
                role="alert"
                className="mt-5 flex items-start gap-2.5 rounded-xl border border-red-200 bg-red-50 px-3.5 py-3 text-sm text-red-800"
              >
                <AlertCircle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
                <span>{error}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} noValidate className="mt-6 space-y-4">
              {mode === 'register' && (
                <div>
                  <label
                    htmlFor="auth-name"
                    className="block text-xs font-semibold uppercase tracking-wider text-[#4B5563] mb-1.5"
                  >
                    Full Name
                  </label>
                  <input
                    id="auth-name"
                    type="text"
                    autoComplete="name"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Aarav Mehta"
                    className="w-full rounded-xl border border-[#E6E3DC] bg-[#FAF9F6] px-3.5 py-2.5 text-sm text-[#111318] placeholder:text-[#9CA3AF] focus:outline-none focus:border-[#111318] focus:bg-white transition-colors"
                  />
                </div>
              )}

              <div>
                <label
                  htmlFor="auth-email"
                  className="block text-xs font-semibold uppercase tracking-wider text-[#4B5563] mb-1.5"
                >
                  Email Address
                </label>
                <input
                  id="auth-email"
                  type="email"
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="w-full rounded-xl border border-[#E6E3DC] bg-[#FAF9F6] px-3.5 py-2.5 text-sm text-[#111318] placeholder:text-[#9CA3AF] focus:outline-none focus:border-[#111318] focus:bg-white transition-colors"
                />
              </div>

              <div>
                <label
                  htmlFor="auth-password"
                  className="block text-xs font-semibold uppercase tracking-wider text-[#4B5563] mb-1.5"
                >
                  Password
                </label>
                <div className="relative">
                  <input
                    id="auth-password"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder={
                      mode === 'register' ? 'Minimum 6 characters' : 'Enter your password'
                    }
                    className="w-full rounded-xl border border-[#E6E3DC] bg-[#FAF9F6] pl-3.5 pr-10 py-2.5 text-sm text-[#111318] placeholder:text-[#9CA3AF] focus:outline-none focus:border-[#111318] focus:bg-white transition-colors"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-[#6B7280] hover:text-[#111318] cursor-pointer"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="mt-2 w-full inline-flex items-center justify-center gap-2 rounded-xl bg-[#FF4D2D] hover:bg-[#E63E20] disabled:opacity-60 disabled:cursor-not-allowed text-white font-semibold text-sm py-3 px-4 transition-colors cursor-pointer"
              >
                {submitting ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>{mode === 'login' ? 'Signing in...' : 'Creating account...'}</span>
                  </>
                ) : (
                  <>
                    <span>{mode === 'login' ? 'Sign In to StagePass' : 'Create Account'}</span>
                    <ArrowRight className="w-4 h-4" />
                  </>
                )}
              </button>
            </form>
          </div>
        </div>
      </section>
    </div>
  );
}
