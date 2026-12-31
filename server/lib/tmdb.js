const SEARCH_URL = 'https://api.themoviedb.org/3/search/movie';
const IMAGE_URL = 'https://image.tmdb.org/t/p';

// Named to match the genres already used in the app
const GENRES = {
  12: 'Adventure',
  14: 'Fantasy',
  16: 'Animation',
  18: 'Drama',
  27: 'Horror',
  28: 'Action',
  35: 'Comedy',
  36: 'History',
  37: 'Western',
  53: 'Thriller',
  80: 'Crime',
  99: 'Documentary',
  878: 'Sci-Fi',
  9648: 'Mystery',
  10402: 'Musical',
  10749: 'Romance',
  10751: 'Family',
  10752: 'War',
};

const toImage = (path, size) => (path ? `${IMAGE_URL}/${size}${path}` : '');

async function searchMovies(query) {
  const token = process.env.TMDB_API_READ_ACCESS_TOKEN;
  if (!token) throw new Error('TMDB_API_READ_ACCESS_TOKEN is not set');

  const params = new URLSearchParams({ query, include_adult: 'false' });
  const response = await fetch(`${SEARCH_URL}?${params}`, {
    headers: { Authorization: `Bearer ${token}` },
    signal: AbortSignal.timeout(8000),
  });
  if (!response.ok) throw new Error(`TMDB responded ${response.status}`);

  const { results } = await response.json();

  return results.map((movie) => ({
    tmdbId: String(movie.id),
    title: movie.title,
    year: movie.release_date?.slice(0, 4) || '',
    description: movie.overview || '',
    genre: (movie.genre_ids || []).map((id) => GENRES[id]).filter(Boolean),
    poster: toImage(movie.poster_path, 'w500'),
    thumbnail: toImage(movie.poster_path, 'w154'),
  }));
}

module.exports = { searchMovies };
