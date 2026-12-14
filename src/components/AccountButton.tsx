import type { Auth } from "../hooks/useAuth";

export function AccountButton({
  auth,
  onClick,
}: {
  auth: Auth;
  onClick: () => void;
}) {
  if (auth.status === "signed-in" && auth.user) {
    const email = auth.user.email ?? "Account";
    return (
      <button
        type="button"
        className="account-chip"
        onClick={onClick}
        aria-label={`Account: ${email}`}
      >
        <span className="account-chip__avatar" aria-hidden="true">
          {email.charAt(0).toUpperCase()}
        </span>
        <span className="account-chip__label">{email}</span>
      </button>
    );
  }
  return (
    <button type="button" className="button button--ghost" onClick={onClick}>
      {auth.status === "disabled" ? "Local mode" : "Log in"}
    </button>
  );
}
