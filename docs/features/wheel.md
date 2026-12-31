# Wheel picker

Pick a random movie from a wheel of chosen movies.

## How it works

- The movie picker shows the movies in the list that is open. A wheel can mix movies from several lists.
- A new wheel is a draft until it is saved. Drafts are lost when the user leaves the wheel view or reloads the page.
- Saving a wheel after removing all its movies deletes it.
- Changing the wheel during a spin cancels the spin.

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
