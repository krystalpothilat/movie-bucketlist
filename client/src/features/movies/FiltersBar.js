import React from 'react';
import '../../styles/FiltersBar.css';

const SORT_OPTIONS = [
  { value: 'alphabetical', label: 'Alphabetical' },
  { value: 'rating', label: 'Your Rating' },
];

const VIEWS = [
  { value: 'grid', label: 'Movies' },
  { value: 'wheel', label: 'Wheel' },
];

const getGenreLabel = (genreTypes) => {
  if (genreTypes.length === 0) return 'Genre';
  if (genreTypes.length === 1) return genreTypes[0];
  return `${genreTypes.length} genres`;
};

export default function FiltersBar({
  children,
  // LIST
  listName,
  movies,
  listPanelOpen,
  toggleListPanel,

  // VIEW
  viewType,
  setViewType,

  // SORT
  sortBy,
  setSortBy,

  // GENRES
  genres,
  genreTypes,
  handleGenreTypeChange,
  genreDropdownOpen,
  toggleGenreDropdown,
  genreReset,
  genreDropdownRef,

  // SEEN
  seenToggle,
  setSeenToggle,
}) {
  const seenCount = movies?.filter((movie) => movie.seen).length;

  return (
    <div className="toolbar">
      <div className="toolbar-list">
        <button
          className="list-switcher"
          onClick={toggleListPanel}
          aria-expanded={listPanelOpen}
          title="My lists"
        >
          <span className="list-switcher-name">{listName || 'My lists'}</span>
          <svg
            className="list-switcher-arrow"
            width="14"
            height="9"
            viewBox="0 0 14 9"
            aria-hidden="true"
          >
            <path d="M1 1l6 6 6-6" />
          </svg>
        </button>
        {movies?.length > 0 && (
          <p className="seen-count">
            {seenCount} of {movies.length} seen
          </p>
        )}
      </div>

      {children}

      {viewType !== 'wheel' && (
        <div className="filters">
          <select
            id="sortBySelect"
            className="filter-control"
            aria-label="Sort by"
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value)}
          >
            {SORT_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>

          <div className="genre-filter" ref={genreDropdownRef}>
            <button
              className="filter-control"
              onClick={toggleGenreDropdown}
              aria-expanded={genreDropdownOpen}
            >
              {getGenreLabel(genreTypes)}
            </button>

            {genreDropdownOpen && (
              <div className="genre-menu">
                {genres.map((genre) => (
                  <label key={genre.value} className="genre-option">
                    <input
                      type="checkbox"
                      value={genre.value}
                      checked={genreTypes.includes(genre.value)}
                      onChange={handleGenreTypeChange}
                    />
                    {genre.label}
                  </label>
                ))}
                <button
                  className="genre-clear"
                  onClick={genreReset}
                  disabled={genreTypes.length === 0}
                >
                  Clear genres
                </button>
              </div>
            )}
          </div>

          <select
            className="filter-control"
            aria-label="Seen"
            value={seenToggle || ''}
            onChange={(e) => setSeenToggle(e.target.value || null)}
          >
            <option value="">{seenToggle ? 'Show all' : 'Seen'}</option>
            <option value="yes">Seen: Yes</option>
            <option value="no">Seen: No</option>
          </select>
        </div>
      )}

      <div className="view-switch">
        {VIEWS.map((view) => (
          <button
            key={view.value}
            className="view-switch-option"
            data-label={view.label}
            aria-pressed={viewType === view.value}
            onClick={() => setViewType(view.value)}
          >
            {view.label}
          </button>
        ))}
      </div>
    </div>
  );
}
