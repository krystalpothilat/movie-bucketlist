# Roadmap

Where the project stands and what comes next. Update this when a step is finished.

## Done

- Accounts: email/password and Google login
- Lists: create, rename, delete, switch between lists
- Movies: add, delete, seen, rating, notes, filters, sorting
- Movie and list bug fixes: missing posters, deleted items staying on screen, silent errors

## Next

1. **Database keep-alive.** The workflow is in `.github/`, but GitHub only runs workflows in `.github/workflows/`, so it never runs and Supabase pauses the project.
2. **Wheel.** Not updated since the database redesign. The movie picker is empty, and it uses `_id` and movie titles where the API now uses `id` and `movieId`.
3. **Sharing.** Add a screen to change roles and remove members, tighten the member permission checks, let viewers track their own seen/rating/notes, and stop Share from replacing the invite code each time.
4. **Movie search with TMDB.** Show a list of results to pick from, and identify movies by `tmdbId` instead of title.
5. **Polish.** First-list guidance for new users, README update, replace the placeholder `App.test.js`.
