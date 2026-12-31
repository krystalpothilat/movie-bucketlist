import React, { useState } from 'react';
import { createTypedMovie, MAX_TITLE_LENGTH } from './typedMovie';

// More than this and the names on the wheel get hard to read
const QUICK_FILL_SIZE = 12;

const pickRandom = (movies, count) => {
  const pool = [...movies];
  const picked = [];
  while (picked.length < count && pool.length > 0) {
    const index = Math.floor(Math.random() * pool.length);
    picked.push(...pool.splice(index, 1));
  }
  return picked;
};

const getQuickFillLabel = (count, unseenCount) => {
  if (count < unseenCount) return `Add ${count} random unseen movies`;
  return count === 1 ? 'Add 1 unseen movie' : `Add all ${count} unseen movies`;
};

const sortByTitle = (movies) =>
  [...movies].sort((a, b) => a.title.localeCompare(b.title));

const WheelPicker = ({
  listMovies,
  wheelMovies,
  onAdd,
  onRemove,
  onClear,
  canAddToList,
  onAddToList,
  isOpen,
  onClose,
}) => {
  const [tab, setTab] = useState(wheelMovies.length > 0 ? 'wheel' : 'all');
  const [search, setSearch] = useState('');

  const wheelIds = new Set(wheelMovies.map((movie) => movie.movieId));
  const query = search.trim().toLowerCase();
  const foundMovies = sortByTitle(
    listMovies.filter((movie) => movie.title.toLowerCase().includes(query))
  );

  // Text that isn't a movie we already show can go on the wheel as it is
  const canAddTyped =
    query !== '' &&
    ![...listMovies, ...wheelMovies].some(
      (movie) => movie.title.toLowerCase() === query
    );

  const addTyped = () => {
    onAdd([createTypedMovie(search.trim())]);
    setSearch('');
    setTab('wheel');
  };

  const unseen = listMovies.filter(
    (movie) => !movie.seen && !wheelIds.has(movie.movieId)
  );
  const quickFillCount = Math.min(
    unseen.length,
    Math.max(QUICK_FILL_SIZE - wheelMovies.length, 0)
  );

  return (
    <section
      className={`wheel-picker ${isOpen ? 'open' : ''}`}
      aria-label="Movies"
    >
      <div className="wheel-picker-top">
        <button
          className="wheel-tab"
          aria-pressed={tab === 'wheel'}
          onClick={() => setTab('wheel')}
        >
          On the wheel ({wheelMovies.length})
        </button>
        <button
          className="wheel-tab"
          aria-pressed={tab === 'all'}
          onClick={() => setTab('all')}
        >
          All movies
        </button>
        <button className="button-primary wheel-picker-done" onClick={onClose}>
          Done
        </button>
      </div>

      {tab === 'wheel' ? (
        <>
          <ul className="wheel-on-list">
            {sortByTitle(wheelMovies).map((movie) => (
              <li key={movie.movieId}>
                <span className="wheel-on-title">{movie.title}</span>
                {movie.isTyped && canAddToList && (
                  <button
                    className="button-quiet wheel-add-to-list"
                    aria-label={`Add ${movie.title} to list`}
                    onClick={() => onAddToList(movie)}
                  >
                    Add to list
                  </button>
                )}
                <button
                  className="wheel-remove"
                  aria-label={`Remove ${movie.title}`}
                  onClick={() => onRemove(movie)}
                >
                  ×
                </button>
              </li>
            ))}
          </ul>
          {wheelMovies.some((movie) => movie.isTyped) && (
            <p className="wheel-typed-note">
              Movies you type in aren’t saved with the wheel. Add them to your
              list to keep them.
            </p>
          )}
          {wheelMovies.length > 0 ? (
            <button className="button-quiet wheel-clear" onClick={onClear}>
              Clear all
            </button>
          ) : (
            <p>Nothing here yet. Pick some from All movies.</p>
          )}
        </>
      ) : (
        <>
          <input
            type="text"
            className="wheel-picker-search"
            placeholder="Find a movie or type anything"
            aria-label="Find a movie or type anything"
            maxLength={MAX_TITLE_LENGTH}
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && canAddTyped && !foundMovies.length) {
                addTyped();
              }
            }}
          />

          {canAddTyped && (
            <button className="wheel-quick-fill" onClick={addTyped}>
              Put “{search.trim()}” on the wheel
            </button>
          )}

          {!query && quickFillCount > 0 && (
            <button
              className="wheel-quick-fill"
              onClick={() => onAdd(pickRandom(unseen, quickFillCount))}
            >
              {getQuickFillLabel(quickFillCount, unseen.length)}
            </button>
          )}

          <div className="wheel-picker-movies">
            {foundMovies.map((movie) => (
              <label key={movie.movieId} className="wheel-picker-movie">
                <input
                  type="checkbox"
                  checked={wheelIds.has(movie.movieId)}
                  onChange={(e) =>
                    e.target.checked ? onAdd([movie]) : onRemove(movie)
                  }
                />
                <span>{movie.title}</span>
                {movie.seen && <span className="wheel-picker-seen">Seen</span>}
              </label>
            ))}
            {foundMovies.length === 0 && (
              <p>
                {query ? 'Not in this list.' : 'Add movies to this list first.'}
              </p>
            )}
          </div>
        </>
      )}
    </section>
  );
};

export default WheelPicker;
