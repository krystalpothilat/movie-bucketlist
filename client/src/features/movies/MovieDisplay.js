import React, { useState, useRef, useMemo, useEffect } from 'react';
import MovieCard from './MovieCard';
import MoviePopUp from './MoviePopUp';
import '../../styles/MovieDisplay.css';

const byTitle = (a, b) => (a.title || '').localeCompare(b.title || '');

const MovieDisplay = ({
  sortBy,
  genres,
  searchTitle,
  seenToggle,
  selectedListId,
  canEdit,
  moviesByList,
  setMoviesByList,
  refreshMovies,
}) => {
  const [selectedMovie, setSelectedMovie] = useState(null);

  const popupRef = useRef(null);

  useEffect(() => {
    function handleClickOutside(event) {
      if (popupRef.current && !popupRef.current.contains(event.target)) {
        setSelectedMovie(null);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, []);

  const currentMovies = useMemo(() => {
    // Get current movies based on selected list or all
    const allMovies = selectedListId
      ? moviesByList[selectedListId] || []
      : moviesByList.all || [];

    if (!allMovies) return [];
    let filtered = [...allMovies];

    if (genres && genres.length > 0) {
      filtered = filtered.filter(
        (movie) => movie.genre && genres.some((g) => movie.genre.includes(g))
      );
    }

    if (seenToggle === 'yes') filtered = filtered.filter((movie) => movie.seen);
    else if (seenToggle === 'no')
      filtered = filtered.filter((movie) => !movie.seen);

    if (searchTitle && searchTitle.trim()) {
      const query = searchTitle.trim().toLowerCase();
      filtered = filtered.filter(
        (movie) =>
          typeof movie.title === 'string' &&
          movie.title.toLowerCase().includes(query)
      );
    }

    const isSearching = Boolean(searchTitle && searchTitle.trim());

    if (!isSearching && sortBy === 'rating') {
      // Highest first; unrated movies go last
      filtered.sort(
        (a, b) => (b.rating ?? -1) - (a.rating ?? -1) || byTitle(a, b)
      );
    } else {
      filtered.sort(byTitle);
    }

    return filtered;
  }, [moviesByList, selectedListId, genres, seenToggle, searchTitle, sortBy]);

  const handleCardClick = (movie) => setSelectedMovie(movie);
  const handleClosePopUp = () => setSelectedMovie(null);

  const handleMovieUpdate = (movieId, updates) => {
    const listId = selectedListId || 'all';

    setMoviesByList((prev) => {
      const newState = { ...prev };

      if (newState[listId]) {
        newState[listId] = newState[listId].map((m) =>
          m.movieId === movieId ? { ...m, ...updates } : m
        );
      }

      if (listId !== 'all' && newState.all) {
        newState.all = newState.all.map((m) =>
          m.movieId === movieId ? { ...m, ...updates } : m
        );
      }

      Object.keys(newState).forEach((cacheKey) => {
        if (cacheKey !== 'all' && cacheKey !== listId && newState[cacheKey]) {
          newState[cacheKey] = newState[cacheKey].map((m) =>
            m.movieId === movieId ? { ...m, ...updates } : m
          );
        }
      });

      return newState;
    });
  };

  const listMovies = moviesByList[selectedListId];
  let emptyMessage = '';
  if (listMovies?.length === 0) {
    emptyMessage = canEdit
      ? 'This list is empty. Add a movie to start it.'
      : 'This list is empty.';
  } else if (listMovies && currentMovies.length === 0) {
    emptyMessage = 'No movies match. Try a different search or filter.';
  }

  return (
    <div className="movie-display">
      {emptyMessage && <p className="movie-display-empty">{emptyMessage}</p>}

      <ul className="movie-wall">
        {currentMovies.map((movie) => (
          <li key={movie.movieId || movie.id}>
            <MovieCard
              title={movie.title}
              image={movie.image}
              seen={movie.seen}
              rating={movie.rating}
              showRating={sortBy === 'rating'}
              onClick={() => handleCardClick(movie)}
            />
          </li>
        ))}
      </ul>

      <div id="pop-up-container" ref={popupRef}>
        {selectedMovie && (
          <MoviePopUp
            title={selectedMovie.title}
            movieId={selectedMovie.movieId}
            description={selectedMovie.description}
            image={selectedMovie.image}
            genre={selectedMovie.genre}
            rating={selectedMovie.rating}
            notes={selectedMovie.notes}
            imdbLink={selectedMovie.imdbLink}
            seen={selectedMovie.seen}
            onClose={handleClosePopUp}
            onUpdate={handleMovieUpdate}
            listId={selectedListId}
            canDelete={canEdit}
            refreshMovies={refreshMovies}
          />
        )}
      </div>
    </div>
  );
};

export default MovieDisplay;
