const express = require('express');
const router = express.Router();
const prisma = require('../lib/prisma');
const { searchMovies, getMovie } = require('../lib/tmdb');
const { cleanText } = require('../lib/text');

// Sources can disagree by a year on when a movie came out
const isSameYear = (a, b) =>
  !a || !b || Math.abs(parseInt(a, 10) - parseInt(b, 10)) <= 1;

// Movies saved before TMDB search have no tmdbId, so match those by title
async function findSavedMovie({ tmdbId, title, year }) {
  if (tmdbId) {
    const movie = await prisma.movie.findUnique({ where: { tmdbId } });
    if (movie) return movie;
  }

  const sameTitle = await prisma.movie.findMany({
    where: {
      title: { equals: title, mode: 'insensitive' },
      ...(tmdbId && { tmdbId: null }),
    },
  });
  return sameTitle.find((movie) => isSameYear(movie.year, year)) || null;
}

const MAX_NOTES_LENGTH = 5000;

// 0.5 to 5 in half stars, or null to clear it
const isValidRating = (rating) =>
  rating === undefined ||
  rating === null ||
  (Number.isInteger(rating * 2) && rating >= 0.5 && rating <= 5);

// SEARCH FOR MOVIES TO ADD
router.get('/search', async (req, res) => {
  if (!req.user) return res.status(401).send('Unauthorized');

  const query = String(req.query.query || '').trim();
  if (!query) return res.status(400).send('Search text required');

  try {
    res.json(await searchMovies(query));
  } catch (err) {
    console.error('Error searching movies:', err.message);
    res.status(502).send('Movie search is unavailable');
  }
});

// GET ALL MOVIES
router.get('/get-movies', async (req, res) => {
  if (!req.user) return res.status(401).send('Unauthorized');

  try {
    const listMovies = await prisma.listMovie.findMany({
      where: {
        list: {
          OR: [
            { ownerId: req.user.id },
            { members: { some: { userId: req.user.id } } },
          ],
        },
      },
      include: {
        movie: true,
        list: true,
      },
      orderBy: {
        addedAt: 'desc',
      },
    });

    const ratings = await prisma.userMovieRating.findMany({
      where: {
        userId: req.user.id,
      },
    });

    const ratingMap = new Map(ratings.map((r) => [r.movieId, r]));

    const movies = listMovies.map((listMovie) => {
      const movie = listMovie.movie;
      const rating = ratingMap.get(movie.id);

      return {
        id: listMovie.id,
        movieId: movie.id,
        listId: listMovie.listId,

        title: movie.title,
        image: movie.poster || null,
        poster: movie.poster || null,
        genre: movie.genre || [],
        year: movie.year || null,

        seen: rating?.seen ?? false,
        rating: rating?.rating ?? null,
        notes: rating?.notes ?? null,

        description: null,
        imdbLink: null,
        rank: null,

        addedAt: listMovie.addedAt,
        tmdbId: movie.tmdbId || null,
      };
    });

    res.json(movies);
  } catch (err) {
    console.error('Error fetching movies:', err);
    res.status(500).send('Server error fetching movies');
  }
});

// DELETE MOVIE
router.post('/delete-movie', async (req, res) => {
  if (!req.user) return res.status(401).send('Unauthorized');

  const { movieId, listId } = req.body;

  try {
    const member = await prisma.listMember.findUnique({
      where: {
        listId_userId: {
          listId,
          userId: req.user.id,
        },
      },
    });

    if (!member) {
      return res.status(403).send('Not a member of this list');
    }

    if (member.role !== 'admin') {
      return res.status(403).send('Only admins can delete movies');
    }

    await prisma.listMovie.delete({
      where: {
        listId_movieId: {
          listId,
          movieId,
        },
      },
    });

    console.log(
      `User ${req.user.id} deleted movie ${movieId} from list ${listId}`
    );

    res.json({ success: true });
  } catch (err) {
    console.error('Error deleting movie:', err);
    res.status(500).send('Server error deleting movie');
  }
});

// UPDATE USER MOVIE DATA
router.post('/update-user-data', async (req, res) => {
  if (!req.user) return res.status(401).send('Unauthorized');

  const { movieId, rating, seen, notes } = req.body;

  if (!cleanText(movieId)) return res.status(400).send('movieId required');
  if (!isValidRating(rating)) return res.status(400).send('Invalid rating');
  if (seen !== undefined && typeof seen !== 'boolean') {
    return res.status(400).send('Invalid seen value');
  }
  if (notes && (typeof notes !== 'string' || notes.length > MAX_NOTES_LENGTH)) {
    return res.status(400).send('Notes are too long');
  }

  try {
    // Seen, rating and notes are the user's own, so any role can save them,
    // for movies in a list they can open
    const inOwnList = await prisma.listMovie.findFirst({
      where: {
        movieId,
        list: {
          OR: [
            { ownerId: req.user.id },
            { members: { some: { userId: req.user.id } } },
          ],
        },
      },
    });
    if (!inOwnList)
      return res.status(403).send('This movie is not in your lists');

    const result = await prisma.userMovieRating.upsert({
      where: {
        userId_movieId: {
          userId: req.user.id,
          movieId,
        },
      },
      update: {
        ...(rating !== undefined && { rating }),
        ...(seen !== undefined && { seen }),
        ...(notes !== undefined && { notes }),
      },
      create: {
        userId: req.user.id,
        movieId,
        rating: rating ?? null,
        seen: seen ?? false,
        notes: notes ?? null,
      },
    });

    console.log(`User ${req.user.id} updated movie ${movieId}`);

    res.json(result);
  } catch (err) {
    console.error('Error updating movie:', err);
    res.status(500).send('Server error updating movie');
  }
});

// ADD MOVIE
router.post('/add-movie', async (req, res) => {
  if (!req.user) return res.status(401).send('Unauthorized');

  const listId = cleanText(req.body.listId);
  const tmdbId = cleanText(req.body.tmdbId);

  if (!listId || !/^\d+$/.test(tmdbId)) {
    return res.status(400).send('tmdbId and listId required');
  }

  try {
    const member = await prisma.listMember.findUnique({
      where: {
        listId_userId: {
          listId,
          userId: req.user.id,
        },
      },
    });

    if (!member) {
      return res.status(403).send('Not a member of this list');
    }

    if (member.role !== 'admin') {
      return res.status(403).send('Only admins can add movies');
    }

    // Movies are shared by everyone, so the details come from TMDB and not
    // from the request
    let details;
    try {
      details = await getMovie(tmdbId);
    } catch (err) {
      console.error('Error loading movie:', err.message);
      return res.status(502).send('Movie details are unavailable');
    }
    if (!details) return res.status(404).send('Movie not found');
    const { title, poster, genre, year } = details;

    // Reuse the saved movie and fill in what it is missing, or create it
    let movie = await findSavedMovie({ tmdbId, title, year });

    if (movie) {
      movie = await prisma.movie.update({
        where: { id: movie.id },
        data: {
          tmdbId: movie.tmdbId || tmdbId,
          poster: movie.poster || poster || null,
          genre: movie.genre.length > 0 ? movie.genre : genre,
          year: movie.year || year || null,
        },
      });
    } else {
      movie = await prisma.movie.create({
        data: {
          title,
          poster: poster || null,
          genre,
          year: year || null,
          tmdbId,
        },
      });
    }

    const listMovie = await prisma.listMovie.create({
      data: {
        listId,
        movieId: movie.id,
        addedById: req.user.id,
      },
      include: {
        movie: true,
      },
    });

    console.log(
      `Movie "${movie.title}" added to list ${listId} by user ${req.user.id}`
    );

    res.status(201).json({
      id: listMovie.id,
      movieId: movie.id,
      listId,
      title: movie.title,
      image: movie.poster,
      poster: movie.poster,
      genre: movie.genre,
      year: movie.year,
      tmdbId: movie.tmdbId,
      addedAt: listMovie.addedAt,
    });
  } catch (err) {
    // Unique constraint on (listId, movieId)
    if (err.code === 'P2002') {
      return res.status(409).send('This movie is already in the list.');
    }

    console.error('Error adding movie:', err);
    res.status(500).send('Server error adding movie');
  }
});

module.exports = router;
