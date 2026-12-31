export const MAX_TITLE_LENGTH = 100;

// Text typed onto the wheel, for now only: it is never saved. Its id comes from
// the title, which also stops the same text being added twice.
export const createTypedMovie = (title) => ({
  movieId: `typed:${title.toLowerCase()}`,
  title,
  image: '',
  isTyped: true,
});
