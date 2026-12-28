import {
  clearSession,
  getSession,
  saveSession,
  type BranchInfo,
  type Session,
  type SessionUser,
} from "@/lib/auth";

const DEFAULT_TIMEOUT_MS = 10_000;
const DEFAULT_BASE_URL = import.meta.env.VITE_API_URL ?? "http://localhost:8000";

export class AuthApiError extends Error {
  readonly status?: number;

  constructor(message: string, status?: number) {
    super(message);
    this.name = "AuthApiError";
    this.status = status;
  }
}

export interface AuthRequestOptions {
  baseUrl?: string;
  timeoutMs?: number;
  fetchImpl?: typeof fetch;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function parseBranch(value: unknown): BranchInfo | null {
  if (
    isRecord(value) &&
    typeof value.id === "string" &&
    typeof value.name === "string" &&
    typeof value.address === "string"
  ) {
    return { id: value.id, name: value.name, address: value.address };
  }
  return null;
}

function parseLoginBody(body: unknown): Session | null {
  if (
    !isRecord(body) ||
    typeof body.token !== "string" ||
    typeof body.expires_at !== "string" ||
    !isRecord(body.user)
  ) {
    return null;
  }
  const rawUser = body.user;
  if (
    typeof rawUser.username !== "string" ||
    (rawUser.role !== "branch" && rawUser.role !== "admin")
  ) {
    return null;
  }
  const branch = parseBranch(rawUser.branch);
  const user: SessionUser = {
    username: rawUser.username,
    role: rawUser.role,
    branchId: typeof rawUser.branch_id === "string" ? rawUser.branch_id : null,
    branch,
  };
  if (user.role === "branch" && (!branch || !user.branchId)) return null;
  return { token: body.token, expiresAt: body.expires_at, user };
}

/** Autentica usuario y contraseña; guarda la sesión local solo si el contrato es válido. */
export async function login(
  username: string,
  password: string,
  options: AuthRequestOptions = {},
): Promise<Session> {
  const {
    baseUrl = DEFAULT_BASE_URL,
    timeoutMs = DEFAULT_TIMEOUT_MS,
    fetchImpl = fetch,
  } = options;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    let response: Response;
    try {
      response = await fetchImpl(`${baseUrl.replace(/\/+$/, "")}/auth/login`, {
        method: "POST",
        signal: controller.signal,
        headers: { Accept: "application/json", "Content-Type": "application/json" },
        body: JSON.stringify({ username, password }),
      });
    } catch {
      throw new AuthApiError(
        controller.signal.aborted
          ? `La API no respondió en ${timeoutMs / 1000} s`
          : "No se pudo contactar la API. Revisa tu conexión.",
      );
    }
    if (response.status === 401) {
      throw new AuthApiError("Usuario o contraseña incorrectos.", 401);
    }
    if (response.status === 429) {
      throw new AuthApiError("Demasiados intentos. Espera unos minutos.", 429);
    }
    if (!response.ok) {
      throw new AuthApiError(`La API respondió ${response.status}`, response.status);
    }
    let body: unknown;
    try {
      body = await response.json();
    } catch {
      throw new AuthApiError("La API devolvió una respuesta inválida.");
    }
    const session = parseLoginBody(body);
    if (!session) throw new AuthApiError("La API devolvió una sesión inválida.");
    saveSession(session);
    return session;
  } finally {
    clearTimeout(timer);
  }
}

/** Cierra sesión en el servidor si se puede; siempre limpia el token local. */
export async function logout(options: AuthRequestOptions = {}): Promise<void> {
  const session = getSession();
  const {
    baseUrl = DEFAULT_BASE_URL,
    timeoutMs = 5_000,
    fetchImpl = fetch,
  } = options;
  try {
    if (session) {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), timeoutMs);
      try {
        await fetchImpl(`${baseUrl.replace(/\/+$/, "")}/auth/logout`, {
          method: "POST",
          signal: controller.signal,
          headers: {
            Accept: "application/json",
            Authorization: `Bearer ${session.token}`,
          },
        });
      } catch {
        // Sin red la sesión local se limpia igual; los datos quedan intactos.
      } finally {
        clearTimeout(timer);
      }
    }
  } finally {
    clearSession();
  }
}
