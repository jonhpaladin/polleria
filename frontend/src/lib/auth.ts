export type UserRole = "branch" | "admin";

export interface BranchInfo {
  id: string;
  name: string;
  address: string;
}

export interface SessionUser {
  username: string;
  role: UserRole;
  branchId: string | null;
  branch: BranchInfo | null;
}

export interface Session {
  token: string;
  expiresAt: string;
  user: SessionUser;
}

export const SESSION_STORAGE_KEY = "polleria.session";
export const AUTH_REQUIRED_EVENT = "polleria:auth-required";

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function parseSession(raw: unknown): Session | null {
  if (!isRecord(raw) || typeof raw.token !== "string" || typeof raw.expiresAt !== "string") {
    return null;
  }
  if (!isRecord(raw.user)) return null;
  const user = raw.user;
  if (typeof user.username !== "string") return null;
  if (user.role !== "branch" && user.role !== "admin") return null;
  const branch =
    isRecord(user.branch) &&
    typeof user.branch.id === "string" &&
    typeof user.branch.name === "string" &&
    typeof user.branch.address === "string"
      ? {
          id: user.branch.id,
          name: user.branch.name,
          address: user.branch.address,
        }
      : null;
  if (user.role === "branch" && (!branch || typeof user.branchId !== "string")) {
    return null;
  }
  return {
    token: raw.token,
    expiresAt: raw.expiresAt,
    user: {
      username: user.username,
      role: user.role,
      branchId: typeof user.branchId === "string" ? user.branchId : null,
      branch,
    },
  };
}

/** Sesión guardada en este dispositivo; `null` si no hay o está corrupta. */
export function getSession(): Session | null {
  try {
    const raw = localStorage.getItem(SESSION_STORAGE_KEY);
    if (!raw) return null;
    return parseSession(JSON.parse(raw));
  } catch {
    return null;
  }
}

export function saveSession(session: Session): void {
  try {
    localStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(session));
  } catch {
    // Sin almacenamiento la sesión dura lo que la pestaña.
  }
}

export function clearSession(): void {
  try {
    localStorage.removeItem(SESSION_STORAGE_KEY);
  } catch {
    // Nada que limpiar.
  }
}

export function isSessionExpired(session: Session, now = Date.now()): boolean {
  const expires = Date.parse(session.expiresAt);
  return Number.isNaN(expires) || expires <= now;
}

/**
 * Los tests y llamadas internas sin sesión siguen funcionando; en producción la
 * PWA exige login antes de montar la app, así que una sesión vencida sí bloquea.
 */
export function authBlocked(now = Date.now()): boolean {
  const session = getSession();
  return session !== null && isSessionExpired(session, now);
}

/** Cabecera Bearer solo si hay sesión local vigente. */
export function authHeaders(now = Date.now()): Record<string, string> {
  const session = getSession();
  if (!session || isSessionExpired(session, now)) return {};
  return { Authorization: `Bearer ${session.token}` };
}

/**
 * Sucursal de la sesión local, incluso si el token venció: sin red se puede
 * seguir cobrando e imprimiendo con la sucursal ya iniciada (spec 026).
 */
export function currentBranch(): BranchInfo | null {
  const session = getSession();
  if (!session || session.user.role !== "branch") return null;
  return session.user.branch;
}

export function currentBranchId(): string | null {
  return currentBranch()?.id ?? null;
}

export function isAdminSession(): boolean {
  const session = getSession();
  return session?.user.role === "admin";
}

export function notifyAuthRequired(): void {
  if (typeof window !== "undefined") {
    window.dispatchEvent(new Event(AUTH_REQUIRED_EVENT));
  }
}
