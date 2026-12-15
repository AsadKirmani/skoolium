import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { LoginForm } from "@/components/auth/login-form";

const pushMock = vi.fn();
const refreshMock = vi.fn();
const setThemeMock = vi.fn();

vi.mock("next/navigation", () => ({
  useRouter: () => ({
    push: pushMock,
    refresh: refreshMock,
  }),
}));

vi.mock("next-themes", () => ({
  useTheme: () => ({
    resolvedTheme: "light",
    setTheme: setThemeMock,
  }),
}));

describe("LoginForm", () => {
  beforeEach(() => {
    pushMock.mockReset();
    refreshMock.mockReset();
    setThemeMock.mockReset();
  });

  it("renders email, password, and submit controls", () => {
    render(<LoginForm />);

    expect(screen.getByLabelText("Work Email")).toBeInTheDocument();
    expect(screen.getByLabelText("Password")).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: /sign in to workspace/i }),
    ).toBeInTheDocument();
  });

  it("toggles password visibility when eye button is clicked", async () => {
    const user = userEvent.setup();
    render(<LoginForm />);

    const passwordInput = screen.getByLabelText("Password");
    expect(passwordInput).toHaveAttribute("type", "password");

    await user.click(screen.getByRole("button", { name: "Show password" }));
    expect(passwordInput).toHaveAttribute("type", "text");

    await user.click(screen.getByRole("button", { name: "Hide password" }));
    expect(passwordInput).toHaveAttribute("type", "password");
  });

  it("submits normalized credentials and redirects on success", async () => {
    const user = userEvent.setup();
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ redirectTo: "/super-admin" }),
    });
    vi.stubGlobal("fetch", fetchMock);

    render(<LoginForm />);

    await user.type(
      screen.getByLabelText("Work Email"),
      "  Admin@GreenValley.IN  ",
    );
    await user.type(screen.getByLabelText("Password"), "SecurePass#2026");
    await user.click(
      screen.getByRole("button", { name: /sign in to workspace/i }),
    );

    await waitFor(() => {
      expect(fetchMock).toHaveBeenCalledWith(
        "/api/auth/login",
        expect.objectContaining({
          method: "POST",
          credentials: "same-origin",
          body: JSON.stringify({
            email: "admin@greenvalley.in",
            password: "SecurePass#2026",
          }),
        }),
      );
    });

    expect(pushMock).toHaveBeenCalledWith("/super-admin");
    expect(refreshMock).toHaveBeenCalledTimes(1);
  });

  it("falls back to /admin if redirectTo is an unsafe external URL", async () => {
    const user = userEvent.setup();
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({
        ok: true,
        json: async () => ({ redirectTo: "//evil.example.com" }),
      }),
    );

    render(<LoginForm />);

    await user.type(screen.getByLabelText("Work Email"), "admin@school.in");
    await user.type(screen.getByLabelText("Password"), "SecurePass#2026");
    await user.click(
      screen.getByRole("button", { name: /sign in to workspace/i }),
    );

    await waitFor(() => {
      expect(pushMock).toHaveBeenCalledWith("/admin");
    });
  });

  it("displays an alert message and disables inputs while submitting on failure", async () => {
    const user = userEvent.setup();
    let resolveFetch!: (value: unknown) => void;

    vi.stubGlobal(
      "fetch",
      vi.fn().mockReturnValue(
        new Promise((resolve) => {
          resolveFetch = resolve;
        }),
      ),
    );

    render(<LoginForm />);

    const emailInput = screen.getByLabelText("Work Email");
    const passwordInput = screen.getByLabelText("Password");

    await user.type(emailInput, "wrong@school.in");
    await user.type(passwordInput, "WrongPassword#123");
    await user.click(
      screen.getByRole("button", { name: /sign in to workspace/i }),
    );

    expect(
      screen.getByRole("button", { name: /signing in/i }),
    ).toBeDisabled();
    expect(emailInput).toBeDisabled();
    expect(passwordInput).toBeDisabled();

    resolveFetch({
      ok: false,
      json: async () => ({ error: "Invalid email or password" }),
    });

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Invalid email or password",
    );
    expect(emailInput).not.toBeDisabled();
    expect(pushMock).not.toHaveBeenCalled();
  });

  it("toggles between light and dark theme", async () => {
    const user = userEvent.setup();
    render(<LoginForm />);

    await user.click(screen.getByRole("button", { name: "Toggle theme" }));
    expect(setThemeMock).toHaveBeenCalledWith("dark");
  });
});