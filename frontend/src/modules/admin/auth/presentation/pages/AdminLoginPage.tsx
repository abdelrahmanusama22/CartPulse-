import { useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { ArrowLeft, ArrowRight, ShieldCheck } from 'lucide-react';
import { useStaffAuth } from '../context/StaffAuthContext';
import { extractErrorMessage, extractFieldErrors } from '@/core/network';

export function AdminLoginPage() {
  const { staff, isLoadingStaff, loginStaff } = useStaffAuth();
  const navigate = useNavigate();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  if (!isLoadingStaff && staff) {
    return <Navigate to="/admin" replace />;
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    setFieldErrors({});
    setSubmitting(true);

    try {
      await loginStaff({ email, password });
      navigate('/admin', { replace: true });
    } catch (err) {
      const fields = extractFieldErrors(err);
      if (Object.keys(fields).length > 0) {
        setFieldErrors(fields);
      } else {
        setFormError(extractErrorMessage(err));
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#F5F3EE] text-[#141414]">
      {/* Minimal Staff Portal Top Bar */}
      <header className="h-16 border-b border-[#E2DFD8] px-6 sm:px-10 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <span className="inline-flex items-start font-bold text-[19px] tracking-[-0.04em] leading-none">
            <span>VAYRO</span>
            <span className="text-[8px] font-medium ml-0.5 mt-0.5 leading-none">&reg;</span>
          </span>
          <span className="h-4 w-px bg-[#D8D4CC]" />
          <span className="text-[10px] uppercase tracking-[0.16em] text-[#73706A] font-medium">
            Staff portal
          </span>
        </div>

        <Link
          to="/"
          className="inline-flex items-center gap-1.5 text-[11px] text-[#73706A] hover:text-[#141414] transition-colors"
        >
          <ArrowLeft className="w-3.5 h-3.5" strokeWidth={1.6} />
          <span>Storefront</span>
        </Link>
      </header>

      {/* Centered High-Contrast Login Panel */}
      <main className="flex-1 flex items-center justify-center px-5 py-12">
        <div className="w-full max-w-[420px] border border-[#E2DFD8] bg-[#F5F3EE] p-8 sm:p-10">
          <div className="flex items-center gap-2 text-[10px] uppercase tracking-[0.16em] text-[#73706A] font-medium mb-3">
            <ShieldCheck className="w-3.5 h-3.5 text-[#141414]" strokeWidth={1.6} />
            <span>VAYRO&reg; / Staff portal</span>
          </div>

          <h1 className="text-[28px] sm:text-[32px] font-semibold tracking-[-0.03em] leading-[1.08] text-[#141414]">
            Staff sign in.
          </h1>
          <p className="text-[12.5px] text-[#73706A] mt-2 leading-relaxed">
            Authorized store team only. Sessions are isolated from customer storefront accounts.
          </p>

          {formError && (
            <div
              role="alert"
              className="mt-6 border border-[#141414] bg-[#E8E5DE] px-4 py-3 text-[12px] text-[#141414]"
            >
              {formError}
            </div>
          )}

          <form onSubmit={handleSubmit} noValidate className="mt-7 space-y-5">
            <div>
              <label
                htmlFor="admin-email"
                className="block text-[10px] uppercase tracking-[0.14em] font-medium text-[#141414] mb-2"
              >
                Staff email
              </label>
              <input
                id="admin-email"
                type="email"
                autoComplete="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="admin@vayro.local"
                className={`w-full h-12 px-3.5 bg-transparent border text-[13px] text-[#141414] placeholder:text-[#73706A]/70 focus:outline-none transition-colors ${
                  fieldErrors.email
                    ? 'border-[#991B1B]'
                    : 'border-[#D8D4CC] focus:border-[#141414]'
                }`}
              />
              {fieldErrors.email && (
                <p className="mt-1.5 text-[11px] text-[#991B1B]">{fieldErrors.email}</p>
              )}
            </div>

            <div>
              <label
                htmlFor="admin-password"
                className="block text-[10px] uppercase tracking-[0.14em] font-medium text-[#141414] mb-2"
              >
                Password
              </label>
              <input
                id="admin-password"
                type="password"
                autoComplete="current-password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter staff password"
                className={`w-full h-12 px-3.5 bg-transparent border text-[13px] text-[#141414] placeholder:text-[#73706A]/70 focus:outline-none transition-colors ${
                  fieldErrors.password
                    ? 'border-[#991B1B]'
                    : 'border-[#D8D4CC] focus:border-[#141414]'
                }`}
              />
              {fieldErrors.password && (
                <p className="mt-1.5 text-[11px] text-[#991B1B]">{fieldErrors.password}</p>
              )}
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full h-12 px-5 bg-[#141414] hover:bg-[#262626] disabled:opacity-60 text-[#F5F3EE] text-[12px] font-medium tracking-[0.02em] flex items-center justify-between transition-colors cursor-pointer"
            >
              <span>{submitting ? 'Signing in…' : 'Sign in to dashboard'}</span>
              <ArrowRight className="w-4 h-4" strokeWidth={1.6} />
            </button>
          </form>
        </div>
      </main>

      <footer className="py-5 px-6 text-center text-[10px] uppercase tracking-[0.14em] text-[#73706A] border-t border-[#E2DFD8]">
        VAYRO Operations &middot; Protected by Argon2id &amp; CSRF Session Controls
      </footer>
    </div>
  );
}
