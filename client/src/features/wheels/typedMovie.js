export const MAX_TITLE_LENGTH = 100; // the server cuts longer titles too

// Text typed onto the wheel. It isn't a saved movie, so its id comes from the
// title, which also stops the same text being added twice.
export const createTypedMovie = (title) => ({
  movieId: `typed:${title.toLowerCase()}`,
  title,
  image: '',
  isTyped: true,
});
