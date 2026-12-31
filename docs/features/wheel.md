# Wheel picker

Pick a random movie from a wheel of chosen movies.

## How it works

1. The open list's saved wheels are in a row at the top. The first one opens by default. "New wheel" starts an empty one.
2. The name is next to Save and Delete. Save is only active when there are changes and at least one movie. Delete asks first.
3. The movies have two tabs. "On the wheel" lists only what is on the wheel, including movies from other lists, with a button to remove each one. "All movies" is the open list, with search. On phones they open over the wheel.
4. Text that is not in the list can go on the wheel too. "Add to list" next to it opens the Add movie popup with that text searched. Once the movie is added, it replaces the text on the wheel. Typed text is only for the moment: it is never saved, and leaving the wheel asks first.
5. Quick fill adds random unseen movies until the wheel has 12, because more than that is hard to read.
6. After a spin, the winner's poster shows on the wheel with its title below. Confetti bursts around the title, unless the device is set to reduce motion. It can be taken off the wheel before spinning again.
7. Reset puts back every movie removed since the wheel was opened or last saved, where it was before. It only shows when there is something to put back.

The wheel sizes itself to the space left on the screen, so the wheel and Spin show without scrolling. The TMDB credit and footer only show on the movies page.

The wheel always stops well inside a slice, never on the line between two. Only a spin is animated, so opening another wheel doesn't turn it.

Changing the movies during a spin cancels the spin. Opening another wheel with unsaved changes asks first. Unsaved changes survive switching to the movies and back, but not a page reload.

| Action           | Endpoint                              |
| ---------------- | ------------------------------------- |
| Load wheels      | `GET /api/wheels/get-saved-wheels`    |
| Save a new wheel | `POST /api/wheels/save-wheel`         |
| Update a wheel   | `POST /api/wheels/update-wheel/:id`   |
| Delete a wheel   | `DELETE /api/wheels/delete-wheel/:id` |

Save and update send `{ name, listId, movies: [{ movieId, color }] }`. `listId` only matters for a new wheel. Entries without a `movieId` are ignored. Update replaces all the wheel's movies in one transaction.

## Wheels and lists

A wheel belongs to the list that was open when it was saved. Only the open list's wheels show, and deleting the list deletes them. An unsaved wheel is still there after switching lists and back.

Everyone in a shared list sees its wheels and can spin them or try changes. The owner, admins and editors can save, rename and delete them. Changes by others show after a reload.

## Code

- `client/src/features/wheels/`
- `server/routes/wheel-endpoints.js`
- Tests: `client/src/features/wheels/WheelDisplay.test.js`
