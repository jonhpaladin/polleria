import { afterEach, describe, expect, it, vi } from "vitest";

import {
  authBlocked,
  authHeaders,
  clearSession,
  currentBranch,
  getSession,
  isSessionExpired,
  saveSession,
  type Session,
} from "@/lib/auth";
import { AuthApiError, login, logout } from "@/lib/authApi";

const branchSession: Session = {
  token: "token-tlaquepaque",
  expiresAt: "2099-01-01T00:00:00Z",
  user: {
    username: "tlaquepaque",
    role: "branch",
    branchId: "tlaquepaque",
    branch: { id: "tlaquepaque", name: "Tlaquepaque", address: "Porvenir 275" },
  },
};

function jsonResponse(payload: unknown, status = 200): Response {
  return {
    ok: status >= 200 && status < 300,
    status,
    json: async () => payload,
  } as Response;
}

afterEach(() => {
  clearSession();
});

describe("sesión local", () => {
  it("guarda, valida, expira y limpia la sesión", () => {
    saveSession(branchSession);
    expect(getSession()).toEqual(branchSession);
    expect(authHeaders()).toEqual({ Authorization: "Bearer token-tlaquepaque" });
    expect(currentBranch()?.name).toBe("Tlaquepaque");
    expect(authBlocked()).toBe(false);

    const expired = { ...branchSession, expiresAt: "2020-01-01T00:00:00Z" };
    expect(isSessionExpired(expired)).toBe(true);
    saveSession(expired);
    expect(authBlocked()).toBe(true);
    expect(authHeaders()).toEqual({});
    // Sin red se puede cobrar/imprimir con la sucursal ya iniciada aunque el token venció.
    expect(currentBranch()?.id).toBe("tlaquepaque");

    clearSession();
    expect(currentBranch()).toBeNull();
    expect(getSession()).toBeNull();
  });

  it("ignora una sesión corrupta o sin sucursal para rol branch", () => {
    localStorage.setItem("polleria.session", "{no-json");
    expect(getSession()).toBeNull();
    localStorage.setItem(
      "polleria.session",
      JSON.stringify({
        token: "x",
        expiresAt: "2099-01-01T00:00:00Z",
        user: { username: "tere", role: "branch", branchId: null, branch: null },
      }),
    );
    expect(getSession()).toBeNull();
  });
});

describe("authApi", () => {
  it("hace login, guarda la sesión y convierte branch snake_case", async () => {
    const fetchImpl = vi.fn(async () =>
      jsonResponse({
        token: "nuevo-token",
        expires_at: "2099-01-01T00:00:00Z",
        user: {
          username: "tere",
          role: "branch",
          branch_id: "tere",
          branch: { id: "tere", name: "Tere", address: "Juan Álvarez 1430A" },
        },
      }),
    );

    const session = await login("tere", "clave-tere", {
      baseUrl: "http://api.test/",
      fetchImpl: fetchImpl as unknown as typeof fetch,
    });

    expect(session.user.branch).toEqual({
      id: "tere",
      name: "Tere",
      address: "Juan Álvarez 1430A",
    });
    expect(getSession()).toEqual(session);
    const [url, init] = fetchImpl.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe("http://api.test/auth/login");
    expect(JSON.parse(String(init.body))).toEqual({ username: "tere", password: "clave-tere" });
  });

  it("traduce 401 y 429 a mensajes claros sin guardar sesión", async () => {
    const unauthorized = vi.fn(async () => jsonResponse({ detail: "x" }, 401));
    await expect(
      login("tere", "mala", {
        baseUrl: "http://api.test",
        fetchImpl: unauthorized as unknown as typeof fetch,
      }),
    ).rejects.toMatchObject({ status: 401 });
    expect(getSession()).toBeNull();

    const locked = vi.fn(async () => jsonResponse({ detail: "x" }, 429));
    await expect(
      login("tere", "mala", {
        baseUrl: "http://api.test",
        fetchImpl: locked as unknown as typeof fetch,
      }),
    ).rejects.toBeInstanceOf(AuthApiError);
  });

  it("logout llama al backend con Bearer y limpia la sesión aunque falle la red", async () => {
    saveSession(branchSession);
    const fetchImpl = vi.fn(async () => jsonResponse({ status: "ok" }));

    await logout({ baseUrl: "http://api.test/", fetchImpl: fetchImpl as unknown as typeof fetch });

    expect(getSession()).toBeNull();
    const [url, init] = fetchImpl.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe("http://api.test/auth/logout");
    expect(init.headers).toMatchObject({ Authorization: "Bearer token-tlaquepaque" });

    saveSession(branchSession);
    const offline = vi.fn(async () => {
      throw new TypeError("offline");
    });
    await logout({ baseUrl: "http://api.test", fetchImpl: offline as unknown as typeof fetch });
    expect(getSession()).toBeNull();
  });
});
