const express = require('express');
const router = express.Router();

const prisma = require('../lib/prisma');
const { cleanText } = require('../lib/text');

// Leaves out entries without a movie, and repeats of the same movie
const toWheelMovies = (movies) => {
  const byId = new Map();
  (movies || []).forEach(({ movieId, color }) => {
    if (movieId && !byId.has(movieId)) byId.set(movieId, { movieId, color });
  });
  return [...byId.values()];
};

// SAVE WHEEL
router.post('/save-wheel', async (req, res) => {
  if (!req.user) return res.status(401).send('Unauthorized');

  try {
    const { name, movies, listId } = req.body;

    // The list that is open in the app. Someone else's shared list can't hold
    // the user's wheels yet, so then it goes in their own first list.
    const ownLists = await prisma.list.findMany({
      where: { ownerId: req.user.id },
      orderBy: { createdAt: 'asc' },
      select: { id: true },
    });
    let list = ownLists.find(({ id }) => id === listId) || ownLists[0];

    if (!list) {
      list = await prisma.list.create({
        data: {
          name: 'My Movie List',
          ownerId: req.user.id,
          members: {
            create: {
              userId: req.user.id,
              role: 'admin',
            },
          },
        },
      });
    }

    const wheelMovies = toWheelMovies(movies);

    const wheel = await prisma.wheel.create({
      data: {
        name: cleanText(name) || 'Untitled Wheel',
        listId: list.id,
        movies: {
          create: wheelMovies,
        },
      },
      include: {
        movies: {
          include: {
            movie: true,
          },
        },
      },
    });

    res.status(200).json(wheel);
  } catch (err) {
    console.error('Error adding wheel:', err);
    res.status(500).send('Error adding wheel');
  }
});

// DELETE WHEEL
router.delete('/delete-wheel/:id', async (req, res) => {
  if (!req.user) return res.status(401).send('Unauthorized');

  try {
    const wheel = await prisma.wheel.findUnique({
      where: {
        id: req.params.id,
      },
      include: {
        list: true,
      },
    });

    if (!wheel) {
      return res.status(404).send('Wheel not found');
    }

    if (wheel.list?.ownerId !== req.user.id) {
      return res.status(403).send('Only the owner can delete wheels');
    }

    await prisma.wheel.delete({
      where: {
        id: req.params.id,
      },
    });

    res.status(200).send('Wheel deleted successfully');
  } catch (err) {
    console.error('Error deleting wheel:', err);
    res.status(500).send('Error deleting wheel');
  }
});

// UPDATE WHEEL
router.post('/update-wheel/:id', async (req, res) => {
  if (!req.user) return res.status(401).send('Unauthorized');

  try {
    const { name, movies } = req.body;

    const wheel = await prisma.wheel.findUnique({
      where: {
        id: req.params.id,
      },
      include: {
        list: true,
      },
    });

    if (!wheel) {
      return res.status(404).send('Wheel not found');
    }

    if (wheel.list?.ownerId !== req.user.id) {
      return res.status(403).send('Only the owner can edit wheels');
    }

    const wheelMovies = toWheelMovies(movies);

    const updatedWheel = await prisma.wheel.update({
      where: {
        id: req.params.id,
      },
      data: {
        name: cleanText(name) || 'Untitled Wheel',
        // Replaces the old movies in one transaction
        movies: {
          deleteMany: {},
          create: wheelMovies,
        },
      },
      include: {
        movies: {
          include: {
            movie: true,
          },
        },
      },
    });

    res.status(200).json(updatedWheel);
  } catch (err) {
    console.error('Error updating wheel:', err);
    res.status(500).send('Error updating wheel');
  }
});

// GET ALL WHEELS
router.get('/get-saved-wheels', async (req, res) => {
  if (!req.user) return res.status(401).send('Unauthorized');

  try {
    const wheels = await prisma.wheel.findMany({
      where: {
        list: {
          ownerId: req.user.id,
        },
      },
      include: {
        movies: {
          include: {
            movie: true,
          },
        },
      },
      orderBy: { createdAt: 'asc' },
    });

    res.status(200).json(wheels);
  } catch (err) {
    console.error('Server error fetching wheels:', err);
    res.status(500).send('Server error fetching wheels');
  }
});

module.exports = router;
