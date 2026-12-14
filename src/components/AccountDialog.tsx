import { useState, type FormEvent } from "react";
import type { Auth } from "../hooks/useAuth";
import { Dialog } from "./Dialog";

interface AccountDialogProps {
  open: boolean;
  auth: Auth;
  onClose: () => void;
}

type Mode = "log-in" | "sign-up";

function AuthForm({ auth, onDone }: { auth: Auth; onDone: () => void }) {
  const [mode, setMode] = useState<Mode>("log-in");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [note, setNote] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setError(null);
    setNote(null);
    if (!/^\S+@\S+\.\S+$/.test(email.trim()))
      return setError("Enter a valid email address.");
    if (password.length < 6)
      return setError("The password needs at least 6 characters.");
    setBusy(true);
    if (mode === "log-in") {
      const problem = await auth.signIn(email.trim(), password);
      setBusy(false);
      if (problem) setError(problem);
      else onDone();
    } else {
      const result = await auth.signUp(email.trim(), password);
      setBusy(false);
      if (result.error) setError(result.error);
      else if (result.needsConfirmation)
        setNote(
          "Almost there: we sent you an email. Click the link in it, then log in here.",
        );
      else onDone();
    }
  }

  return (
    <form className="form" onSubmit={handleSubmit} noValidate>
      <div
        className="segmented__options"
        role="group"
        aria-label="Log in or sign up"
      >
        {(["log-in", "sign-up"] as const).map((option) => (
          <button
            key={option}
            type="button"
            className={`button button--small${mode === option ? " button--primary" : " button--ghost"}`}
            aria-pressed={mode === option}
            onClick={() => {
              setMode(option);
              setError(null);
              setNote(null);
            }}
          >
            {option === "log-in" ? "Log in" : "Create account"}
          </button>
        ))}
      </div>

      <div className="field">
        <label htmlFor="auth-email">Email</label>
        <input
          id="auth-email"
          type="email"
          data-autofocus
          autoComplete="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? "auth-error" : undefined}
        />
      </div>
      <div className="field">
        <label htmlFor="auth-password">Password</label>
        <input
          id="auth-password"
          type="password"
          autoComplete={mode === "log-in" ? "current-password" : "new-password"}
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? "auth-error" : "auth-password-hint"}
        />
        {mode === "sign-up" && (
          <p className="field__hint" id="auth-password-hint">
            At least 6 characters.
          </p>
        )}
      </div>

      {error && (
        <p className="form-alert" id="auth-error" role="alert">
          {error}
        </p>
      )}
      {note && (
        <p className="form-note" role="status">
          {note}
        </p>
      )}

      <div className="form__actions">
        <button
          type="submit"
          className="button button--primary"
          disabled={busy}
        >
          {busy
            ? "One moment…"
            : mode === "log-in"
              ? "Log in"
              : "Create account"}
        </button>
      </div>
    </form>
  );
}

export function AccountDialog({ open, auth, onClose }: AccountDialogProps) {
  const title =
    auth.status === "signed-in"
      ? "Your account"
      : auth.status === "disabled"
        ? "Accounts"
        : "Log in to sync";

  return (
    <Dialog
      open={open}
      title={title}
      onClose={onClose}
      className="dialog--small"
    >
      {auth.status === "disabled" && (
        <>
          <p className="dialog__message">
            Accounts are not set up in this copy of the planner. Your modules
            are saved in this browser only. See the README to connect a Supabase
            project.
          </p>
          <div className="form__actions">
            <button
              type="button"
              className="button button--primary"
              onClick={onClose}
              data-autofocus
            >
              Got it
            </button>
          </div>
        </>
      )}

      {auth.status === "signed-in" && auth.user && (
        <>
          <p className="dialog__message">
            Logged in as <strong>{auth.user.email}</strong>. Your modules are
            saved in your account and follow you to every device.
          </p>
          <div className="form__actions">
            <button
              type="button"
              className="button button--ghost"
              onClick={onClose}
            >
              Close
            </button>
            <button
              type="button"
              className="button button--danger"
              data-autofocus
              onClick={async () => {
                await auth.signOut();
                onClose();
              }}
            >
              Log out
            </button>
          </div>
        </>
      )}

      {(auth.status === "signed-out" || auth.status === "loading") && (
        <>
          <p className="dialog__message">
            Without an account, your modules stay in this browser. With one,
            they are saved online and you can open your plan on your phone and
            laptop.
          </p>
          <AuthForm auth={auth} onDone={onClose} />
        </>
      )}
    </Dialog>
  );
}
