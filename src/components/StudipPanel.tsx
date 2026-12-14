import { useId, useState, type FormEvent } from "react";
import type { StudipStore } from "../hooks/useStudip";

interface StudipPanelProps {
  studip: StudipStore;
  /** Accounts are configured, so the user could log in */
  accountsEnabled: boolean;
  onLogIn: () => void;
}

const checked = new Intl.DateTimeFormat(undefined, {
  weekday: "short",
  hour: "2-digit",
  minute: "2-digit",
});

/** Connect your Stud.IP calendar once; cancellations then arrive as notices. */
export function StudipPanel({
  studip,
  accountsEnabled,
  onLogIn,
}: StudipPanelProps) {
  const [url, setUrl] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const fieldId = useId();

  async function submit(event: FormEvent) {
    event.preventDefault();
    setSaving(true);
    const problem = await studip.connect(url);
    setSaving(false);
    setError(problem);
    if (!problem) setUrl("");
  }

  const steps = (
    <ol className="studip__steps">
      <li>
        Open <strong>Planner</strong> in Stud.IP
      </li>
      <li>
        Choose <strong>Share calendar</strong> →{" "}
        <strong>Link to this calendar</strong>
      </li>
      <li>Copy the link and paste it here</li>
    </ol>
  );

  return (
    <section className="panel studip" aria-labelledby="studip-title">
      <div className="panel__header">
        <div>
          <h2 className="panel__title" id="studip-title">
            Stud.IP changes
          </h2>
          <p className="panel__hint">
            Cancelled lectures and room changes, as site notices
          </p>
        </div>
        <span
          className={`studip__light studip__light--${studip.status}`}
          aria-hidden="true"
        />
      </div>

      {studip.status === "off" && (
        <div className="studip__off">
          <p>
            Your Stud.IP calendar is checked on the server every half hour, so
            this needs an account.
          </p>
          {accountsEnabled ? (
            <button
              type="button"
              className="button button--ghost"
              onClick={onLogIn}
            >
              Log in to connect Stud.IP
            </button>
          ) : (
            <p className="panel__hint">
              Accounts are not set up for this copy of the planner.
            </p>
          )}
        </div>
      )}

      {studip.status === "loading" && (
        <p className="panel__hint" role="status">
          Loading…
        </p>
      )}

      {studip.status === "not-connected" && (
        <form className="studip__form" onSubmit={submit} noValidate>
          {steps}
          <label htmlFor={fieldId} className="studip__label">
            Your Stud.IP calendar link
          </label>
          <div className="studip__row">
            <input
              id={fieldId}
              type="url"
              inputMode="url"
              autoComplete="off"
              spellCheck={false}
              placeholder="https://studip.tu-braunschweig.de/…"
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              aria-invalid={error ? true : undefined}
              aria-describedby={`${fieldId}-privacy${error ? ` ${fieldId}-error` : ""}`}
            />
            <button
              type="submit"
              className="button button--primary"
              disabled={saving || url.trim() === ""}
            >
              {saving ? "Saving…" : "Connect"}
            </button>
          </div>
          {error && (
            <p className="field__error" id={`${fieldId}-error`} role="alert">
              <span aria-hidden="true">⚠</span>
              {error}
            </p>
          )}
          <p className="studip__privacy" id={`${fieldId}-privacy`}>
            The link works like a key to your timetable, so it is kept only on
            the server, for your account, and never shown again. You can remove
            it here or reset it in Stud.IP at any time.
          </p>
        </form>
      )}

      {studip.status === "connected" && studip.feed && (
        <div className="studip__connected">
          <p className="studip__state" role="status">
            {studip.feed.lastError ? (
              <>
                <strong>Last check failed:</strong> {studip.feed.lastError}
              </>
            ) : studip.feed.checkedAt ? (
              <>
                <strong>Connected.</strong> Last checked{" "}
                {checked.format(new Date(studip.feed.checkedAt))}.
                {studip.changes.length === 0 &&
                  " No changes to your sessions so far."}
              </>
            ) : (
              <>
                <strong>Connected.</strong> The first check runs within half an
                hour. It remembers your sessions; changes after that become
                notices.
              </>
            )}
          </p>
          {confirming ? (
            <div className="studip__confirm">
              <span>Remove the link from the planner?</span>
              <button
                type="button"
                className="button button--danger"
                onClick={() => {
                  setConfirming(false);
                  void studip.disconnect();
                }}
              >
                Remove
              </button>
              <button
                type="button"
                className="button button--ghost"
                onClick={() => setConfirming(false)}
              >
                Keep
              </button>
            </div>
          ) : (
            <button
              type="button"
              className="button button--ghost"
              onClick={() => setConfirming(true)}
            >
              Remove link
            </button>
          )}
        </div>
      )}

      {studip.error && (
        <p className="form-alert" role="alert">
          {studip.error}
        </p>
      )}
    </section>
  );
}
