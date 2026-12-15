import { useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { AlertCircle, Loader2 } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export function AuthCallbackPage() {
  const [searchParams] = useSearchParams();
  const { completeOAuthLogin } = useAuth();
  const navigate = useNavigate();
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const accessToken = searchParams.get('accessToken');
    const refreshToken = searchParams.get('refreshToken');

    if (!accessToken || !refreshToken) {
      setError('Не отримано токени авторизації від Google.');
      return;
    }

    completeOAuthLogin(accessToken, refreshToken)
      .then(() => {
        navigate('/', { replace: true });
      })
      .catch(() => {
        setError('Не вдалося завершити вхід через Google.');
      });
  }, [searchParams, completeOAuthLogin, navigate]);

  if (error) {
    return (
      <div className="flex min-h-[calc(100vh-4rem)] items-center justify-center px-4">
        <div className="max-w-sm rounded-2xl border border-rose-500/30 bg-slate-900 p-6 text-center">
          <AlertCircle className="mx-auto h-8 w-8 text-rose-400" />
          <p className="mt-3 text-sm text-rose-200">{error}</p>
          <Link
            to="/login"
            className="mt-4 inline-block rounded-xl bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-500"
          >
            Повернутися до входу
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="flex min-h-[calc(100vh-4rem)] flex-col items-center justify-center gap-3">
      <Loader2 className="h-8 w-8 animate-spin text-indigo-400" />
      <p className="text-sm text-slate-400">Завершення входу через Google…</p>
    </div>
  );
}
