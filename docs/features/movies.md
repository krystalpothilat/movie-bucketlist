# Movies

## How it works

- `Movie` stores each movie once. `ListMovie` links it to a list.
- Seen, rating and notes are in `UserMovieRating`. They belong to one user and one movie, so they are the same in every list that user has.

| Action                   | Endpoint                            | Who can do it      |
| ------------------------ | ----------------------------------- | ------------------ |
| Load a list's movies     | `GET /api/lists/:listId/movies`     | Owner and members  |
| Add a movie              | `POST /api/movies/add-movie`        | Admins             |
| Delete from a list       | `POST /api/movies/delete-movie`     | Admins             |
| Save seen, rating, notes | `POST /api/movies/update-user-data` | Admins and editors |

## Adding a movie

1. `MovieSearch` sends what the user types to `GET /api/movies/search`, after a short pause. Any word from the title works.
2. The server searches TMDB (`server/lib/tmdb.js`) and returns up to 20 matches. The key stays on the server.
3. The user picks a match, checks it and adds it.
4. The server looks for a saved movie with the same `tmdbId`. Older movies have none, so it then tries the same title within a year. If it finds one, it fills in missing details. If not, it creates the movie.

Adding a movie that is already in the list returns `409`.

Needs `TMDB_API_READ_ACCESS_TOKEN` on the server. TMDB requires the credit shown in the page footer.

## Deleting a movie

This removes the movie from the list only. The `Movie` record and the user's rating stay.

## Seen, rating and notes

Tapping Seen changes the popup border as a preview, but nothing is saved until the user presses Save. Save stores all three, updates the card and closes the popup. If it fails, the popup stays open with an error. Closing the popup without saving discards the changes.

## Sorting

- **Alphabetical:** by title. Always used while searching.
- **Your Rating:** highest first, then unrated movies. Rated cards show their stars underneath.

Ties are alphabetical. Movies imported from the old database have no rating, because the old rating was OMDb's score.

`ListMovie.addedAt` is still recorded, but it is not a sort option. Imported movies have the import time, not the date they were really added.

## Client state

`HomePage` keeps movies in `moviesByList`, keyed by list ID. After an add or delete, `refreshMovies` reloads that list and the sidebar counts.

The popup shows the server's message for 4xx errors and a general one for anything else, so 4xx messages should be readable by users.

## Known limits

- The description appears when adding a movie but is not saved.

## Code

- `client/src/features/movies/`, `client/src/pages/HomePage.js`
- `server/routes/movie-endpoints.js`
- Tests: `client/src/pages/HomePage.test.js`
