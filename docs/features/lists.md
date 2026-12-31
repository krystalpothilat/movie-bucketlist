# Lists and sharing

## Lists

- The user who creates a list owns it and is added as an `admin` member.
- Only the owner can rename a list.
- When the owner deletes a list, it is gone for everyone. When a member deletes it, they only leave it.
- People without a list see "Make your first list" (`client/src/features/FirstList.js`).
- If the open list is deleted, the app opens the next one. If there was no open list, a newly created one opens.

## Sharing

- Only the owner can see the invite code. It stays the same until they press New code, and then the old one stops working.
- The code is worked out from `JOIN_CODE_SECRET`, the list's id and `List.joinCodeVersion`. Only a hash of it is stored. Changing the secret changes every code.
- The owner can change roles and remove people. Removing someone also changes the code, so they cannot use it to come back.
- Everyone else sees who is in the list, and can leave it.
- People who join are `viewer`s. Joining is limited to 10 attempts per 15 minutes.

| Role     | View movies and wheels | Save own seen, rating, notes | Save and delete wheels | Add and delete movies |
| -------- | ---------------------- | ---------------------------- | ---------------------- | --------------------- |
| `viewer` | Yes                    | Yes                          | No                     | No                    |
| `editor` | Yes                    | Yes                          | Yes                    | No                    |
| `admin`  | Yes                    | Yes                          | Yes                    | Yes                   |

## Code

- `client/src/features/ListPanel.js`, `client/src/features/ShareDialog.js`, `client/src/pages/HomePage.js`
- `server/routes/list-endpoints.js`, `server/lib/joinCode.js`
