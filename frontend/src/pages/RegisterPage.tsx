import { useEffect, useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import { useToast } from '../hooks/useToast';
import { getErrorMessage } from '../services/client';

export function RegisterPage() {
  const { register, user, isLoading } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (user && !isLoading) navigate('/', { replace: true });
  }, [user, isLoading, navigate]);

  const handleSubmit = async (formEvent: FormEvent) => {
    formEvent.preventDefault();
    if (name.trim().length < 2) return setError('Please enter your full name.');
    if (!email.includes('@')) return setError('Please enter a valid email address.');
    if (password.length < 8) return setError('Password must be at least 8 characters long.');
    if (password !== confirmPassword) return setError('Passwords do not match.');

    setSubmitting(true);
    setError(null);
    try {
      await register(name.trim(), email.trim(), password);
      showToast('Account created — happy booking!', 'success');
    } catch (registerError) {
      setError(getErrorMessage(registerError));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto w-full max-w-md animate-fade-up">
      <div className="card p-7">
        <h1 className="text-2xl font-extrabold text-white">Create your account</h1>
        <p className="mt-1 text-sm text-slate-400">It takes less than a minute.</p>

        <form onSubmit={handleSubmit} className="mt-6 space-y-4" noValidate>
          <div>
            <label htmlFor="register-name" className="label">
              Full name
            </label>
            <input
              id="register-name"
              className="input"
              placeholder="Jane Doe"
              autoComplete="name"
              value={name}
              onChange={(inputEvent) => setName(inputEvent.target.value)}
              required
            />
          </div>

          <div>
            <label htmlFor="register-email" className="label">
              Email
            </label>
            <input
              id="register-email"
              type="email"
              autoComplete="email"
              className="input"
              placeholder="you@example.com"
              value={email}
              onChange={(inputEvent) => setEmail(inputEvent.target.value)}
              required
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="register-password" className="label">
                Password
              </label>
              <input
                id="register-password"
                type="password"
                autoComplete="new-password"
                className="input"
                placeholder="Min. 8 characters"
                value={password}
                onChange={(inputEvent) => setPassword(inputEvent.target.value)}
                required
              />
            </div>
            <div>
              <label htmlFor="register-confirm" className="label">
                Confirm password
              </label>
              <input
                id="register-confirm"
                type="password"
                autoComplete="new-password"
                className="input"
                placeholder="Repeat password"
                value={confirmPassword}
                onChange={(inputEvent) => setConfirmPassword(inputEvent.target.value)}
                required
              />
            </div>
          </div>

          {error && (
            <p role="alert" className="rounded-lg border border-rose-400/30 bg-rose-500/10 px-3 py-2 text-sm text-rose-200">
              {error}
            </p>
          )}

          <button type="submit" className="btn-primary w-full" disabled={submitting}>
            {submitting ? 'Creating account…' : 'Create account'}
          </button>
        </form>

        <p className="mt-6 text-center text-sm text-slate-400">
          Already registered?{' '}
          <Link to="/login" className="font-semibold text-indigo-300 hover:text-indigo-200">
            Sign in
          </Link>
        </p>
      </div>
    </div>
  );
}
