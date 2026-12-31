# Design

A wall of posters on dark gray. The gold glitter frame means one thing: the movie has been seen. As a list gets watched, the wall turns gold.

## Rules

- Glitter is only for seen movies. Plain gold is only for stars and the site title.
- Buttons are light gray. Each screen has one filled button; the others are plain text.
- The open list's name is the page heading. It also opens the list panel.
- Text is in sentence case and at least 14px. Inputs are 16px on phones, because iPhones zoom in on smaller ones.
- Corners are 2-4px, like printed posters.
- Phones show 3 posters per row. The layout changes at 700px.
- Movies and Wheel stay at the far right in both views, with the filters to their left.

## Colors

Defined in `client/src/styles/index.css`. Use the variables, not hex values.

| Variable     | Use                                    |
| ------------ | -------------------------------------- |
| `--raised`   | Selected items, unseen popup frame     |
| `--panel`    | Header, panels, menus, filter controls |
| `--page`     | Page background, text fields           |
| `--line`     | Borders, empty stars                   |
| `--text`     | Text and buttons                       |
| `--text-dim` | Secondary text                         |
| `--gold`     | Stars and the title                    |

The wheel's slice and confetti colors are in `client/src/features/wheels/wheelColors.js`.

## Fonts

Bebas Neue for the site title and missing posters. Barlow for everything else.

## Not redesigned yet

The layouts of the login page and list panel.
