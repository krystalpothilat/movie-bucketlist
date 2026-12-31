import {
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from '@testing-library/react';
import HomePage from './HomePage';

jest.mock('../app/AuthContext', () => ({
  useAuth: () => ({ logout: () => {} }),
}));

let lists;
let movies;
let addBody;
let failWith;
let savedData;

const reply = (body, status = 200) => ({
  ok: status < 400,
  status,
  json: async () => body,
  text: async () => body,
});

const movie = (id, title) => ({
  id: `lm-${id}`,
  movieId: id,
  title,
  genre: [],
});

beforeEach(() => {
  process.env.REACT_APP_OMDB_API_KEY = 'test';
  addBody = null;
  failWith = null;
  savedData = [];
  lists = [
    { id: 'l1', name: 'Scary' },
    { id: 'l2', name: 'Comedy' },
  ];
  movies = { l1: [movie('m1', 'Alien')], l2: [movie('m2', 'Airplane')] };

  global.fetch = jest.fn(async (url, options = {}) => {
    if (url.includes('omdbapi')) {
      return reply({
        Response: 'True',
        Title: 'Scream',
        Plot: 'Ghostface.',
        Genre: 'Horror, Mystery',
        Year: '1996',
        Poster: 'https://img.test/scream.jpg',
        imdbID: 'tt1',
      });
    }
    if (url.includes('get-saved-wheels')) return reply([]);
    if (url.includes('get-lists')) {
      return reply(
        lists.map((l) => ({ ...l, _count: { movies: movies[l.id].length } }))
      );
    }
    if (failWith) return reply(...failWith);
    if (url.includes('delete-movie')) {
      const { movieId, listId } = JSON.parse(options.body);
      movies[listId] = movies[listId].filter((m) => m.movieId !== movieId);
      return reply({ success: true });
    }
    if (url.includes('update-user-data')) {
      savedData.push(JSON.parse(options.body));
      return reply({});
    }
    if (url.includes('add-movie')) {
      addBody = JSON.parse(options.body);
      movies[addBody.listId].push(movie('m3', addBody.title));
      return reply({}, 201);
    }
    if (url.includes('lists/create')) {
      const list = { id: 'l3', name: JSON.parse(options.body).name };
      lists.push(list);
      movies.l3 = [];
      return reply(list, 201);
    }
    const id = url.match(/lists\/(\w+)/)[1];
    if (options.method === 'DELETE') {
      lists = lists.filter((l) => l.id !== id);
      return reply({ success: true });
    }
    return reply(movies[id]);
  });
});

// Popups close on an outside mousedown, so fire it like a real click does
const click = (element) => {
  fireEvent.mouseDown(element);
  fireEvent.click(element);
};
const type = (element, value) =>
  fireEvent.change(element, { target: { value } });

const card = (title) => screen.queryByRole('img', { name: title });

const listRow = (name) =>
  screen
    .getByText(name, { selector: '.list-panel-item-name' })
    .closest('.list-panel-item');

const deleteList = async (name) => {
  const row = listRow(name);
  click(within(row).getByTitle('Edit'));
  click(screen.getByText('Delete'));
  click(screen.getByText('Confirm'));
};

const searchForMovie = async () => {
  click(screen.getByRole('button', { name: /add/i }));
  type(screen.getByPlaceholderText('Enter movie name'), 'scream');
  click(screen.getByText('Search'));
  return screen.findByText('Add movie', {
    selector: '.add-movie-confirm-button',
  });
};

test('a deleted movie disappears and the popup closes', async () => {
  render(<HomePage />);
  click(await screen.findByRole('img', { name: 'Alien' }));
  click(screen.getByText('Delete'));

  await waitFor(() => expect(card('Alien')).not.toBeInTheDocument());
  expect(screen.queryByPlaceholderText('Add notes...')).not.toBeInTheDocument();
  expect(screen.getByText('0 movies')).toBeInTheDocument();
});

test('a refused delete keeps the movie and shows why', async () => {
  render(<HomePage />);
  click(await screen.findByRole('img', { name: 'Alien' }));
  failWith = ['Only admins can delete movies', 403];
  click(screen.getByText('Delete'));

  expect(await screen.findByRole('alert')).toHaveTextContent(
    'Only admins can delete movies'
  );
  expect(screen.getByPlaceholderText('Add notes...')).toBeInTheDocument();
});

test('seen previews on the popup border, and the card updates on Save', async () => {
  render(<HomePage />);
  const alien = await screen.findByRole('img', { name: 'Alien' });
  const alienCard = alien.closest('.movie-card');

  click(alien);
  click(screen.getByRole('button', { name: 'Yes' }));
  expect(savedData).toEqual([]);
  expect(alienCard).not.toHaveClass('seen');
  expect(document.querySelector('.pop-up')).toHaveClass('seen');

  click(screen.getByText('Save'));
  await waitFor(() => expect(alienCard).toHaveClass('seen'));
  expect(savedData).toHaveLength(1);
  expect(savedData[0]).toMatchObject({ movieId: 'm1', seen: true });

  click(alien);
  click(screen.getByRole('button', { name: 'No' }));
  click(screen.getByText('Save'));
  await waitFor(() => expect(alienCard).not.toHaveClass('seen'));
});

test('a failed save keeps the popup open and leaves the card alone', async () => {
  render(<HomePage />);
  const alien = await screen.findByRole('img', { name: 'Alien' });
  click(alien);
  failWith = ['error', 500];
  click(screen.getByRole('button', { name: 'Yes' }));
  click(screen.getByText('Save'));

  expect(await screen.findByRole('alert')).toHaveTextContent('Could not save');
  expect(alien.closest('.movie-card')).not.toHaveClass('seen');
});

test('Save stores notes, closes the popup and keeps them on reopen', async () => {
  render(<HomePage />);
  click(await screen.findByRole('img', { name: 'Alien' }));
  type(screen.getByPlaceholderText('Add notes...'), 'So good');
  click(screen.getByText('Save'));

  await waitFor(() =>
    expect(screen.queryByPlaceholderText('Add notes...')).toBeNull()
  );
  click(card('Alien'));
  expect(screen.getByPlaceholderText('Add notes...')).toHaveValue('So good');
});

test('adding a movie sends its poster and shows the movie', async () => {
  render(<HomePage />);
  await screen.findByRole('img', { name: 'Alien' });
  click(await searchForMovie());

  expect(
    await screen.findByRole('img', { name: 'Scream' })
  ).toBeInTheDocument();
  await waitFor(() =>
    expect(screen.queryByPlaceholderText('Enter movie name')).toBeNull()
  );
  expect(addBody).toEqual({
    title: 'Scream',
    poster: 'https://img.test/scream.jpg',
    genre: ['Horror', 'Mystery'],
    year: '1996',
    listId: 'l1',
  });
});

test('deleting the open list switches to the next one', async () => {
  render(<HomePage />);
  await screen.findByRole('img', { name: 'Alien' });
  await deleteList('Scary');

  expect(
    await screen.findByRole('img', { name: 'Airplane' })
  ).toBeInTheDocument();
  expect(card('Alien')).not.toBeInTheDocument();
});

test('with no lists, adding explains why; a new list is then selected', async () => {
  lists = [];
  render(<HomePage />);
  await screen.findByText('No lists yet.');
  click(await searchForMovie());
  expect(await screen.findByRole('alert')).toHaveTextContent(
    'Create a list first'
  );

  click(screen.getByText('+ New List'));
  type(screen.getByPlaceholderText('List name...'), 'Date Night');
  click(screen.getByText('Create'));

  await waitFor(() => expect(listRow('Date Night')).toHaveClass('active'));
});

test('sorts by rating, with ties and unrated movies alphabetical', async () => {
  movies.l1 = [
    { ...movie('1', 'Unrated B'), rating: null },
    { ...movie('2', 'Low'), rating: 0.5 },
    { ...movie('3', 'Top B'), rating: 5 },
    { ...movie('4', 'Unrated A'), rating: null },
    { ...movie('5', 'Top A'), rating: 5 },
  ];
  render(<HomePage />);
  await screen.findByRole('img', { name: 'Low' });
  const titles = () =>
    [...document.querySelectorAll('.movie-title')].map((t) => t.textContent);
  const select = document.querySelector('#sortBySelect');

  expect([...select.options].map((o) => o.text)).toEqual([
    'Alphabetical',
    'Your Rating',
  ]);
  type(select, 'rating');
  expect(screen.getAllByLabelText(/^Rated/)).toHaveLength(3);
  expect(screen.getAllByLabelText('Rated 5 out of 5')).toHaveLength(2);
  expect(screen.getByLabelText('Rated 0.5 out of 5')).toBeInTheDocument();
  expect(titles()).toEqual(['Top A', 'Top B', 'Low', 'Unrated A', 'Unrated B']);
  type(select, 'alphabetical');
  expect(titles()).toEqual(['Low', 'Top A', 'Top B', 'Unrated A', 'Unrated B']);
});

test('counts seen movies, filters by seen, and says when nothing matches', async () => {
  movies.l1 = [
    { ...movie('1', 'Watched'), seen: true },
    { ...movie('2', 'Unwatched'), seen: false },
  ];
  render(<HomePage />);
  expect(await screen.findByText('1 of 2 seen')).toBeInTheDocument();

  const filter = screen.getByLabelText('Seen');
  type(filter, 'yes');
  expect(card('Watched')).toBeInTheDocument();
  expect(card('Unwatched')).toBeNull();
  type(filter, '');
  expect(card('Unwatched')).toBeInTheDocument();

  type(screen.getByLabelText('Find a movie in this list'), 'zzz');
  expect(screen.getByText(/No movies match/)).toBeInTheDocument();
});
