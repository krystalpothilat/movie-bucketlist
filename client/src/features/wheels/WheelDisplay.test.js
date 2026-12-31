import { useState } from 'react';
import {
  act,
  fireEvent,
  render,
  screen,
  waitFor,
} from '@testing-library/react';
import WheelDisplay from './WheelDisplay';

const allMovies = [
  { movieId: 'm1', title: 'Alien' },
  { movieId: 'm2', title: 'Scream' },
  { movieId: 'm3', title: 'Jaws', seen: true },
];

const savedWheel = {
  id: 'w1',
  name: 'Date Night',
  movies: [{ id: 'wm1', movieId: 'm1', color: 0, movie: { title: 'Alien' } }],
};

const Wheel = ({ wheels }) => {
  const [allWheels, setAllWheels] = useState(wheels);
  return (
    <WheelDisplay
      allMovies={allMovies}
      allWheels={allWheels}
      setAllWheels={setAllWheels}
    />
  );
};

const slices = () =>
  [...document.querySelectorAll('.wheel-slice-label')].map(
    (label) => label.textContent
  );
const pick = (title) => fireEvent.click(screen.getByLabelText(title));
const rename = (name) =>
  fireEvent.change(screen.getByLabelText('Wheel name'), {
    target: { value: name },
  });
const tab = (name) => screen.queryByRole('button', { name });

let requests;
let status;

beforeEach(() => {
  requests = [];
  status = 200;
  global.fetch = jest.fn(async (url, { method, body }) => {
    const data = body && JSON.parse(body);
    requests.push({ url, method, data });
    return {
      ok: status < 400,
      status,
      text: async () => 'error',
      json: async () => ({
        id: 'w1',
        name: data.name,
        movies: data.movies.map((m) => ({
          ...m,
          movie: allMovies.find((movie) => movie.movieId === m.movieId),
        })),
      }),
    };
  });
});

test('saves a new wheel by movie id', async () => {
  render(<Wheel wheels={[]} />);
  expect(screen.getByText('Save')).toBeDisabled();
  rename('Horror');
  expect(screen.getByText('Save')).toBeDisabled();
  pick('Alien');
  pick('Scream');
  fireEvent.click(screen.getByText('Save'));

  expect(await screen.findByRole('status')).toHaveTextContent('Wheel saved');
  expect(requests[0].url).toContain('/save-wheel');
  expect(requests[0].data).toEqual({
    name: 'Horror',
    movies: [
      { movieId: 'm1', color: 0 },
      { movieId: 'm2', color: 1 },
    ],
  });
  expect(screen.getByText('Saved')).toBeDisabled();
  expect(tab('Horror')).toHaveAttribute('aria-pressed', 'true');
});

test('opens the first saved wheel and updates it', async () => {
  render(<Wheel wheels={[savedWheel]} />);
  expect(slices()).toEqual(['Alien']);
  expect(screen.getByText('Saved')).toBeDisabled();

  pick('Scream');
  fireEvent.click(screen.getByText('Save'));
  expect(await screen.findByText('Saved')).toBeDisabled();
  expect(requests[0].url).toContain('/update-wheel/w1');
  expect(slices()).toEqual(['Alien', 'Scream']);
});

test('asks before dropping unsaved changes', () => {
  render(<Wheel wheels={[savedWheel]} />);
  pick('Scream');
  fireEvent.click(tab('New wheel'));
  expect(screen.getByRole('alert')).toHaveTextContent('haven’t saved');

  fireEvent.click(screen.getByText('Keep editing'));
  expect(slices()).toEqual(['Alien', 'Scream']);

  fireEvent.click(tab('New wheel'));
  fireEvent.click(screen.getByText('Discard changes'));
  expect(slices()).toEqual([]);
  expect(screen.getByLabelText('Wheel name')).toHaveValue('');
});

test('confirms a delete, and keeps the wheel if the server refuses', async () => {
  render(<Wheel wheels={[savedWheel]} />);
  status = 500;
  fireEvent.click(screen.getByText('Delete'));
  expect(requests).toHaveLength(0);
  fireEvent.click(screen.getByText('Delete wheel'));
  expect(await screen.findByRole('status')).toHaveTextContent(
    'Could not delete'
  );
  expect(tab('Date Night')).toBeInTheDocument();

  status = 200;
  if (!screen.queryByText('Delete wheel')) {
    fireEvent.click(screen.getByText('Delete'));
  }
  fireEvent.click(screen.getByText('Delete wheel'));
  await waitFor(() => expect(tab('Date Night')).toBeNull());
  expect(requests[1].url).toContain('/delete-wheel/w1');
});

test('quick fill adds unseen movies only, and Clear all empties the wheel', () => {
  render(<Wheel wheels={[]} />);
  fireEvent.click(screen.getByText('Add all 2 unseen movies'));
  expect(slices().sort()).toEqual(['Alien', 'Scream']);
  expect(screen.queryByText(/unseen/)).toBeNull();

  fireEvent.click(screen.getByText('Clear all'));
  expect(slices()).toEqual([]);
});

test('shows the winner after a spin and can take it off', () => {
  jest.useFakeTimers();
  render(<Wheel wheels={[]} />);
  expect(screen.getByText('Spin')).toBeDisabled();
  pick('Alien');
  pick('Scream');
  fireEvent.click(screen.getByText('Spin'));
  expect(screen.getByText('Spinning...')).toBeInTheDocument();

  act(() => jest.advanceTimersByTime(4000));
  const winner = document.querySelector('.wheel-status').textContent;
  expect(['Alien', 'Scream']).toContain(winner);
  expect(screen.getByRole('img', { name: winner })).toBeInTheDocument();

  fireEvent.click(screen.getByText('Take it off'));
  expect(slices()).not.toContain(winner);
  jest.useRealTimers();
});
