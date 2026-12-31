// The list's creator is its only admin. Everyone else is an editor or viewer.
const EDITOR_ROLES = ['admin', 'editor'];

// Matches lists the user owns or is a member of
const listsOpenTo = (userId) => ({
  OR: [{ ownerId: userId }, { members: { some: { userId } } }],
});

// Matches lists where the user can change the movies and wheels
const listsEditableBy = (userId) => ({
  OR: [
    { ownerId: userId },
    { members: { some: { userId, role: { in: EDITOR_ROLES } } } },
  ],
});

module.exports = { listsOpenTo, listsEditableBy };
