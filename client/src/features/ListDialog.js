import React from 'react';
import '../styles/ListPanel.css';

export function ListDialog({ title, error, onClose, children }) {
  return (
    <div className="list-dialog-backdrop">
      <div
        className="list-dialog"
        role="dialog"
        aria-modal="true"
        aria-label={title}
      >
        <h2>{title}</h2>
        {children}
        {error && (
          <p className="list-panel-error" role="alert">
            {error}
          </p>
        )}
        <button className="button-quiet" onClick={onClose}>
          Close
        </button>
      </div>
    </div>
  );
}

export function ConfirmBox({ question, action, busy, onConfirm, onCancel }) {
  return (
    <div className="list-confirm">
      <p>{question}</p>
      <div className="list-panel-actions">
        <button className="button-primary" disabled={busy} onClick={onConfirm}>
          {action}
        </button>
        <button className="button-quiet" disabled={busy} onClick={onCancel}>
          Cancel
        </button>
      </div>
    </div>
  );
}
