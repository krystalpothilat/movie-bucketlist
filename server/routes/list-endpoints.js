const express = require('express');
const router = express.Router();
const prisma = require('../lib/prisma');
const { hashJoinCode, getJoinCode } = require('../lib/joinCode');
const { joinCodeLimiter } = require('../lib/rateLimits');
const { cleanText } = require('../lib/text');
const { listsEditableBy } = require('../lib/listAccess');

// What the app gets to see. Leaves out joinCodeHash.
const LIST_FIELDS = {
  id: true,
  name: true,
  ownerId: true,
  isShared: true,
  createdAt: true,
  _count: { select: { movies: true, members: true } },
};

// The previous code stops working
const replaceJoinCode = async (db, { id, joinCodeVersion }) => {
  const newVersion = joinCodeVersion + 1;
  const joinCode = getJoinCode(id, newVersion);
  await db.list.update({
    where: { id },
    data: {
      joinCodeVersion: newVersion,
      joinCodeHash: hashJoinCode(joinCode),
      isShared: true,
    },
  });
  return joinCode;
};

// GET ALL LISTS FOR USER
router.get('/get-lists', async (req, res) => {
  if (!req.user) return res.status(401).send('Unauthorized');
  try {
    const lists = await prisma.list.findMany({
      where: {
        OR: [
          { ownerId: req.user.id },
          { members: { some: { userId: req.user.id } } },
        ],
      },
      select: {
        ...LIST_FIELDS,
        members: {
          select: {
            id: true,
            userId: true,
            role: true,
            user: { select: { name: true, email: true } },
          },
          orderBy: { joinedAt: 'asc' },
        },
      },
      orderBy: { createdAt: 'asc' },
    });
    res.json(
      lists.map(({ members, ...list }) => {
        // Only the admin gets to see the people, who come along here so the
        // app can show them right away
        if (list.ownerId === req.user.id) {
          return { ...list, role: 'admin', members };
        }
        const own = members.find((member) => member.userId === req.user.id);
        return { ...list, role: own?.role };
      })
    );
  } catch (err) {
    res.status(500).send('Error fetching lists');
  }
});

// CREATE LIST
router.post('/create', async (req, res) => {
  if (!req.user) return res.status(401).send('Unauthorized');
  const name = cleanText(req.body.name);
  if (!name) return res.status(400).send('Name required');
  try {
    const list = await prisma.list.create({
      data: {
        name,
        ownerId: req.user.id,
        // The creator is the list's only admin
        members: {
          create: {
            userId: req.user.id,
            role: 'admin',
          },
        },
      },
      select: LIST_FIELDS,
    });
    res.status(201).json(list);
  } catch (err) {
    res.status(500).send('Error creating list');
  }
});

// GET MOVIES IN A LIST
router.get('/:listId/movies', async (req, res) => {
  if (!req.user) return res.status(401).send('Unauthorized');

  const { listId } = req.params;

  try {
    const [list, listMovies, userRatings] = await Promise.all([
      prisma.list.findFirst({
        where: {
          id: listId,
          OR: [
            { ownerId: req.user.id },
            { members: { some: { userId: req.user.id } } },
          ],
        },
      }),

      prisma.listMovie.findMany({
        where: { listId },
        include: {
          movie: true,
        },
        orderBy: {
          addedAt: 'desc',
        },
      }),

      prisma.userMovieRating.findMany({
        where: {
          userId: req.user.id,
        },
      }),
    ]);

    if (!list) {
      console.error(
        `Access denied: user ${req.user.id} not member of list ${listId}`
      );

      return res.status(403).send('Access denied');
    }

    const ratingMap = new Map(
      userRatings.map((rating) => [rating.movieId, rating])
    );

    const movies = listMovies.map((listMovie) => {
      const movie = listMovie.movie;
      const rating = ratingMap.get(movie.id);

      return {
        id: listMovie.id,
        movieId: movie.id,
        listId: listMovie.listId,

        title: movie.title || '',
        image: movie.poster || null,
        poster: movie.poster || null,
        description: '',
        genre: movie.genre || [],
        imdbLink: '',
        seen: rating?.seen ?? false,
        rating: rating?.rating ?? null,
        notes: rating?.notes ?? '',
        year: movie.year || null,
        addedAt: listMovie.addedAt,
        tmdbId: movie.tmdbId || null,
      };
    });

    console.log(
      `Retrieved ${movies.length} movies from list ${listId} for user ${req.user.id}`
    );

    res.json(movies);
  } catch (err) {
    console.error('Error fetching list movies:', err);

    res.status(500).send('Error fetching list movies');
  }
});

// UPDATE LIST NAME
router.patch('/:listId', async (req, res) => {
  if (!req.user) return res.status(401).send('Unauthorized');
  const { listId } = req.params;
  const name = cleanText(req.body.name);

  if (!name) return res.status(400).send('Name required');

  try {
    // Check if user is owner (only owner can edit)
    const list = await prisma.list.findFirst({
      where: { id: listId, ownerId: req.user.id },
    });

    if (!list) {
      console.error(
        `Update failed: user ${req.user.id} not owner of list ${listId}`
      );
      return res.status(403).send('Only owner can edit list name');
    }

    const updated = await prisma.list.update({
      where: { id: listId },
      data: { name },
      select: LIST_FIELDS,
    });

    console.log(`List ${listId} updated by owner ${req.user.id}`);
    res.json(updated);
  } catch (err) {
    console.error('Error updating list:', err.message);
    res.status(500).send('Error updating list');
  }
});

// DELETE LIST
router.delete('/:listId', async (req, res) => {
  if (!req.user) return res.status(401).send('Unauthorized');
  const { listId } = req.params;

  try {
    // Check if user is owner or member of this list
    const list = await prisma.list.findFirst({
      where: { id: listId },
      include: { members: true },
    });

    if (!list) {
      console.error(`Delete failed: list ${listId} not found`);
      return res.status(404).send('List not found');
    }

    const isMember = list.members.some((m) => m.userId === req.user.id);
    if (!isMember && list.ownerId !== req.user.id) {
      console.error(
        `Delete failed: user ${req.user.id} not member of list ${listId}`
      );
      return res.status(403).send('Only members can delete');
    }

    // If user is owner, delete the entire list
    if (list.ownerId === req.user.id) {
      await prisma.list.delete({
        where: { id: listId },
      });
      console.log(`List ${listId} deleted by owner ${req.user.id}`);
      return res.json({ success: true, action: 'list_deleted' });
    }

    // Otherwise, just remove user from list members
    await prisma.listMember.delete({
      where: {
        listId_userId: { listId, userId: req.user.id },
      },
    });
    console.log(`User ${req.user.id} removed from list ${listId}`);
    res.json({ success: true, action: 'user_removed' });
  } catch (err) {
    console.error('Error deleting list:', err.message);
    res.status(500).send('Error deleting list');
  }
});

// GET THE INVITE CODE (owner and editors). The first time, this turns sharing
// on.
router.post('/:listId/join-code', async (req, res) => {
  if (!req.user) return res.status(401).send('Unauthorized');

  try {
    const list = await prisma.list.findFirst({
      where: { id: req.params.listId, ...listsEditableBy(req.user.id) },
    });
    if (!list) return res.status(403).send('Only editors can share');

    // Matching the version keeps this from bringing back a code that was
    // replaced in the meantime
    const { id, joinCodeVersion } = list;
    const joinCode = getJoinCode(id, joinCodeVersion);
    const { count } = await prisma.list.updateMany({
      where: { id, joinCodeVersion },
      data: { joinCodeHash: hashJoinCode(joinCode), isShared: true },
    });
    if (count === 0) {
      return res.status(409).send('The code just changed. Open Share again.');
    }

    res.json({ joinCode });
  } catch (err) {
    console.error('Error getting code:', err.message);
    res.status(500).send('Error getting code');
  }
});

// MAKE A NEW INVITE CODE (owner only). The previous one stops working.
router.post('/:listId/generate-code', async (req, res) => {
  if (!req.user) return res.status(401).send('Unauthorized');

  try {
    const list = await prisma.list.findFirst({
      where: { id: req.params.listId, ownerId: req.user.id },
    });
    if (!list) return res.status(403).send('Only owner can share');

    res.json({ joinCode: await replaceJoinCode(prisma, list) });
  } catch (err) {
    console.error('Error generating code:', err.message);
    res.status(500).send('Error generating code');
  }
});

// JOIN LIST BY CODE
router.post('/join-by-code', joinCodeLimiter, async (req, res) => {
  if (!req.user) return res.status(401).send('Unauthorized');
  const joinCode = cleanText(req.body.joinCode);

  if (!joinCode) return res.status(400).send('Code required');

  try {
    // Deterministic hash -> direct lookup on the unique index, O(1)
    const joinCodeHash = hashJoinCode(joinCode);
    const list = await prisma.list.findUnique({
      where: { joinCodeHash },
    });

    if (!list || !list.isShared) return res.status(404).send('Code not found');

    // Check if already member
    const existing = await prisma.listMember.findUnique({
      where: { listId_userId: { listId: list.id, userId: req.user.id } },
    });

    if (existing) return res.status(400).send('Already a member');

    // Add user as member with viewer role (read-only by default)
    await prisma.listMember.create({
      data: {
        listId: list.id,
        userId: req.user.id,
        role: 'viewer', // default role
      },
    });

    console.log(
      `User ${req.user.id} joined list ${list.id} via code with role: viewer`
    );
    res.json({
      success: true,
      listId: list.id,
      listName: list.name,
      role: 'viewer',
    });
  } catch (err) {
    console.error('Error joining list:', err.message);
    res.status(500).send('Error joining list');
  }
});

// GET LIST MEMBERS
router.get('/:listId/members', async (req, res) => {
  if (!req.user) return res.status(401).send('Unauthorized');
  const { listId } = req.params;

  try {
    // Check if user has access
    const list = await prisma.list.findFirst({
      where: {
        id: listId,
        OR: [
          { ownerId: req.user.id },
          { members: { some: { userId: req.user.id } } },
        ],
      },
    });

    if (!list) return res.status(403).send('Access denied');

    const members = await prisma.listMember.findMany({
      where: { listId },
      include: { user: { select: { name: true, email: true } } },
      orderBy: { joinedAt: 'asc' },
    });

    // Only the owner sees everyone's email
    const isOwner = list.ownerId === req.user.id;
    res.json(
      members.map(({ user, ...member }) => ({
        ...member,
        user: isOwner ? user : { name: user.name },
      }))
    );
  } catch (err) {
    console.error('Error fetching members:', err.message);
    res.status(500).send('Error fetching members');
  }
});

// UPDATE MEMBER ROLE (owner only)
router.patch('/:listId/members/:memberId/role', async (req, res) => {
  if (!req.user) return res.status(401).send('Unauthorized');
  const { listId, memberId } = req.params;
  const { role } = req.body;

  // Only the list's creator is an admin
  const validRoles = ['editor', 'viewer'];
  if (!validRoles.includes(role)) {
    return res.status(400).send('Invalid role');
  }

  try {
    // Check if requester owns the list
    const list = await prisma.list.findFirst({
      where: { id: listId, ownerId: req.user.id },
    });

    if (!list) return res.status(403).send('Only owner can manage permissions');

    // The member has to belong to this list. The owner always stays the admin.
    const member = await prisma.listMember.findFirst({
      where: { id: memberId, listId, userId: { not: list.ownerId } },
    });
    if (!member) return res.status(404).send('Member not found');

    const updated = await prisma.listMember.update({
      where: { id: memberId },
      data: { role },
      include: { user: { select: { name: true, email: true } } },
    });

    console.log(`Member ${memberId} in list ${listId} role updated to ${role}`);
    res.json(updated);
  } catch (err) {
    console.error('Error updating member role:', err.message);
    res.status(500).send('Error updating member role');
  }
});

// REMOVE MEMBER FROM LIST (owner only)
router.delete('/:listId/members/:memberId', async (req, res) => {
  if (!req.user) return res.status(401).send('Unauthorized');
  const { listId, memberId } = req.params;

  try {
    // Check if requester owns the list
    const list = await prisma.list.findFirst({
      where: { id: listId, ownerId: req.user.id },
    });

    if (!list) return res.status(403).send('Only owner can remove members');

    // The member has to belong to this list. The owner always stays the admin.
    const member = await prisma.listMember.findFirst({
      where: { id: memberId, listId, userId: { not: list.ownerId } },
    });
    if (!member) return res.status(404).send('Member not found');

    // They know the invite code, so it has to change too
    const joinCode = await prisma.$transaction(async (tx) => {
      await tx.listMember.delete({ where: { id: memberId } });
      return replaceJoinCode(tx, list);
    });

    console.log(`Member ${memberId} removed from list ${listId}`);
    res.json({ success: true, joinCode });
  } catch (err) {
    console.error('Error removing member:', err.message);
    res.status(500).send('Error removing member');
  }
});

module.exports = router;
