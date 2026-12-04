import { useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { useCustomerAuth } from '../context/CustomerAuthContext';
import { extractErrorMessage, extractFieldErrors } from '@/core/network';
import { GoogleAuthButton } from '../components/GoogleAuthButton';

export function RegisterPage() {
  const { customer, isLoadingCustomer, registerCustomer } = useCustomerAuth();
  const navigate = useNavigate();

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  if (!isLoadingCustomer && customer) {
    return <Navigate to="/account" replace />;
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    setFieldErrors({});
    setSubmitting(true);

    try {
      await registerCustomer({
        full_name: fullName,
        email,
        password,
      });
      navigate('/account', { replace: true });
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
    <div className="max-w-[1360px] mx-auto px-5 sm:px-8 lg:px-12 py-16 sm:py-24">
      <div className="max-w-[420px] mx-auto">
        <p className="text-[10px] uppercase tracking-[0.16em] text-[#73706A] font-medium mb-2.5">
          Account / Create account
        </p>
        <h1 className="text-[34px] sm:text-[40px] font-semibold tracking-[-0.03em] leading-[1.06] text-[#141414]">
          Join VAYRO.
        </h1>
        <p className="text-[13px] text-[#73706A] mt-2.5 leading-relaxed">
          Create your account for faster checkout, order tracking, and early access to new edits.
        </p>

        {formError && (
          <div
            role="alert"
            className="mt-6 border border-[#141414] bg-[#E8E5DE] px-4 py-3 text-[12px] text-[#141414]"
          >
            {formError}
          </div>
        )}

        <form onSubmit={handleSubmit} noValidate className="mt-8 space-y-5">
          <div>
            <label
              htmlFor="register-full-name"
              className="block text-[11px] uppercase tracking-[0.12em] font-medium text-[#141414] mb-2"
            >
              Full name
            </label>
            <input
              id="register-full-name"
              type="text"
              autoComplete="name"
              required
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder="Nadia Hassan"
              className={`w-full h-12 px-3.5 bg-transparent border text-[13px] text-[#141414] placeholder:text-[#73706A]/70 focus:outline-none transition-colors ${
                fieldErrors.full_name
                  ? 'border-[#991B1B]'
                  : 'border-[#D8D4CC] focus:border-[#141414]'
              }`}
            />
            {fieldErrors.full_name && (
              <p className="mt-1.5 text-[11px] text-[#991B1B]">{fieldErrors.full_name}</p>
            )}
          </div>

          <div>
            <label
              htmlFor="register-email"
              className="block text-[11px] uppercase tracking-[0.12em] font-medium text-[#141414] mb-2"
            >
              Email
            </label>
            <input
              id="register-email"
              type="email"
              autoComplete="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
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
              htmlFor="register-password"
              className="block text-[11px] uppercase tracking-[0.12em] font-medium text-[#141414] mb-2"
            >
              Password
            </label>
            <input
              id="register-password"
              type="password"
              autoComplete="new-password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="At least 8 characters"
              className={`w-full h-12 px-3.5 bg-transparent border text-[13px] text-[#141414] placeholder:text-[#73706A]/70 focus:outline-none transition-colors ${
                fieldErrors.password
                  ? 'border-[#991B1B]'
                  : 'border-[#D8D4CC] focus:border-[#141414]'
              }`}
            />
            {fieldErrors.password ? (
              <p className="mt-1.5 text-[11px] text-[#991B1B]">{fieldErrors.password}</p>
            ) : (
              <p className="mt-1.5 text-[11px] text-[#73706A]">
                Minimum 8 characters. Protected with Argon2id.
              </p>
            )}
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full h-12 px-5 bg-[#141414] hover:bg-[#262626] disabled:opacity-60 text-[#F5F3EE] text-[12px] font-medium tracking-[0.02em] flex items-center justify-between transition-colors cursor-pointer"
          >
            <span>{submitting ? 'Creating account…' : 'Create account'}</span>
            <ArrowRight className="w-4 h-4" strokeWidth={1.6} />
          </button>
        </form>

        <GoogleAuthButton />

        <div className="mt-8 pt-6 border-t border-[#E2DFD8] flex items-center justify-between text-[12px]">
          <span className="text-[#73706A]">Already have an account?</span>
          <Link
            to="/login"
            className="inline-flex items-center gap-1.5 font-medium text-[#141414] hover:opacity-70 transition-opacity"
          >
            <span>Sign in</span>
            <ArrowRight className="w-3.5 h-3.5" strokeWidth={1.6} />
          </Link>
        </div>
      </div>
    </div>
  );
}
