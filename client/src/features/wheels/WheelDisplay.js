import React, { useState, useMemo, useEffect, useRef } from 'react';
import '../../styles/WheelDisplay.css';
import WheelSlice from './WheelSlice';
import ToastMessage from '../../app/components/ToastMessage';
import { ApiFetch } from '../../app/utils/ApiFetch';

const COLORS = [
  { bg: '#B5D4F4', text: '#0C447C' },
  { bg: '#9FE1CB', text: '#085041' },
  { bg: '#FAC775', text: '#633806' },
  { bg: '#F4C0D1', text: '#72243E' },
  { bg: '#CECBF6', text: '#3C3489' },
  { bg: '#C0DD97', text: '#27500A' },
  { bg: '#F0997B', text: '#712B13' },
  { bg: '#5DCAA5', text: '#04342C' },
];

const SPIN_DURATION_MS = 4000;

// The API nests each movie's details; the wheel only needs its id and title
const toWheel = ({ id, name, movies }) => ({
  id,
  name,
  movies: (movies || []).map(({ movieId, movie }) => ({
    movieId,
    title: movie?.title || '',
  })),
});

const WheelDisplay = ({ allMovies = [], allWheels = [], setAllWheels }) => {
  const [draftWheels, setDraftWheels] = useState([]);
  const [activeWheelDisplayId, setActiveWheelDisplayId] = useState(null);
  const [activeDraftId, setActiveDraftId] = useState(null);
  const [wheelMovies, setWheelDisplayMovies] = useState([]);
  const [wheelName, setWheelDisplayName] = useState('');
  const [movieSearch, setMovieSearch] = useState('');
  const [spinning, setSpinning] = useState(false);
  const [rotation, setRotation] = useState(0);
  const [result, setResult] = useState(null);
  const [newWheelDisplayMode, setNewWheelDisplayMode] = useState(false);
  const [newWheelDisplayName, setNewWheelDisplayName] = useState('');
  const [toastAction, setToastAction] = useState(null);
  const [saving, setSaving] = useState(false);
  const spinTimerRef = useRef(null);

  const RADIUS = 200;
  const PADDING = 20;
  const SIZE = (RADIUS + PADDING) * 2;
  const CENTER = SIZE / 2;

  const savedWheelDisplays = useMemo(() => allWheels.map(toWheel), [allWheels]);

  // Filter movies based on search
  const filteredMovies = useMemo(() => {
    const q = movieSearch.trim().toLowerCase();
    return allMovies
      .filter((m) => (m.title || '').toLowerCase().includes(q))
      .sort((a, b) => (a.title || '').localeCompare(b.title || ''));
  }, [allMovies, movieSearch]);

  useEffect(() => () => clearTimeout(spinTimerRef.current), []);

  // Keep the open draft in step with the editor
  useEffect(() => {
    if (!activeDraftId) return;

    setDraftWheels((prev) =>
      prev.map((d) =>
        d.draftId === activeDraftId
          ? { ...d, name: wheelName, movies: wheelMovies }
          : d
      )
    );
  }, [wheelName, wheelMovies, activeDraftId]);

  const showToast = (type) => setToastAction({ type });

  // Any change to the wheel cancels a spin, so it can't land on an old slice
  const resetSpin = () => {
    clearTimeout(spinTimerRef.current);
    setSpinning(false);
    setResult(null);
  };

  const isInWheelDisplay = (movie) =>
    wheelMovies.some((m) => m.movieId === movie.movieId);

  const toggleMovie = ({ movieId, title }) => {
    setWheelDisplayMovies((prev) =>
      prev.some((m) => m.movieId === movieId)
        ? prev.filter((m) => m.movieId !== movieId)
        : [...prev, { movieId, title }]
    );
    resetSpin();
  };

  // Spin logic
  const spin = () => {
    if (wheelMovies.length < 2 || spinning) return;
    setResult(null);
    setSpinning(true);

    const extraSpins = 5 + Math.floor(Math.random() * 5);
    const targetAngle = 360 * extraSpins + Math.random() * 360;
    const newRotation = rotation + targetAngle;

    setRotation(newRotation);

    spinTimerRef.current = setTimeout(() => {
      setSpinning(false);

      // Which slice owns that angle?
      const winnerIndex = getWinnerIndex(newRotation, wheelMovies.length);
      setResult(wheelMovies[winnerIndex]);
    }, SPIN_DURATION_MS);
  };

  const clearAll = () => {
    setWheelDisplayMovies([]);
    setRotation(0);
    resetSpin();
  };

  const loadWheelDisplay = (wheel) => {
    setActiveWheelDisplayId(wheel.id || null);
    setActiveDraftId(wheel.draftId || null);
    setWheelDisplayName(wheel.name);
    setWheelDisplayMovies(wheel.movies);
    setRotation(0);
    resetSpin();
  };

  const closeWheel = () => loadWheelDisplay({ id: null, name: '', movies: [] });

  const createNewWheelDisplay = () => {
    if (!newWheelDisplayName.trim()) return;

    const newDraft = {
      draftId: Date.now().toString(),
      name: newWheelDisplayName.trim(),
      movies: [],
    };

    setDraftWheels((prev) => [...prev, newDraft]);
    loadWheelDisplay(newDraft);

    setNewWheelDisplayMode(false);
    setNewWheelDisplayName('');
  };

  const getWheelDisplayFontSize = (movies) => {
    if (!movies.length) return 13;
    const boxW = RADIUS - 5 - 20 - 5; // 115
    const longestTitle = movies.reduce(
      (max, m) => (m.title.length > max.length ? m.title : max),
      ''
    );
    for (let size = 13; size >= 9; size--) {
      if (longestTitle.length * (size * 0.52) <= boxW) return size;
    }
    return 9;
  };

  const getWinnerIndex = (rotation, total) => {
    const segAngle = 360 / total;

    const normalizedRotation = ((rotation % 360) + 360) % 360;

    // convert wheel rotation into "what angle is at the top pointer"
    const pointerAngle = (360 - normalizedRotation) % 360;

    let winnerIndex = 0;
    let smallestDistance = Infinity;

    for (let i = 0; i < total; i++) {
      const sliceCenter = i * segAngle + segAngle / 2;

      const distance = Math.abs(
        ((sliceCenter - pointerAngle + 540) % 360) - 180
      );

      if (distance < smallestDistance) {
        smallestDistance = distance;
        winnerIndex = i;
      }
    }

    return winnerIndex;
  };

  /// API FUNCTIONS

  const handleSaveWheel = async () => {
    if (wheelMovies.length === 0) {
      // Saving an emptied wheel deletes it
      if (activeWheelDisplayId) await deleteWheel({ id: activeWheelDisplayId });
      else showToast('no_movies');
      return;
    }

    await saveWheel();
  };

  // Creates the wheel, or updates it if it was saved before
  const saveWheel = async () => {
    const path = activeWheelDisplayId
      ? `/api/wheels/update-wheel/${activeWheelDisplayId}`
      : '/api/wheels/save-wheel';

    setSaving(true);
    try {
      const response = await ApiFetch(path, {
        method: 'POST',
        body: JSON.stringify({
          name: wheelName,
          movies: wheelMovies.map((movie, i) => ({
            movieId: movie.movieId,
            color: i % COLORS.length,
          })),
        }),
      });

      if (!response.ok) {
        console.error('Error saving wheel:', await response.text());
        showToast('save_failed');
        return;
      }

      const savedWheel = await response.json();

      if (activeWheelDisplayId) {
        setAllWheels((prev) =>
          prev.map((w) => (w.id === savedWheel.id ? savedWheel : w))
        );
        setWheelDisplayName(savedWheel.name);
        showToast('updated');
      } else {
        setAllWheels((prev) => [...prev, savedWheel]);
        setDraftWheels((prev) =>
          prev.filter((d) => d.draftId !== activeDraftId)
        );
        loadWheelDisplay(toWheel(savedWheel));
        showToast('saved');
      }
    } catch (error) {
      console.error('Error saving wheel:', error);
      showToast('save_failed');
    } finally {
      setSaving(false);
    }
  };

  const deleteWheel = async (wheel) => {
    // Drafts only exist in the browser
    if (wheel.draftId) {
      setDraftWheels((prev) => prev.filter((d) => d.draftId !== wheel.draftId));
      if (activeDraftId === wheel.draftId) closeWheel();
      showToast('draft_deleted');
      return;
    }

    try {
      const response = await ApiFetch(`/api/wheels/delete-wheel/${wheel.id}`, {
        method: 'DELETE',
      });

      if (!response.ok) {
        console.error('Error deleting wheel:', await response.text());
        showToast('delete_failed');
        return;
      }

      setAllWheels((prev) => prev.filter((w) => w.id !== wheel.id));
      if (activeWheelDisplayId === wheel.id) closeWheel();
      showToast('deleted');
    } catch (error) {
      console.error('Error deleting wheel:', error);
      showToast('delete_failed');
    }
  };

  return (
    <div className="wheel-display-container">
      <ToastMessage action={toastAction} />

      {/* Left panel: saved wheels */}
      <div className="wd-panel wd-panel-left">
        <div className="wd-panel-header">Saved wheels</div>
        <div className="wd-panel-body">
          {savedWheelDisplays.map((wheel) => (
            <div
              key={wheel.id}
              className={`wd-saved-item ${wheel.id === activeWheelDisplayId ? 'active' : ''}`}
              onClick={() => loadWheelDisplay(wheel)}
            >
              <div className="wd-saved-data">
                <div className="wd-saved-name">{wheel.name}</div>
                <div className="wd-saved-count">
                  {wheel.movies.length} movies
                </div>
              </div>
              <button
                className="wd-delete-btn"
                onClick={(e) => {
                  e.stopPropagation();
                  deleteWheel(wheel);
                }}
              >
                ✕
              </button>
            </div>
          ))}

          {draftWheels.map((wheel) => (
            <div
              key={wheel.draftId}
              className={`wd-saved-item ${wheel.draftId === activeDraftId ? 'active' : ''}`}
              onClick={() => loadWheelDisplay(wheel)}
            >
              <div className="wd-saved-data">
                <div className="wd-saved-name">{wheel.name} (draft)</div>
                <div className="wd-saved-count">
                  {wheel.movies.length} movies
                </div>
              </div>
              <button
                className="wd-delete-btn"
                onClick={(e) => {
                  e.stopPropagation();
                  deleteWheel(wheel);
                }}
              >
                ✕
              </button>
            </div>
          ))}

          {newWheelDisplayMode ? (
            <div className="wd-new-wheel-form">
              <input
                className="wd-input"
                placeholder="Create a wheel picker"
                value={newWheelDisplayName}
                onChange={(e) => setNewWheelDisplayName(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && createNewWheelDisplay()}
                autoFocus
              />
              <div className="wd-new-wheel-actions">
                <button className="wd-btn-sm" onClick={createNewWheelDisplay}>
                  Create
                </button>
                <button
                  className="wd-btn-sm wd-btn-ghost"
                  onClick={() => {
                    setNewWheelDisplayMode(false);
                    setNewWheelDisplayName('');
                  }}
                >
                  Cancel
                </button>
              </div>
            </div>
          ) : (
            <button
              className="wd-new-wheel-btn"
              onClick={() => setNewWheelDisplayMode(true)}
            >
              + New Wheel
            </button>
          )}
        </div>
      </div>

      {/* Center panel: wheel */}
      <div className="wd-panel wd-panel-center">
        <div className="wd-panel-header">
          <input
            className="wd-wheel-name-input"
            value={wheelName}
            onChange={(e) => setWheelDisplayName(e.target.value)}
            placeholder="Create a picker wheel"
          />
        </div>
        <div className="wd-wrap" style={{ maxWidth: SIZE }}>
          <svg viewBox={`0 0 ${SIZE} ${SIZE}`} className="wd-wheel-svg">
            <g
              className="wheel"
              transform={`translate(${CENTER}, ${CENTER}) rotate(${rotation})`}
            >
              {/* EMPTY STATE */}
              {wheelMovies.length === 0 ? (
                <>
                  <circle
                    className="wd-wheel-empty-circle"
                    cx="0"
                    cy="0"
                    r={RADIUS}
                  />
                  <text
                    x="0"
                    y="-5"
                    textAnchor="middle"
                    className="wd-wheel-empty-text"
                  >
                    Add movies
                  </text>
                  <text
                    x="0"
                    y="15"
                    textAnchor="middle"
                    className="wd-wheel-empty-text"
                  >
                    from the right →
                  </text>
                </>
              ) : (
                <>
                  {/* SLICES */}
                  {wheelMovies.map((movie, i) => (
                    <WheelSlice
                      key={movie.movieId}
                      index={i}
                      total={wheelMovies.length}
                      radius={RADIUS}
                      movie={movie}
                      fontSize={getWheelDisplayFontSize(wheelMovies)}
                      color={COLORS[i % COLORS.length]}
                    />
                  ))}

                  {/* CENTER HUB */}
                  <circle
                    className="wd-wheel-center-circle"
                    cx="0"
                    cy="0"
                    r="10"
                  />
                </>
              )}
            </g>
            <polygon
              className="wd-wheel-pointer"
              points={`${CENTER},${PADDING + 20} 
         ${CENTER - 15},${PADDING - 10} 
         ${CENTER + 15},${PADDING - 10}`}
            />
          </svg>
        </div>

        <div className="wd-actions">
          <div className="wd-spin-container">
            <button
              className="wd-spin-btn"
              onClick={spin}
              disabled={spinning || wheelMovies.length < 2}
            >
              {spinning ? 'Spinning…' : 'Spin the wheel'}
            </button>
            <div className="wd-result">
              <span className="wd-result-label">Tonight's pick:</span>
              <span className="wd-result-title">
                {result?.title || '------'}
              </span>
            </div>
          </div>

          <div className="wd-action-row">
            <button
              className="wd-btn-secondary"
              onClick={handleSaveWheel}
              disabled={saving}
            >
              {saving ? 'Saving…' : 'Save wheel'}
            </button>
            <button className="wd-btn-secondary" onClick={clearAll}>
              Clear all
            </button>
          </div>
        </div>
      </div>

      {/* Right panel: movie picker */}
      <div className="wd-panel wd-panel-right">
        <div className="wd-panel-header">
          <span>Add movies</span>
          <span className="wd-count-badge">{wheelMovies.length} added</span>
        </div>
        <div className="wd-panel-body">
          <input
            className="wd-movie-search"
            placeholder="Search movies…"
            value={movieSearch}
            onChange={(e) => setMovieSearch(e.target.value)}
          />
          {/* Divider + pinned section */}
          {wheelMovies.length > 0 && (
            <>
              <div className="wd-divider" />

              <div className="wd-pinned-movies">
                {wheelMovies.map((movie) => (
                  <div
                    key={movie.movieId}
                    className={`wd-movie-item`}
                    onClick={() => toggleMovie(movie)}
                  >
                    <span className="wd-movie-title pinned ">
                      {movie.title}
                    </span>
                    <span className="wd-add-icon pinned">×</span>
                  </div>
                ))}
              </div>

              <div className="wd-divider" />
            </>
          )}
          {filteredMovies.length === 0 ? (
            <p className="wd-no-results">No movies found</p>
          ) : null}
          {filteredMovies.map((movie) => {
            const added = isInWheelDisplay(movie);
            return (
              <div
                key={movie.movieId}
                className={`wd-movie-item ${added ? 'added' : ''}`}
                onClick={() => toggleMovie(movie)}
              >
                <span className="wd-movie-title">{movie.title}</span>
                <span className="wd-add-icon">{added ? '✓' : '+'}</span>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};

export default WheelDisplay;
