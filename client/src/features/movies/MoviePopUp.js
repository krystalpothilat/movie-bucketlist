import React, { useEffect, useState, useRef } from 'react';
import '../../styles/MoviePopUp.css';
import MovieSearch from './MovieSearch';
import Poster from './Poster';
import { ApiFetch } from '../../app/utils/ApiFetch';

const Star = ({ star, currentRating, onClick, onDoubleClick }) => {
  // full, half, or empty
  const isFull = currentRating >= star;
  const isHalf = !isFull && currentRating === star - 0.5;

  return (
    <button
      className="star-btn"
      aria-label={`${star} ${star === 1 ? 'star' : 'stars'}`}
      onClick={onClick}
      onDoubleClick={onDoubleClick}
    >
      {/* base: empty gray star */}
      <span className="star-base">★</span>
      {/* overlay: gold, clipped to left 100% (full) or 50% (half) */}
      {(isFull || isHalf) && (
        <span className="star-fill-area">
          <span
            className="star-fill"
            style={{ width: isFull ? '100%' : '50%' }}
          >
            ★
          </span>
        </span>
      )}
    </button>
  );
};

// 4xx responses carry a message meant for the user; 5xx ones do not
const getErrorMessage = async (response, fallback) =>
  response.status < 500 ? (await response.text()) || fallback : fallback;

const MoviePopUp = ({
  title,
  movieId,
  image,
  listId,
  refreshMovies,
  description,
  genre,
  imdbLink,
  seen,
  rating,
  notes,
  onClose,
  onUpdate,
  addMovieBool,
  listMovies,
  initialQuery,
  onAdded,
}) => {
  const [currentRating, setCurrentRating] = useState(rating ?? null);
  const [currentSeen, setCurrentSeen] = useState(seen ?? false);
  const [currentNotes, setCurrentNotes] = useState(notes ?? '');
  const [pendingAction, setPendingAction] = useState(null); // 'save', 'delete' or 'add'
  const clickTimerRef = useRef(null);
  const [error, setError] = useState('');
  const [newMovie, setNewMovie] = useState(null);

  // single click: full → half → clear cycle
  const handleStarClick = (star) => {
    if (clickTimerRef.current) return;
    clickTimerRef.current = setTimeout(() => {
      clickTimerRef.current = null;
      setCurrentRating((prev) => {
        if (prev === star) return star - 0.5; // full → half
        if (prev === star - 0.5) return null; // half → clear
        return star; // else → full
      });
    }, 200);
  };

  // double click: jump straight to half
  const handleStarDoubleClick = (star) => {
    clearTimeout(clickTimerRef.current);
    clickTimerRef.current = null;
    setCurrentRating((prev) => (prev === star - 0.5 ? null : star - 0.5));
  };

  const saveAll = async () => {
    const updates = {
      rating: currentRating,
      seen: currentSeen,
      notes: currentNotes,
    };

    setPendingAction('save');
    setError('');
    try {
      const res = await ApiFetch('/api/movies/update-user-data', {
        method: 'POST',
        body: JSON.stringify({ movieId, listId, ...updates }),
      });
      if (res.ok) {
        onUpdate?.(movieId, updates);
        onClose();
      } else {
        setError(await getErrorMessage(res, 'Could not save. Try again.'));
      }
    } catch (err) {
      console.error('Error saving:', err);
      setError('Could not save. Try again.');
    } finally {
      setPendingAction(null);
    }
  };

  const deleteMovie = async () => {
    setPendingAction('delete');
    setError('');
    try {
      const response = await ApiFetch('/api/movies/delete-movie', {
        method: 'POST',
        body: JSON.stringify({
          movieId,
          listId,
        }),
      });

      if (response.ok) {
        await refreshMovies(listId, true);
        onClose();
      } else {
        setError(
          await getErrorMessage(response, 'Could not delete movie. Try again.')
        );
      }
    } catch (err) {
      console.error('Error deleting movie:', err);
      setError('Could not delete movie. Try again.');
    } finally {
      setPendingAction(null);
    }
  };

  const addMovie = async () => {
    if (!listId) {
      setError('Create a list first, then add movies to it.');
      return;
    }

    setPendingAction('add');
    setError('');
    try {
      const response = await ApiFetch('/api/movies/add-movie', {
        method: 'POST',
        body: JSON.stringify({
          tmdbId: newMovie.tmdbId,
          title: newMovie.title,
          poster: newMovie.poster,
          genre: newMovie.genre,
          year: newMovie.year,
          listId,
        }),
      });

      if (response.ok) {
        const added = await response.json();
        await refreshMovies(listId, true);
        onAdded?.(added);
        onClose();
      } else {
        setError(
          await getErrorMessage(response, 'Could not add movie. Try again.')
        );
      }
    } catch (err) {
      console.error('Error adding movie:', err);
      setError('Could not add movie. Try again.');
    } finally {
      setPendingAction(null);
    }
  };

  useEffect(() => {
    const closeOnEscape = (event) => {
      if (event.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', closeOnEscape);
    return () => document.removeEventListener('keydown', closeOnEscape);
  }, [onClose]);

  const handleBackdropMouseDown = (event) => {
    if (event.target === event.currentTarget) onClose();
  };

  const backToResults = () => {
    setNewMovie(null);
    setError('');
  };

  // In add mode there is no movie to show until one is picked
  const shown = addMovieBool
    ? newMovie && { ...newMovie, image: newMovie.poster }
    : { title, image, description, genre, imdbLink };

  return (
    <div className="pop-up-backdrop" onMouseDown={handleBackdropMouseDown}>
      <div
        className={`pop-up ${currentSeen && !addMovieBool ? 'seen' : ''}`}
        role="dialog"
        aria-modal="true"
        aria-label={addMovieBool ? 'Add a movie' : title}
      >
        <div className="pop-up-content">
          <button className="close-button" onClick={onClose} aria-label="Close">
            ×
          </button>

          {addMovieBool && (
            <div className="movie-search" hidden={Boolean(newMovie)}>
              <MovieSearch
                listMovies={listMovies}
                initialQuery={initialQuery}
                onSelect={setNewMovie}
              />
            </div>
          )}

          {shown && (
            <>
              <div className="pop-up-poster">
                <Poster title={shown.title} image={shown.image} />
              </div>

              <div className="pop-up-details">
                <h2 className="pop-up-title">{shown.title}</h2>
                {shown.year && <p>{shown.year}</p>}
                {shown.genre?.length > 0 && <p>{shown.genre.join(', ')}</p>}
                {shown.description && <p>{shown.description}</p>}
                {shown.imdbLink && (
                  <a
                    href={shown.imdbLink}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    See it on IMDb
                  </a>
                )}
              </div>
            </>
          )}

          <div className="pop-up-controls">
            {!addMovieBool && (
              <>
                <div className="control-row">
                  <span className="control-label">Seen it?</span>
                  <div className="toggle-group">
                    <button
                      className="toggle-btn"
                      aria-pressed={currentSeen}
                      onClick={() => setCurrentSeen(true)}
                    >
                      Yes
                    </button>
                    <button
                      className="toggle-btn"
                      aria-pressed={!currentSeen}
                      onClick={() => setCurrentSeen(false)}
                    >
                      No
                    </button>
                  </div>
                </div>

                <div className="control-row">
                  <span className="control-label">Your rating</span>
                  <div className="star-buttons">
                    {[1, 2, 3, 4, 5].map((star) => (
                      <Star
                        key={star}
                        star={star}
                        currentRating={currentRating}
                        onClick={() => handleStarClick(star)}
                        onDoubleClick={() => handleStarDoubleClick(star)}
                      />
                    ))}
                  </div>
                </div>

                <label className="notes">
                  <span className="control-label">Notes</span>
                  <textarea
                    className="notes-input"
                    value={currentNotes}
                    onChange={(e) => setCurrentNotes(e.target.value)}
                    placeholder="Add notes..."
                  />
                </label>
              </>
            )}

            {error && (
              <p className="pop-up-error" role="alert">
                {error}
              </p>
            )}

            {!addMovieBool && (
              <div className="controls-footer">
                <button
                  className="button-primary"
                  onClick={saveAll}
                  disabled={Boolean(pendingAction)}
                >
                  {pendingAction === 'save' ? 'Saving...' : 'Save'}
                </button>
                <button
                  className="button-quiet"
                  onClick={deleteMovie}
                  disabled={Boolean(pendingAction)}
                >
                  {pendingAction === 'delete' ? 'Deleting...' : 'Delete'}
                </button>
              </div>
            )}

            {newMovie && (
              <div className="controls-footer">
                <button
                  className="button-primary"
                  onClick={addMovie}
                  disabled={Boolean(pendingAction)}
                >
                  {pendingAction === 'add' ? 'Adding...' : 'Add movie'}
                </button>
                <button
                  className="button-quiet"
                  onClick={backToResults}
                  disabled={Boolean(pendingAction)}
                >
                  Back to results
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default MoviePopUp;
