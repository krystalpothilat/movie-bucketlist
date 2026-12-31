import React from 'react';
import '../../styles/Header.css';

// children sit between the title and the buttons
export default function Header({ children, canAddMovie, onAddMovie, onLogOut }) {
  return (
    <header className="header">
      <h1 className="title">Movie Bucket List</h1>

      {children}

      <div className="header-actions">
        {canAddMovie && (
          <button className="button-primary" onClick={onAddMovie}>
            Add movie
          </button>
        )}
        <button className="button-quiet" onClick={onLogOut}>
          Log out
        </button>
      </div>
    </header>
  );
}
