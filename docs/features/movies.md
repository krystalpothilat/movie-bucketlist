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

1. `MoviePopUp` looks the title up in OMDb, which returns one match.
2. The client sends `title`, `poster`, `genre`, `year` and `listId`.
3. The server reuses a movie with the same title (ignoring case) or creates one, then links it to the list.

A movie saved earlier without a poster gets one when it is added again with the same year. Adding a movie that is already in the list returns `409`.

## Deleting a movie

This removes the movie from the list only. The `Movie` record and the user's rating stay.

## Seen, rating and notes

Tapping Seen changes the popup border as a preview, but nothing is saved until the user presses Save. Save stores all three, updates the card and closes the popup. If it fails, the popup stays open with an error. Closing the popup without saving discards the changes.

## Sorting

- **Alphabetical:** by title. Always used while searching.
- **Your Rating:** highest first, then unrated movies. Each card shows its stars, or "Not rated", underneath.

Ties are alphabetical. Movies imported from the old database have no rating, because the old rating was OMDb's score.

`ListMovie.addedAt` is still recorded, but it is not a sort option. Imported movies have the import time, not the date they were really added.

## Client state

`HomePage` keeps movies in `moviesByList`, keyed by list ID. After an add or delete, `refreshMovies` reloads that list and the sidebar counts.

The popup shows the server's message for 4xx errors and a general one for anything else, so 4xx messages should be readable by users.

## Known limits

- Movies are matched by title, so two films with the same title are treated as one.
- The description and IMDb link appear when adding a movie but are not saved.
- The OMDb key is part of the client bundle, so it is visible to visitors.

## Code

- `client/src/features/movies/`, `client/src/pages/HomePage.js`
- `server/routes/movie-endpoints.js`
- Tests: `client/src/pages/HomePage.test.js`
