# Lists and sharing

## Lists

- The user who creates a list is its `admin`. There is only one, and nobody else can become one.
- Only the admin can rename a list.
- When the admin deletes a list, it is gone for everyone. When a member deletes it, they only leave it.
- People without a list see "Make your first list" (`client/src/features/FirstList.js`).
- If the open list is deleted, the app opens the next one. If there was no open list, a newly created one opens.

## Sharing

- The admin and editors can see the invite code under Share. It stays the same until the admin presses New code, and then the old one stops working.
- The code is worked out from `JOIN_CODE_SECRET`, the list's id and `List.joinCodeVersion`. Only a hash of it is stored. Changing the secret changes every code.
- Once someone has joined, the admin sees a person icon to the left of Share. It opens everyone in the list with their roles, where the admin can change a role or kick someone out. Kicking someone also changes the code, so they cannot use it to come back. The people arrive together with the lists, so they show right away.
- In My lists, the admin has Share and Edit (with Delete inside), an editor has Share and Leave, and a viewer has Leave.
- People who join are `viewer`s. Joining is limited to 10 attempts per 15 minutes.

| Role     | View movies and wheels | Save own seen, rating, notes | Add and remove movies and wheels | Share the invite code | Rename, delete, new code, manage people |
| -------- | ---------------------- | ---------------------------- | -------------------------------- | --------------------- | --------------------------------------- |
| `viewer` | Yes                    | Yes                          | No                               | No                    | No                                      |
| `editor` | Yes                    | Yes                          | Yes                              | Yes                   | No                                      |
| `admin`  | Yes                    | Yes                          | Yes                              | Yes                   | Yes                                     |

The app hides buttons a person can't use, and the server checks the role again. See `server/lib/listAccess.js`.

## Code

- `client/src/features/ListPanel.js`, `client/src/features/ShareDialog.js`, `client/src/features/PeopleDialog.js`, `client/src/pages/HomePage.js`
- `server/routes/list-endpoints.js`, `server/lib/joinCode.js`
