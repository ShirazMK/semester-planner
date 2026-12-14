import type { ReactNode } from "react";

interface HeaderProps {
  onAdd: () => void;
  children?: ReactNode;
}

export function Header({ onAdd, children }: HeaderProps) {
  return (
    <header className="topbar">
      <div className="topbar__inner">
        <div className="brand">
          <span className="brand__mark" aria-hidden="true">
            <span />
            <span />
            <span />
            <span />
            <span />
          </span>
          <span className="brand__name">Semester Planner</span>
        </div>
        <div className="topbar__actions">
          {children}
          <button
            type="button"
            className="button button--primary"
            onClick={onAdd}
            aria-label="Add module"
          >
            <span aria-hidden="true">＋</span>
            <span className="button--add-label">Add module</span>
          </button>
        </div>
      </div>
    </header>
  );
}
