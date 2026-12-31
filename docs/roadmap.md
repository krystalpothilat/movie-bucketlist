# Roadmap

Where the project stands and what comes next. Update this when a step is finished.

## Done

- Accounts: email/password and Google login
- Lists: create, rename, delete, switch between lists
- Movies: add, delete, seen, rating, notes, filters, sorting
- Database keep-alive: pings every 6 hours
- Wheel: works with the new database and fits on phones
- Movie and list bug fixes: missing posters, deleted items staying on screen, silent errors

## Next

1. **Sharing.** Add a screen to change roles and remove members, tighten the member permission checks, let viewers track their own seen/rating/notes, and stop Share from replacing the invite code each time.
2. **Movie search with TMDB.** Show a list of results to pick from, and identify movies by `tmdbId` instead of title.
3. **Polish.** First-list guidance for new users, README update, replace the placeholder `App.test.js`.
4. **Wheel ownership.** Link wheels to a user, so deleting a list does not hide its wheels. Needs a database migration.
