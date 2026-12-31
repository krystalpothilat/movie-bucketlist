const WHEEL_EDITOR_ROLES = ['admin', 'editor'];

// Matches lists the user owns or is a member of
const listsOpenTo = (userId) => ({
  OR: [{ ownerId: userId }, { members: { some: { userId } } }],
});

// Matches lists where the user can save and delete wheels
const listsWithWheelsEditableBy = (userId) => ({
  OR: [
    { ownerId: userId },
    { members: { some: { userId, role: { in: WHEEL_EDITOR_ROLES } } } },
  ],
});

module.exports = { listsOpenTo, listsWithWheelsEditableBy };
