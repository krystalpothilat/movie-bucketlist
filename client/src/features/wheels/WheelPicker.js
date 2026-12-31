import React, { useMemo, useState } from 'react';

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

const WheelPicker = ({
  listMovies,
  wheelMovies,
  onToggle,
  onAdd,
  onClear,
  isOpen,
  onClose,
}) => {
  const [search, setSearch] = useState('');

  const wheelIds = new Set(wheelMovies.map((movie) => movie.movieId));

  // The open list, plus movies on the wheel that came from another list
  const shownMovies = useMemo(() => {
    const listIds = new Set(listMovies.map((movie) => movie.movieId));
    const query = search.trim().toLowerCase();
    return [
      ...listMovies,
      ...wheelMovies.filter((movie) => !listIds.has(movie.movieId)),
    ]
      .filter((movie) => movie.title.toLowerCase().includes(query))
      .sort((a, b) => a.title.localeCompare(b.title));
  }, [listMovies, wheelMovies, search]);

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
      aria-label="Choose movies"
    >
      <div className="wheel-picker-top">
        <h3 className="wheel-picker-title">
          {wheelMovies.length} on the wheel
        </h3>
        <button
          className="button-quiet"
          onClick={onClear}
          disabled={wheelMovies.length === 0}
        >
          Clear all
        </button>
        <button className="button-primary wheel-picker-done" onClick={onClose}>
          Done
        </button>
      </div>

      <input
        type="text"
        className="wheel-picker-search"
        placeholder="Find a movie"
        aria-label="Find a movie for the wheel"
        value={search}
        onChange={(e) => setSearch(e.target.value)}
      />

      {quickFillCount > 0 && (
        <button
          className="wheel-quick-fill"
          onClick={() => onAdd(pickRandom(unseen, quickFillCount))}
        >
          {getQuickFillLabel(quickFillCount, unseen.length)}
        </button>
      )}

      <div className="wheel-picker-movies">
        {shownMovies.map((movie) => (
          <label key={movie.movieId} className="wheel-picker-movie">
            <input
              type="checkbox"
              checked={wheelIds.has(movie.movieId)}
              onChange={() => onToggle(movie)}
            />
            <span>{movie.title}</span>
            {movie.seen && <span className="wheel-picker-seen">Seen</span>}
          </label>
        ))}
        {shownMovies.length === 0 && (
          <p>
            {search.trim()
              ? 'No movies match.'
              : 'Add movies to this list first.'}
          </p>
        )}
      </div>
    </section>
  );
};

export default WheelPicker;
