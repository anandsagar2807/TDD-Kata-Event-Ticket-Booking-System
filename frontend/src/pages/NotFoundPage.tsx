import { Link } from 'react-router-dom';

export function NotFoundPage() {
  return (
    <div className="flex min-h-[50vh] flex-col items-center justify-center text-center animate-fade-up">
      <p className="text-6xl font-extrabold text-indigo-400">404</p>
      <h1 className="mt-2 text-2xl font-bold text-white">Page not found</h1>
      <p className="mt-2 text-sm text-slate-400">The page you were looking for doesn’t exist.</p>
      <Link to="/" className="btn-primary mt-6">
        Back to events
      </Link>
    </div>
  );
}
