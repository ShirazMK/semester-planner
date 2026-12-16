import { TUCONNECT_PAGES, TUCONNECT_URL } from "../data/documents";

/**
 * Where to download documents in TUconnect: one card per TUconnect page,
 * with the clicks from the start page (#65).
 */
export function DocumentsPanel() {
  return (
    <section className="panel documents" aria-labelledby="documents-title">
      <div className="panel__header">
        <div>
          <h2 className="panel__title" id="documents-title">
            Documents
          </h2>
          <p className="panel__hint">
            Download them yourself in TUconnect, TU’s own portal
          </p>
        </div>
      </div>

      <p className="documents__how">
        TUconnect cannot be opened at a specific page from outside: after you
        log in it always starts on its start page. From there, it is one click
        on a Quicklink.
      </p>

      <ul className="slips">
        {TUCONNECT_PAGES.map((page) => (
          <li key={page.id} className={`slip slip--${page.id}`}>
            <div className="slip__sheet" aria-hidden="true">
              <span />
              <span />
              <span />
            </div>
            <div className="slip__body">
              <h3 className="slip__title">
                <span lang="de">{page.name}</span>
                <span className="slip__german">{page.english}</span>
              </h3>
              <p className="slip__path" lang="de">
                <span className="visually-hidden" lang="en">
                  In TUconnect:{" "}
                </span>
                {page.path.map((step, i) => (
                  <span key={step} className="slip__step">
                    {i > 0 && (
                      <span aria-hidden="true" className="slip__arrow">
                        →
                      </span>
                    )}
                    {i > 0 && (
                      <span className="visually-hidden" lang="en">
                        , then{" "}
                      </span>
                    )}
                    {step}
                  </span>
                ))}
              </p>
              <ul className="slip__docs">
                {page.documents.map((doc) => (
                  <li key={doc.german}>
                    <strong lang="de">{doc.german}</strong>
                    <span>
                      {doc.english}: {doc.purpose}
                    </span>
                  </li>
                ))}
              </ul>
              {page.note && <p className="slip__note">{page.note}</p>}
              {page.checked === "source" && (
                <p className="slip__note">
                  From TU’s instructions: the labels on your screen may differ
                  slightly.
                </p>
              )}
              <div className="slip__links">
                <a
                  className="button button--ghost slip__open"
                  href={TUCONNECT_URL}
                  target="_blank"
                  rel="noreferrer"
                >
                  Open TUconnect start page
                  <span aria-hidden="true"> ↗</span>
                  <span className="visually-hidden">
                    {" "}
                    then click {page.name} (opens in a new tab)
                  </span>
                </a>
                {page.sources.map((source) => (
                  <a
                    key={source.url}
                    className="slip__source"
                    href={source.url}
                    target="_blank"
                    rel="noreferrer"
                  >
                    Source: {source.label}
                    <span className="visually-hidden">
                      {" "}
                      (opens in a new tab)
                    </span>
                  </a>
                ))}
              </div>
            </div>
          </li>
        ))}
      </ul>

      <p className="panel__hint documents__note">
        <span aria-hidden="true">🔒 </span>
        You log in on TU’s own site with your y-number. The planner never sees
        your password or your documents.
      </p>
    </section>
  );
}
