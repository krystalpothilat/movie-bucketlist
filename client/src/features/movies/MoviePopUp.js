import React, { useState, useRef } from 'react';
import '../../styles/MoviePopUp.css';
import { imgs } from '../../assets/imgs';
import { ApiFetch } from '../../app/utils/ApiFetch';

const Star = ({ star, currentRating, onClick, onDoubleClick }) => {
  // full, half, or empty
  const isFull = currentRating >= star;
  const isHalf = !isFull && currentRating === star - 0.5;

  return (
    <button
      className="star-btn"
      onClick={onClick}
      onDoubleClick={onDoubleClick}
    >
      {/* base: empty gray star */}
      <span className="star-base">★</span>
      {/* overlay: gold, clipped to left 100% (full) or 50% (half) */}
      {(isFull || isHalf) && (
        <span className="star-fill" style={{ width: isFull ? '100%' : '50%' }}>
          ★
        </span>
      )}
    </button>
  );
};

const EMPTY_MOVIE = {
  title: '',
  description: '',
  genre: [],
  imdb_link: '',
  year: '',
  image: '',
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
}) => {
  const [addMovieTitle, setAddMovieTitle] = useState('');
  const [currentRating, setCurrentRating] = useState(rating ?? null);
  const [currentSeen, setCurrentSeen] = useState(seen ?? false);
  const [currentNotes, setCurrentNotes] = useState(notes ?? '');
  const [saving, setSaving] = useState(false);
  const clickTimerRef = useRef(null);
  const [error, setError] = useState('');
  const [newMovieData, setNewMovieData] = useState(EMPTY_MOVIE);

  const handleInputChange = (e) => setAddMovieTitle(e.target.value);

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

    setSaving(true);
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
      setSaving(false);
    }
  };

  const deleteMovie = async () => {
    setSaving(true);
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
      setSaving(false);
    }
  };

  const addMovie = async () => {
    if (!listId) {
      setError('Create a list first, then add movies to it.');
      return;
    }

    setSaving(true);
    setError('');
    try {
      const response = await ApiFetch('/api/movies/add-movie', {
        method: 'POST',
        body: JSON.stringify({
          title: newMovieData.title,
          poster: newMovieData.image,
          genre: newMovieData.genre,
          year: newMovieData.year,
          listId,
        }),
      });

      if (response.ok) {
        await refreshMovies(listId, true);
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
      setSaving(false);
    }
  };

  const searchMovie = async (newTitle) => {
    if (!newTitle.trim()) return;
    setError('');
    setNewMovieData(EMPTY_MOVIE);
    try {
      const apiKey = process.env.REACT_APP_OMDB_API_KEY;
      if (!apiKey) {
        console.error('OMDB API key is missing');
        setError('Movie search is unavailable right now.');
        return;
      }
      const response = await fetch(
        `https://www.omdbapi.com/?apikey=${apiKey}&t=${encodeURIComponent(newTitle.trim())}`
      );
      const data = await response.json();
      if (data.Response === 'True') {
        setNewMovieData({
          title: data.Title,
          description: data.Plot,
          genre: data.Genre.split(', '),
          imdb_link: `https://www.imdb.com/title/${data.imdbID}/`,
          image: data.Poster === 'N/A' ? '' : data.Poster,
          year: data.Year,
        });
      } else {
        setError(data.Error || 'Movie not found!');
      }
    } catch (err) {
      console.error('Error fetching movie data:', err);
      setError('Could not search for movies. Try again.');
    }
  };

  const handleKeyDown = (event) => {
    if (event.key === 'Enter') {
      event.preventDefault();
      document.getElementById('submit-button').click();
    }
  };

  const displayImage = addMovieBool ? newMovieData.image : image;
  const displayTitle = addMovieBool ? newMovieData.title : title;
  const displayDescription = addMovieBool
    ? newMovieData.description
    : description;
  const displayGenre = addMovieBool ? newMovieData.genre : genre;
  const displayImdbLink = addMovieBool ? newMovieData.imdb_link : imdbLink;

  const resolvedImage =
    displayImage && displayImage.trim() !== '' && displayImage !== 'N/A'
      ? displayImage
      : imgs.gray_temp_img;

  return (
    <div
      className={`pop-up ${currentSeen && !addMovieBool ? 'seen' : ''}`}
      id="reg-pop-up"
    >
      <img
        src={resolvedImage}
        alt={displayTitle}
        className="pop-up-image"
        onError={(e) => {
          e.target.onerror = null;
          e.target.src = imgs.gray_temp_img;
        }}
      />
      <button className="close-button" onClick={onClose}>
        ×
      </button>

      <div className="pop-up-content">
        {addMovieBool && (
          <div className="new-movie-input-container">
            <input
              type="text"
              placeholder="Enter movie name"
              value={addMovieTitle}
              onChange={handleInputChange}
              onKeyDown={handleKeyDown}
            />
            <button
              onClick={() => searchMovie(addMovieTitle)}
              id="submit-button"
            >
              Submit
            </button>
          </div>
        )}

        <div className="pop-up-info-container">
          <h2 className="pop-up-title">{displayTitle}</h2>

          {displayDescription && (
            <p className="pop-up-info" id="pop-up-desc">
              {displayDescription}
            </p>
          )}

          {displayGenre?.length > 0 && (
            <p className="pop-up-info" id="pop-up-genre">
              <span className="label">Genre:</span> {displayGenre.join(', ')}
            </p>
          )}

          {displayImdbLink && (
            <a
              href={displayImdbLink}
              target="_blank"
              rel="noopener noreferrer"
              id="imdb-link"
            >
              IMDb
            </a>
          )}

          {error && (
            <p className="pop-up-error" role="alert">
              {error}
            </p>
          )}

          {addMovieBool && newMovieData.title && (
            <button
              className="add-movie-confirm-button"
              onClick={addMovie}
              disabled={saving}
            >
              {saving ? 'Adding...' : 'Add Movie'}
            </button>
          )}

          {!addMovieBool && (
            <div className="user-controls">
              <div className="control-row">
                <span className="control-label">Seen</span>
                <div className="toggle-group">
                  <button
                    className={`toggle-btn ${currentSeen ? 'active' : ''}`}
                    onClick={() => setCurrentSeen(true)}
                  >
                    Yes
                  </button>
                  <button
                    className={`toggle-btn ${!currentSeen ? 'active' : ''}`}
                    onClick={() => setCurrentSeen(false)}
                  >
                    No
                  </button>
                </div>
              </div>

              <div className="control-row">
                <span className="control-label">Your Rating</span>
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

              <div className="control-row control-row--notes">
                <span className="control-label">Notes</span>
                <textarea
                  className="notes-input"
                  value={currentNotes}
                  onChange={(e) => setCurrentNotes(e.target.value)}
                  placeholder="Add notes..."
                />
              </div>

              <div className="controls-footer">
                <button
                  className="save-btn"
                  onClick={saveAll}
                  disabled={saving}
                >
                  {saving ? 'Saving...' : 'Save'}
                </button>
                <button
                  className="delete-btn"
                  onClick={deleteMovie}
                  disabled={saving}
                >
                  Delete
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default MoviePopUp;
