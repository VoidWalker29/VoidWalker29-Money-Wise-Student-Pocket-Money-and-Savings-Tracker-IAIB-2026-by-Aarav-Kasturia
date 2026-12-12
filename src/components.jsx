import React from "react";
import { formatDate, formatMoney } from "./logic.js";

const paths = {
  dashboard: <><rect x="3.5" y="3.5" width="7" height="7" rx="1.5" /><rect x="13.5" y="3.5" width="7" height="4.5" rx="1.5" /><rect x="13.5" y="10" width="7" height="10.5" rx="1.5" /><rect x="3.5" y="13.5" width="7" height="7" rx="1.5" /></>,
  transactions: <><path d="M7 7h12m0 0-3-3m3 3-3 3" /><path d="M17 17H5m0 0 3 3m-3-3 3-3" /></>,
  target: <><circle cx="12" cy="12" r="8.5" /><circle cx="12" cy="12" r="4.5" /><path d="m12 12 7-7" /><path d="M16 5h3v3" /></>,
  budget: <><path d="M4 19V5m0 14h16" /><path d="m7 15 4-4 3 2 5-6" /><path d="M16 7h3v3" /></>,
  coach: <><path d="M12 3.5 13.8 9l5.7 1.7-5.7 1.8-1.8 5.7-1.8-5.7-5.7-1.8L10.2 9 12 3.5Z" /><path d="m19 15 .8 2.2L22 18l-2.2.8L19 21l-.8-2.2L16 18l2.2-.8L19 15Z" /></>,
  achievements: <><path d="M8 4h8v5a4 4 0 0 1-8 0V4Z" /><path d="M8 6H5v2a4 4 0 0 0 4 4m7-6h3v2a4 4 0 0 1-4 4" /><path d="M12 13v4m-4 3h8m-7-3h6v3H9v-3Z" /></>,
  settings: <><circle cx="12" cy="12" r="3" /><path d="m19.4 15 .1.1a1.7 1.7 0 1 1-2.4 2.4l-.1-.1a1.7 1.7 0 0 0-2.9 1.2v.2a1.7 1.7 0 1 1-3.4 0v-.2a1.7 1.7 0 0 0-2.9-1.2l-.1.1a1.7 1.7 0 1 1-2.4-2.4l.1-.1a1.7 1.7 0 0 0-1.2-2.9H4a1.7 1.7 0 1 1 0-3.4h.2a1.7 1.7 0 0 0 1.2-2.9l-.1-.1a1.7 1.7 0 1 1 2.4-2.4l.1.1a1.7 1.7 0 0 0 2.9-1.2V4a1.7 1.7 0 1 1 3.4 0v.2a1.7 1.7 0 0 0 2.9 1.2l.1-.1a1.7 1.7 0 1 1 2.4 2.4l-.1.1a1.7 1.7 0 0 0 1.2 2.9h.2a1.7 1.7 0 1 1 0 3.4h-.2a1.7 1.7 0 0 0-1.2 2.9Z" /></>,
  plus: <><path d="M12 5v14M5 12h14" /></>,
  search: <><circle cx="10.8" cy="10.8" r="6.8" /><path d="m16 16 4.5 4.5" /></>,
  calendar: <><rect x="3.5" y="5" width="17" height="15.5" rx="2" /><path d="M7.5 3v4M16.5 3v4M3.5 9.5h17" /></>,
  edit: <><path d="m14 5 5 5M4 20l4.2-.9L19 8.3a2.1 2.1 0 0 0-3-3L5.2 16.1 4 20Z" /></>,
  trash: <><path d="M4 7h16m-10 4v6m4-6v6M6 7l1 13h10l1-13M9 7V4h6v3" /></>,
  close: <><path d="m6 6 12 12M18 6 6 18" /></>,
  wallet: <><rect x="3" y="5" width="18" height="15" rx="2.5" /><path d="M3 8h15a3 3 0 0 1 3 3v2h-5a2 2 0 0 1 0-4h5" /><path d="M16 12h.01" /></>,
  up: <><path d="M12 19V5m-6 6 6-6 6 6" /></>,
  down: <><path d="M12 5v14m-6-6 6 6 6-6" /></>,
  trend: <><path d="M4 17 10 11l4 4 6-8" /><path d="M15 7h5v5" /></>,
  shield: <><path d="M12 3 20 6v5c0 5-3.4 8.3-8 10-4.6-1.7-8-5-8-10V6l8-3Z" /><path d="m9 12 2 2 4-4" /></>,
  check: <><path d="m5 12 4 4L19 6" /></>,
  moon: <><path d="M20 15.5A8 8 0 0 1 8.5 4 8.5 8.5 0 1 0 20 15.5Z" /></>,
  info: <><circle cx="12" cy="12" r="9" /><path d="M12 11v5m0-8h.01" /></>,
  arrow: <><path d="M5 12h14m-6-6 6 6-6 6" /></>,
  chevron: <><path d="m9 18 6-6-6-6" /></>,
  sparkles: <><path d="m12 3 1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8L12 3Z" /><path d="m19 15 .7 2.3L22 18l-2.3.7L19 21l-.7-2.3L16 18l2.3-.7L19 15Z" /></>,
};

export function Icon({ name, size = 18, className = "" }) {
  return (
    <svg
      className={`icon ${className}`}
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {paths[name] || paths.sparkles}
    </svg>
  );
}

export function BrandMark({ small = false }) {
  return (
    <svg className={`brand-mark${small ? " brand-mark-small" : ""}`} viewBox="0 0 42 42" fill="none" aria-hidden="true">
      <circle cx="21" cy="21" r="15.5" stroke="currentColor" strokeWidth="1.5" opacity=".55" />
      <ellipse cx="21" cy="21" rx="8.5" ry="16.5" transform="rotate(45 21 21)" stroke="currentColor" strokeWidth="1.5" />
      <path d="m21 12 8 9-8 9-8-9 8-9Z" fill="currentColor" />
      <circle cx="34.5" cy="9" r="2.5" fill="#d0ff6f" />
    </svg>
  );
}

export function Brand({ compact = false }) {
  return (
    <div className={`brand${compact ? " brand-compact" : ""}`}>
      <BrandMark />
      <div className="brand-copy">
        <span className="brand-name">MoneyWise</span>
        <span className="brand-caption">FINANCE</span>
      </div>
    </div>
  );
}

export function PageHeading({ eyebrow, title, description, action }) {
  return (
    <div className="page-heading">
      <div>
        {eyebrow && <p className="eyebrow">{eyebrow}</p>}
        <h1>{title}</h1>
        {description && <p className="page-description">{description}</p>}
      </div>
      {action && <div className="page-heading-action">{action}</div>}
    </div>
  );
}

export function StatCard({ label, amount, icon, tone = "mint", note, progress, symbol }) {
  return (
    <article className="stat-card">
      <div className="stat-card-top">
        <span className={`stat-icon stat-icon-${tone}`}><Icon name={icon} size={18} /></span>
        {note && <span className="stat-note">{note}</span>}
      </div>
      <p className="stat-label">{label}</p>
      <div className="stat-value-row">
        <strong className="stat-value">{amount}</strong>
        {symbol && <span className="stat-symbol">{symbol}</span>}
      </div>
      {typeof progress === "number" && (
        <div className="mini-progress" aria-label={`${Math.round(progress)} percent`}>
          <span style={{ width: `${Math.min(100, Math.max(0, progress))}%` }} />
        </div>
      )}
    </article>
  );
}

export function PanelTitle({ title, subtitle, action, icon }) {
  return (
    <div className="panel-title">
      <div className="panel-title-copy">
        {icon && <span className="panel-title-icon"><Icon name={icon} size={17} /></span>}
        <div>
          <h2>{title}</h2>
          {subtitle && <p>{subtitle}</p>}
        </div>
      </div>
      {action && <div className="panel-action">{action}</div>}
    </div>
  );
}

export function ProgressBar({ value, label }) {
  const percent = Math.min(100, Math.max(0, Number(value) || 0));
  return (
    <div
      className="progress-track"
      role="progressbar"
      aria-label={label || "Progress"}
      aria-valuenow={Math.round(percent)}
      aria-valuemin="0"
      aria-valuemax="100"
    >
      <span style={{ width: `${percent}%` }} />
    </div>
  );
}

export function EmptyState({ title, text, icon = "transactions", action }) {
  return (
    <div className="empty-state">
      <span className="empty-icon"><Icon name={icon} size={23} /></span>
      <h3>{title}</h3>
      <p>{text}</p>
      {action}
    </div>
  );
}

export function TransactionList({ transactions, onEdit, onDelete, compact = false }) {
  if (!transactions.length) {
    return <EmptyState title="Nothing here yet" text="Try another filter or add a transaction to start building your history." />;
  }
  return (
    <div className={`transaction-list${compact ? " transaction-list-compact" : ""}`}>
      {!compact && (
        <div className="transaction-list-head">
          <span>TRANSACTION</span>
          <span>DATE</span>
          <span>TYPE</span>
          <span>AMOUNT</span>
          <span className="head-actions">ACTIONS</span>
        </div>
      )}
      {transactions.map((item) => (
        <article className="transaction-row" key={item.id}>
          <div className="transaction-main">
            <span className={`transaction-type-icon ${item.type === "income" ? "is-income" : "is-expense"}`}>
              <Icon name={item.type === "income" ? "down" : "up"} size={17} />
            </span>
            <span className="transaction-description">
              <strong>{item.note || item.category}</strong>
              <small>{item.category}{item.sample && <em className="sample-tag">DEMO</em>}</small>
            </span>
          </div>
          <span className="transaction-date">{formatDate(item.date, { day: "numeric", month: "short", year: "numeric" })}</span>
          <span className={`type-pill ${item.type === "income" ? "type-pill-income" : "type-pill-expense"}`}>
            {item.type === "income" ? "Money in" : "Money out"}
          </span>
          <strong className={`transaction-amount ${item.type === "income" ? "amount-income" : ""}`}>
            {item.type === "income" ? "+" : "−"}{formatMoney(item.amount)}
          </strong>
          <div className="transaction-actions">
            <button className="icon-button" type="button" onClick={() => onEdit?.(item)} aria-label={`Edit ${item.note || item.category}`} title="Edit">
              <Icon name="edit" size={16} />
            </button>
            <button className="icon-button icon-button-danger" type="button" onClick={() => onDelete?.(item)} aria-label={`Delete ${item.note || item.category}`} title="Delete">
              <Icon name="trash" size={16} />
            </button>
          </div>
        </article>
      ))}
    </div>
  );
}

export function Toast({ toast, onClose }) {
  if (!toast) return null;
  return (
    <div className={`toast toast-${toast.type || "success"}`} role="status" aria-live="polite">
      <span className="toast-icon"><Icon name={toast.type === "error" ? "info" : "check"} size={17} /></span>
      <span>{toast.message}</span>
      <button type="button" onClick={onClose} aria-label="Dismiss notification"><Icon name="close" size={15} /></button>
    </div>
  );
}

export function Modal({ title, subtitle, onClose, children }) {
  return (
    <div
      className="modal-backdrop"
      role="presentation"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <section className="modal-card" role="dialog" aria-modal="true" aria-labelledby="modal-title">
        <div className="modal-heading">
          <div>
            <h2 id="modal-title">{title}</h2>
            {subtitle && <p>{subtitle}</p>}
          </div>
          <button className="icon-button" type="button" onClick={onClose} aria-label="Close dialog"><Icon name="close" /></button>
        </div>
        {children}
      </section>
    </div>
  );
}

export function FormError({ children }) {
  if (!children) return null;
  return <p className="form-error" role="alert"><Icon name="info" size={15} />{children}</p>;
}

export function MoneyValue({ value, className = "" }) {
  return <span className={className}>{formatMoney(value)}</span>;
}
