import { useState } from 'react';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import WheelDisplay from './WheelDisplay';

const allMovies = [
  { movieId: 'm1', title: 'Alien' },
  { movieId: 'm2', title: 'Scream' },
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
const pick = (title) =>
  fireEvent.click(
    screen.getByText(title, { selector: '.wd-movie-title:not(.pinned)' })
  );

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
  fireEvent.click(screen.getByText('+ New Wheel'));
  fireEvent.change(screen.getByPlaceholderText('Create a wheel picker'), {
    target: { value: 'Horror' },
  });
  fireEvent.click(screen.getByText('Create'));
  pick('Alien');
  pick('Scream');
  fireEvent.click(screen.getByText('Save wheel'));

  expect(await screen.findByRole('status')).toHaveTextContent('Wheel saved');
  expect(requests[0].url).toContain('/save-wheel');
  expect(requests[0].data).toEqual({
    name: 'Horror',
    movies: [
      { movieId: 'm1', color: 0 },
      { movieId: 'm2', color: 1 },
    ],
  });
  expect(screen.queryByText(/\(draft\)/)).toBeNull();
});

test('opens and updates a saved wheel', async () => {
  render(<Wheel wheels={[savedWheel]} />);
  fireEvent.click(screen.getByText('Date Night'));
  expect(slices()).toEqual(['Alien']);

  pick('Scream');
  fireEvent.click(screen.getByText('Save wheel'));
  expect(await screen.findByRole('status')).toHaveTextContent('Wheel updated');
  expect(requests[0].url).toContain('/update-wheel/w1');
  expect(screen.getByText('2 movies')).toBeInTheDocument();
});

test('deletes a wheel, and keeps it if the server refuses', async () => {
  render(<Wheel wheels={[savedWheel]} />);
  status = 500;
  fireEvent.click(screen.getByText('✕'));
  expect(await screen.findByRole('status')).toHaveTextContent(
    'Could not delete'
  );
  expect(screen.getByText('Date Night')).toBeInTheDocument();

  status = 200;
  fireEvent.click(screen.getByText('✕'));
  await waitFor(() => expect(screen.queryByText('Date Night')).toBeNull());
  expect(requests[1].url).toContain('/delete-wheel/w1');
});
