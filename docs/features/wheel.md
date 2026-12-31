# Wheel picker

Pick a random movie from a wheel of chosen movies.

## How it works

1. Saved wheels are in a row at the top. The first one opens by default. "New wheel" starts an empty one.
2. The name is next to Save and Delete. Save is only active when there are changes and at least one movie. Delete asks first.
3. The movie list shows the open list, plus anything on the wheel from another list. On phones it opens over the wheel.
4. Quick fill adds random unseen movies until the wheel has 12, because more than that is hard to read.
5. After a spin, the winner's poster shows on the wheel with its title below. Confetti bursts around the title, unless the device is set to reduce motion. It can be taken off the wheel before spinning again.

The wheel sizes itself to the space left on the screen, so the wheel and Spin show without scrolling. The TMDB credit and footer only show on the movies page.

Changing the movies during a spin cancels the spin. Opening another wheel with unsaved changes asks first. Unsaved changes survive switching to the movies and back, but not a page reload.

| Action           | Endpoint                              |
| ---------------- | ------------------------------------- |
| Load wheels      | `GET /api/wheels/get-saved-wheels`    |
| Save a new wheel | `POST /api/wheels/save-wheel`         |
| Update a wheel   | `POST /api/wheels/update-wheel/:id`   |
| Delete a wheel   | `DELETE /api/wheels/delete-wheel/:id` |

Save and update send `{ name, movies: [{ movieId, color }] }`. Entries without a `movieId` are ignored. Update replaces all the wheel's movies in one transaction.

## Known limit

A wheel belongs to a list, not directly to a user, and new wheels are attached to one of the lists the user owns. If that list is deleted, the wheel stays in the database but no longer appears in the app.

## Code

- `client/src/features/wheels/`
- `server/routes/wheel-endpoints.js`
- Tests: `client/src/features/wheels/WheelDisplay.test.js`
