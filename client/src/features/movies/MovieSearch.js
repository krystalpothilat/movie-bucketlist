import React, { useEffect, useState } from 'react';
import Poster from './Poster';
import { ApiFetch } from '../../app/utils/ApiFetch';
import '../../styles/MovieSearch.css';

const MIN_QUERY_LENGTH = 2;
const TYPING_PAUSE_MS = 300;

const isInList = (result, listMovies) =>
  listMovies.some((movie) =>
    movie.tmdbId
      ? movie.tmdbId === result.tmdbId
      : movie.title.toLowerCase() === result.title.toLowerCase() &&
        movie.year === result.year
  );

const MovieSearch = ({ listMovies = [], initialQuery = '', onSelect }) => {
  const [query, setQuery] = useState(initialQuery);
  const [results, setResults] = useState([]);
  const [message, setMessage] = useState('');

  useEffect(() => {
    const trimmed = query.trim();
    if (trimmed.length < MIN_QUERY_LENGTH) {
      setResults([]);
      setMessage('');
      return undefined;
    }

    // Cancelled when the query changes, so old results can't replace new ones
    const controller = new AbortController();
    const timer = setTimeout(async () => {
      try {
        const response = await ApiFetch(
          `/api/movies/search?query=${encodeURIComponent(trimmed)}`,
          { signal: controller.signal }
        );
        if (!response.ok) throw new Error(await response.text());

        const movies = await response.json();
        if (controller.signal.aborted) return;
        setResults(movies);
        setMessage(
          movies.length === 0
            ? `Nothing found for "${trimmed}". Try fewer words.`
            : ''
        );
      } catch (err) {
        if (controller.signal.aborted) return;
        console.error('Error searching movies:', err);
        setResults([]);
        setMessage('Could not search for movies. Try again.');
      }
    }, TYPING_PAUSE_MS);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [query]);

  return (
    <>
      <input
        type="text"
        className="movie-search-input"
        placeholder="Any word from the title"
        aria-label="Search for a movie to add"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        autoFocus
      />

      {message && (
        <p className="movie-search-message" role="status">
          {message}
        </p>
      )}

      {results.length > 0 && (
        <ul className="movie-results">
          {results.map((movie) => (
            <li key={movie.tmdbId}>
              <button className="movie-result" onClick={() => onSelect(movie)}>
                <span className="movie-result-poster">
                  <Poster title="" image={movie.thumbnail} />
                </span>
                <span>
                  <span className="movie-result-title">{movie.title}</span>
                  <span className="movie-result-info">
                    {movie.year || 'No release date'}
                    {isInList(movie, listMovies) && ', already in this list'}
                  </span>
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </>
  );
};

export default MovieSearch;
