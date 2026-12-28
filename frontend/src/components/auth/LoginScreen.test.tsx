import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { LoginScreen } from "@/components/auth/LoginScreen";
import { login } from "@/lib/authApi";
import type { Session } from "@/lib/auth";

vi.mock("@/lib/authApi", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/lib/authApi")>();
  return { ...actual, login: vi.fn(), logout: vi.fn() };
});

const mockedLogin = vi.mocked(login);

const session: Session = {
  token: "token-tere",
  expiresAt: "2099-01-01T00:00:00Z",
  user: {
    username: "tere",
    role: "branch",
    branchId: "tere",
    branch: { id: "tere", name: "Tere", address: "Juan Álvarez 1430A" },
  },
};

describe("LoginScreen", () => {
  beforeEach(() => {
    mockedLogin.mockReset();
  });

  it("envía usuario y contraseña y entrega la sesión", async () => {
    mockedLogin.mockResolvedValue(session);
    const onLoggedIn = vi.fn();
    render(<LoginScreen onLoggedIn={onLoggedIn} />);

    await userEvent.type(screen.getByLabelText("Usuario"), "tere");
    await userEvent.type(screen.getByLabelText("Contraseña"), "clave-tere");
    await userEvent.click(screen.getByRole("button", { name: "Entrar" }));

    expect(mockedLogin).toHaveBeenCalledWith("tere", "clave-tere");
    expect(onLoggedIn).toHaveBeenCalledWith(session);
  });

  it("muestra un error y no entra si falla el login", async () => {
    mockedLogin.mockRejectedValue(new Error("sin red"));
    const onLoggedIn = vi.fn();
    render(<LoginScreen expired onLoggedIn={onLoggedIn} />);

    expect(screen.getByText(/Tu sesión venció/)).toBeInTheDocument();
    await userEvent.type(screen.getByLabelText("Usuario"), "admin");
    await userEvent.type(screen.getByLabelText("Contraseña"), "mala");
    await userEvent.click(screen.getByRole("button", { name: "Entrar" }));

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "No se pudo iniciar sesión. Revisa tu conexión e intenta de nuevo.",
    );
    expect(onLoggedIn).not.toHaveBeenCalled();
  });
});
