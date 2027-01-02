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
let searches;
let wheels;

const searchResults = [
  {
    tmdbId: '10',
    title: 'Scream',
    year: '1996',
    description: 'Ghostface.',
    genre: ['Horror', 'Mystery'],
    poster: 'https://img.test/scream.jpg',
    thumbnail: 'https://img.test/scream-small.jpg',
  },
  {
    tmdbId: '11',
    title: 'Scream 2',
    year: '1997',
    description: '',
    genre: ['Horror'],
    poster: '',
    thumbnail: '',
  },
];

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
  searches = [];
  wheels = [];
  addBody = null;
  failWith = null;
  savedData = [];
  lists = [
    { id: 'l1', name: 'Scary' },
    { id: 'l2', name: 'Comedy' },
  ];
  movies = { l1: [movie('m1', 'Alien')], l2: [movie('m2', 'Airplane')] };

  global.fetch = jest.fn(async (url, options = {}) => {
    if (url.includes('movies/search')) {
      searches.push(url);
      return reply(url.includes('zzz') ? [] : searchResults);
    }
    if (url.includes('get-saved-wheels')) return reply(wheels);
    if (url.includes('get-lists')) {
      return reply(
        lists.map((l) => ({
          role: 'admin',
          ...l,
          _count: { movies: movies[l.id].length },
          members: l.members ?? [{ id: 'a' }, { id: 'b' }],
        }))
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
      const { title } = searchResults.find((m) => m.tmdbId === addBody.tmdbId);
      movies[addBody.listId].push(movie('m3', title));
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
  click(within(row).getByText('Edit'));
  click(screen.getByText('Delete', { selector: '.list-panel-delete' }));
  click(screen.getByText('Delete list'));
};

const openSearch = (text) => {
  click(screen.getByRole('button', { name: 'Add movie' }));
  type(screen.getByLabelText('Search for a movie to add'), text);
};

const pickMovie = async () => {
  openSearch('scream');
  click(await screen.findByText('Scream'));
  return screen.getByText('Add movie', { selector: '.pop-up button' });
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
  failWith = ['Only editors can delete movies', 403];
  click(screen.getByText('Delete'));

  expect(await screen.findByRole('alert')).toHaveTextContent(
    'Only editors can delete movies'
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

test('adding a movie sends its TMDB id and shows the movie', async () => {
  render(<HomePage />);
  await screen.findByRole('img', { name: 'Alien' });
  click(await pickMovie());

  expect(
    await screen.findByRole('img', { name: 'Scream' })
  ).toBeInTheDocument();
  await waitFor(() =>
    expect(screen.queryByLabelText('Search for a movie to add')).toBeNull()
  );
  expect(addBody).toEqual({ tmdbId: '10', listId: 'l1' });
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
  await screen.findByText('Make your first list');
  click(await pickMovie());
  expect(await screen.findByRole('alert')).toHaveTextContent(
    'Create a list first'
  );

  click(screen.getByLabelText('Close'));
  type(screen.getByLabelText('List name'), 'Date Night');
  click(screen.getByText('Create list'));

  await waitFor(() => expect(listRow('Date Night')).toHaveClass('active'));
  expect(screen.queryByText('Make your first list')).toBeNull();
  expect(await screen.findByText(/This list is empty/)).toBeInTheDocument();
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

test('search lists options, marks ones in the list, and can go back', async () => {
  movies.l1 = [{ ...movie('1', 'Scream'), year: '1996' }];
  render(<HomePage />);
  await screen.findByText('0 of 1 seen');
  openSearch('scream');

  expect(await screen.findByText('Scream 2')).toBeInTheDocument();
  expect(screen.getByText(/already in this list/)).toHaveTextContent('1996');
  expect(searches).toHaveLength(1);

  click(screen.getByText('Scream 2'));
  expect(screen.getByRole('dialog')).toHaveTextContent('1997');
  click(screen.getByText('Back to results'));
  expect(screen.getByText('Scream 2')).toBeVisible();

  type(screen.getByLabelText('Search for a movie to add'), 'zzz');
  expect(
    await screen.findByText(/Nothing found for "zzz"/)
  ).toBeInTheDocument();
});

test('only the button that was pressed shows progress', async () => {
  render(<HomePage />);
  const alien = await screen.findByRole('img', { name: 'Alien' });

  click(alien);
  click(screen.getByText('Save'));
  expect(screen.getByText('Saving...')).toBeDisabled();
  expect(screen.getByText('Delete')).toBeDisabled();
  await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());

  click(alien);
  click(screen.getByText('Delete'));
  expect(screen.getByText('Deleting...')).toBeDisabled();
  expect(screen.getByText('Save')).toBeDisabled();
  await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
});

test('a wrong invite code says so', async () => {
  render(<HomePage />);
  await screen.findByRole('img', { name: 'Alien' });
  failWith = ['Code not found', 404];
  type(screen.getByLabelText('Have an invite code?'), 'abc123');
  click(screen.getByText('Join'));

  expect(await screen.findByRole('alert')).toHaveTextContent('Code not found');
});

const wheel = (id, name, listId) => ({ id, name, listId, movies: [] });
const shownWheelTabs = () =>
  [
    ...document.querySelectorAll('.wheel-page:not([hidden]) nav .wheel-tab'),
  ].map((tab) => tab.textContent);

test('each list shows its own wheels, and unsaved work waits', async () => {
  wheels = [wheel('w1', 'Scary wheel', 'l1'), wheel('w2', 'Funny', 'l2')];
  render(<HomePage />);
  await screen.findByRole('img', { name: 'Alien' });
  click(screen.getByText('Wheel'));
  expect(shownWheelTabs()).toEqual(['Scary wheel', 'New wheel']);
  type(screen.getByLabelText('Wheel name'), 'Half done');

  click(screen.getByText('Comedy'));
  await waitFor(() => expect(shownWheelTabs()).toEqual(['Funny', 'New wheel']));
  click(screen.getByText('Scary', { selector: '.list-panel-item-name' }));
  await waitFor(() =>
    expect(shownWheelTabs()).toEqual(['Scary wheel', 'New wheel'])
  );
  expect(screen.getByDisplayValue('Half done')).toBeInTheDocument();
});

test('deleting a list removes its wheels, and keeps the others', async () => {
  wheels = [wheel('w1', 'Scary wheel', 'l1'), wheel('w2', 'Funny', 'l2')];
  render(<HomePage />);
  await screen.findByRole('img', { name: 'Alien' });
  click(screen.getByText('Wheel'));
  await deleteList('Scary');

  await waitFor(() => expect(shownWheelTabs()).toEqual(['Funny', 'New wheel']));
  expect(screen.queryByText('Scary wheel')).toBeNull();
});

test.each([
  ['viewer', false],
  ['editor', true],
])('a %s sees the buttons to change movies: %s', async (role, canEdit) => {
  lists[0].role = role;
  render(<HomePage />);
  const alien = await screen.findByRole('img', { name: 'Alien' });
  const shown = (name) => screen.queryByRole('button', { name }) !== null;
  expect(shown('Add movie')).toBe(canEdit);

  click(alien);
  expect(shown('Save')).toBe(true);
  expect(shown('Delete')).toBe(canEdit);
});

test.each([
  ['admin', ['People in Scary', 'Share Scary', 'Edit Scary']],
  ['editor', ['Share Scary', 'Leave Scary']],
  ['viewer', ['Leave Scary']],
])('list buttons for a %s', async (role, expected) => {
  lists[0].role = role;
  render(<HomePage />);
  await screen.findByRole('img', { name: 'Alien' });
  const labels = within(listRow('Scary'))
    .getAllByRole('button')
    .map((button) => button.getAttribute('aria-label'))
    .filter(Boolean);
  expect(labels).toEqual(expected);
});

test('a list with nobody else in it has no person icon', async () => {
  lists[0].members = [{ id: 'a' }];
  render(<HomePage />);
  await screen.findByRole('img', { name: 'Alien' });
  expect(screen.queryByLabelText('People in Scary')).toBeNull();
  expect(screen.getByLabelText('People in Comedy')).toBeInTheDocument();
});
