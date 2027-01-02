# Database and security

PostgreSQL on Supabase, reached only by the server through Prisma. Reviewed on December 31, 2026.

## How things connect

```text
User ──owns──> List ──has──> ListMovie ──points to──> Movie
  │             │ │                                     ^  ^
  │             │ └──has──> Wheel ──has──> WheelMovie ──┘  │
  └─ListMember──┘                                          │
  └────UserMovieRating (seen, rating, notes)───────────────┘
```

- `Movie` is stored once and shared by everyone, so its details always come from TMDB, never from a user's request.
- `UserMovieRating` belongs to one person. Members of a shared list never see each other's.
- `ListMember` holds each person's role. The owner is also a member, as the only `admin`.

## Who can do what

The server checks this on every request. See [lists.md](lists.md) for the roles.

- Not a member: no access to the list, its movies or its members.
- Member: can open the list and save their own seen, rating and notes.
- Editor: can also add and remove movies and wheels, and see the invite code.
- Owner only: rename, replace the invite code, change roles, remove members, see members' emails.

## Other protections

- Passwords are hashed. New ones need at least 8 characters.
- Sign-in, sign-up and invite codes limit repeated attempts. The counts are kept per server instance, so on Vercel the limit is approximate.
- Sign-in gives the same message for a wrong email and a wrong password.
- Supabase's public API roles have no access to the tables.

## Rules the database enforces

- A wheel belongs to a list and is deleted with it.
- A movie is in a list once, and on a wheel once.
- A new member is a `viewer` unless the owner changes it.
- Row level security is on for every table, with no policies. Only the server's own role can read anything.

## Known limits

- Sign-in tokens last 7 days, and logging out does not cancel them on the server.
- Google sign-in does not use a `state` check, which protects against being signed in to someone else's account.
- `server/scripts/` holds old one-time migration scripts, which are the only users of `mongoose`.

## Code

- `server/prisma/schema.prisma`, `server/prisma/migrations/`
- `server/routes/`, `server/lib/rateLimits.js`, `server/lib/authMiddleware.js`
