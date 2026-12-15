import { DOCUMENTS, TUCONNECT_URL } from "../data/documents";

/** Document "slips" that send you to TUconnect, where you download them yourself. */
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

      <ul className="slips">
        {DOCUMENTS.map((doc) => (
          <li key={doc.id} className={`slip slip--${doc.id}`}>
            <div className="slip__sheet" aria-hidden="true">
              <span />
              <span />
              <span />
            </div>
            <div className="slip__body">
              <h3 className="slip__title">
                {doc.title}
                <span className="slip__german" lang="de">
                  {doc.german}
                </span>
              </h3>
              <p className="slip__purpose">{doc.purpose}</p>
              {doc.path ? (
                <p className="slip__path">
                  <span className="visually-hidden">In TUconnect: </span>
                  {doc.path.map((step, i) => (
                    <span key={step} className="slip__step">
                      {i > 0 && (
                        <span aria-hidden="true" className="slip__arrow">
                          →
                        </span>
                      )}
                      {i > 0 && (
                        <span className="visually-hidden">, then </span>
                      )}
                      {step}
                    </span>
                  ))}
                </p>
              ) : null}
              {doc.note && <p className="slip__note">{doc.note}</p>}
              <div className="slip__links">
                <a
                  className="button button--ghost slip__open"
                  href={TUCONNECT_URL}
                  target="_blank"
                  rel="noreferrer"
                >
                  Open TUconnect
                  <span aria-hidden="true"> ↗</span>
                  <span className="visually-hidden">
                    {" "}
                    for your {doc.title.toLowerCase()} (opens in a new tab)
                  </span>
                </a>
                <a
                  className="slip__source"
                  href={doc.source.url}
                  target="_blank"
                  rel="noreferrer"
                >
                  Source: {doc.source.label}
                  <span className="visually-hidden"> (opens in a new tab)</span>
                </a>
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
