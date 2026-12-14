import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import type { Auth } from "../hooks/useAuth";
import { AccountDialog } from "./AccountDialog";

function fakeAuth(values: Partial<Auth> = {}): Auth {
  return {
    status: "signed-out",
    user: null,
    signIn: vi.fn(async () => null),
    signUp: vi.fn(async () => ({ error: null, needsConfirmation: true })),
    signOut: vi.fn(async () => {}),
    ...values,
  };
}

describe("AccountDialog", () => {
  it("explains local mode when accounts are off", () => {
    render(
      <AccountDialog
        open
        auth={fakeAuth({ status: "disabled" })}
        onClose={() => {}}
      />,
    );
    expect(screen.getByText(/saved in this browser only/)).toBeInTheDocument();
    expect(screen.queryByLabelText("Email")).not.toBeInTheDocument();
  });

  it("logs in with email and password", async () => {
    const auth = fakeAuth();
    const onClose = vi.fn();
    render(<AccountDialog open auth={auth} onClose={onClose} />);
    await userEvent.type(screen.getByLabelText("Email"), "ada@example.com");
    await userEvent.type(screen.getByLabelText("Password"), "secret123");
    await userEvent.click(
      screen.getAllByRole("button", { name: "Log in" }).at(-1)!,
    );
    expect(auth.signIn).toHaveBeenCalledWith("ada@example.com", "secret123");
    expect(onClose).toHaveBeenCalled();
  });

  it("shows an error for an invalid email without calling the server", async () => {
    const auth = fakeAuth();
    render(<AccountDialog open auth={auth} onClose={() => {}} />);
    await userEvent.type(screen.getByLabelText("Email"), "not-an-email");
    await userEvent.type(screen.getByLabelText("Password"), "secret123");
    await userEvent.click(
      screen.getAllByRole("button", { name: "Log in" }).at(-1)!,
    );
    expect(screen.getByRole("alert")).toHaveTextContent("valid email");
    expect(auth.signIn).not.toHaveBeenCalled();
  });

  it("tells new users to confirm their email", async () => {
    const auth = fakeAuth();
    render(<AccountDialog open auth={auth} onClose={() => {}} />);
    await userEvent.click(
      screen.getByRole("button", { name: "Create account" }),
    );
    await userEvent.type(screen.getByLabelText("Email"), "ada@example.com");
    await userEvent.type(screen.getByLabelText("Password"), "secret123");
    await userEvent.click(
      screen.getAllByRole("button", { name: "Create account" }).at(-1)!,
    );
    expect(await screen.findByRole("status")).toHaveTextContent(
      "we sent you an email",
    );
  });

  it("logs out", async () => {
    const auth = fakeAuth({
      status: "signed-in",
      user: { email: "ada@example.com" } as Auth["user"],
    });
    render(<AccountDialog open auth={auth} onClose={() => {}} />);
    expect(screen.getByText("ada@example.com")).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Log out" }));
    expect(auth.signOut).toHaveBeenCalled();
  });
});
