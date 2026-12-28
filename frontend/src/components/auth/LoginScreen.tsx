import { useState, type FormEvent } from "react";

import { BrandMark } from "@/components/ui/BrandMark";
import { AuthApiError, login } from "@/lib/authApi";
import type { Session } from "@/lib/auth";

interface LoginScreenProps {
  expired?: boolean;
  onLoggedIn: (session: Session) => void;
}

/** Login único para las tres sucursales y el administrador. */
export function LoginScreen({ expired = false, onLoggedIn }: LoginScreenProps) {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy || !username.trim() || !password) return;
    setBusy(true);
    setError(null);
    try {
      const session = await login(username, password);
      onLoggedIn(session);
    } catch (cause: unknown) {
      setError(
        cause instanceof AuthApiError
          ? cause.message
          : "No se pudo iniciar sesión. Revisa tu conexión e intenta de nuevo.",
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="grid min-h-dvh place-items-center bg-cream-50 px-4 py-8">
      <form
        onSubmit={handleSubmit}
        className="w-full max-w-sm space-y-4 rounded-2xl border border-stone-200 bg-white p-6 shadow-sm"
      >
        <div className="flex items-center gap-3">
          <span className="grid size-14 shrink-0 place-items-center rounded-full bg-accent-300">
            <BrandMark className="size-12" />
          </span>
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.18em] text-brand-700">
              Pollería
            </p>
            <h1 className="text-2xl font-black leading-none tracking-tight text-brand-700">
              El Wero
            </h1>
          </div>
        </div>

        <div>
          <h2 className="text-lg font-black text-stone-900">Iniciar sesión</h2>
          <p className="mt-1 text-sm text-stone-600">
            Cada sucursal usa su propio usuario. El administrador consulta las tres y edita
            precios.
          </p>
        </div>

        {expired ? (
          <p role="status" className="rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-900">
            Tu sesión venció. Tus ventas y pendientes siguen guardados; inicia sesión de nuevo
            para sincronizar.
          </p>
        ) : null}

        <label className="block text-sm font-semibold text-stone-700">
          Usuario
          <input
            type="text"
            name="username"
            autoFocus
            autoCapitalize="none"
            autoCorrect="off"
            autoComplete="username"
            value={username}
            onChange={(event) => setUsername(event.target.value)}
            className="mt-1 h-12 w-full rounded-lg border border-stone-300 bg-white px-3 text-base"
          />
        </label>

        <label className="block text-sm font-semibold text-stone-700">
          Contraseña
          <input
            type="password"
            name="password"
            autoComplete="current-password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            className="mt-1 h-12 w-full rounded-lg border border-stone-300 bg-white px-3 text-base"
          />
        </label>

        {error ? (
          <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-800">
            {error}
          </p>
        ) : null}

        <button
          type="submit"
          disabled={busy || !username.trim() || !password}
          className="min-h-12 w-full rounded-lg bg-brand-600 px-4 font-bold text-white disabled:opacity-60"
        >
          {busy ? "Entrando…" : "Entrar"}
        </button>
      </form>
    </main>
  );
}
