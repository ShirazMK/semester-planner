import { useState } from "react";

interface ImportBannerProps {
  count: number;
  onMove: () => Promise<void>;
  onDismiss: () => void;
}

/** Offers to move modules saved in this browser into the account. */
export function ImportBanner({ count, onMove, onDismiss }: ImportBannerProps) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function move() {
    setBusy(true);
    setError(null);
    try {
      await onMove();
    } catch (problem) {
      setError(problem instanceof Error ? problem.message : String(problem));
      setBusy(false);
    }
  }

  const modules = count === 1 ? "1 module" : `${count} modules`;

  return (
    <section className="banner" aria-label="Modules on this device">
      <div>
        <p>
          You have {modules} saved on this device. Move{" "}
          {count === 1 ? "it" : "them"} into your account?
        </p>
        {error && (
          <p role="alert">
            Moving failed: {error} Your modules are still on this device.
          </p>
        )}
      </div>
      <div className="banner__actions">
        <button
          type="button"
          className="button button--ghost"
          onClick={onDismiss}
          disabled={busy}
        >
          Not now
        </button>
        <button type="button" className="button" onClick={move} disabled={busy}>
          {busy ? "Moving…" : `Move ${modules}`}
        </button>
      </div>
    </section>
  );
}
