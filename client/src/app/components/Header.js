import React from 'react';
import '../../styles/Header.css';

export default function Header({
  showSearch,
  searchTitle,
  onSearchChange,
  onClearSearch,
  onAddMovie,
  onLogOut,
}) {
  return (
    <header className="header">
      <h1 className="title">Movie Bucket List</h1>

      {showSearch && (
        <div className="search">
          <input
            type="text"
            className="search-input"
            placeholder="Find a movie in this list"
            aria-label="Find a movie in this list"
            value={searchTitle}
            onChange={(e) => onSearchChange(e.target.value)}
          />
          {searchTitle && (
            <button
              className="search-clear"
              onClick={onClearSearch}
              aria-label="Clear search"
            >
              ×
            </button>
          )}
        </div>
      )}

      <div className="header-actions">
        <button className="button-primary" onClick={onAddMovie}>
          Add movie
        </button>
        <button className="button-quiet" onClick={onLogOut}>
          Log out
        </button>
      </div>
    </header>
  );
}
