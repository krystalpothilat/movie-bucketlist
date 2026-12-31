const express = require('express');
const router = express.Router();

const prisma = require('../lib/prisma');
const { cleanText } = require('../lib/text');
const { listsOpenTo, listsWithWheelsEditableBy } = require('../lib/listAccess');

// Leaves out entries without a movie, and repeats of the same movie
const toWheelMovies = (movies) => {
  const byId = new Map();
  (movies || []).forEach(({ movieId, color }) => {
    if (movieId && !byId.has(movieId)) byId.set(movieId, { movieId, color });
  });
  return [...byId.values()];
};

const findEditableWheel = (wheelId, userId) =>
  prisma.wheel.findFirst({
    where: { id: wheelId, list: listsWithWheelsEditableBy(userId) },
  });

// SAVE WHEEL
router.post('/save-wheel', async (req, res) => {
  if (!req.user) return res.status(401).send('Unauthorized');

  try {
    const { name, movies, listId } = req.body;

    const list = await prisma.list.findFirst({
      where: {
        id: cleanText(listId),
        ...listsWithWheelsEditableBy(req.user.id),
      },
    });

    if (!list) {
      return res.status(403).send('You can’t save wheels in this list');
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
    const wheel = await findEditableWheel(req.params.id, req.user.id);
    if (!wheel) return res.status(403).send('You can’t delete this wheel');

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

    const wheel = await findEditableWheel(req.params.id, req.user.id);
    if (!wheel) return res.status(403).send('You can’t edit this wheel');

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

// GET THE WHEELS OF ALL THE USER'S LISTS
router.get('/get-saved-wheels', async (req, res) => {
  if (!req.user) return res.status(401).send('Unauthorized');

  try {
    const wheels = await prisma.wheel.findMany({
      where: { list: listsOpenTo(req.user.id) },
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
