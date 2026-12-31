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

const Wheel = ({ wheels, onAddToList, canSaveWheels = true }) => {
  const [allWheels, setAllWheels] = useState(wheels);
  return (
    <WheelDisplay
      allMovies={allMovies}
      listId="l1"
      canSaveWheels={canSaveWheels}
      allWheels={allWheels}
      setAllWheels={setAllWheels}
      onAddToList={onAddToList}
    />
  );
};

const slices = () =>
  [...document.querySelectorAll('.wheel-slice-label')].map(
    (label) => label.textContent
  );
const pick = (title) => {
  fireEvent.click(screen.getByText('All movies'));
  // A seen movie's label also says "Seen"
  fireEvent.click(
    screen.getByRole('checkbox', { name: new RegExp(`^${title}`) })
  );
};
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
    listId: 'l1',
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
  fireEvent.click(screen.getByText('Leave wheel'));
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

  fireEvent.click(screen.getByText('On the wheel (2)'));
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

  fireEvent.click(screen.getByText('Reset'));
  expect(slices()).toEqual(['Alien', 'Scream']);
  expect(screen.queryByText('Reset')).toBeNull();
  jest.useRealTimers();
});

test('lists what is on the wheel, and Reset undoes the removals', async () => {
  render(<Wheel wheels={[]} />);
  ['Alien', 'Scream', 'Jaws'].forEach(pick);
  fireEvent.click(screen.getByText('On the wheel (3)'));

  fireEvent.click(screen.getByLabelText('Remove Scream'));
  fireEvent.click(screen.getByLabelText('Remove Alien'));
  expect(slices()).toEqual(['Jaws']);
  fireEvent.click(screen.getByText('Reset'));
  expect(slices()).toEqual(['Alien', 'Scream', 'Jaws']);

  fireEvent.click(screen.getByLabelText('Remove Jaws'));
  fireEvent.click(screen.getByText('Clear all'));
  expect(slices()).toEqual([]);
  fireEvent.click(screen.getByText('Reset'));
  expect(slices()).toEqual(['Alien', 'Scream', 'Jaws']);

  // Adding a movie back by hand means Reset must not add it twice
  fireEvent.click(screen.getByLabelText('Remove Jaws'));
  pick('Jaws');
  expect(screen.queryByText('Reset')).toBeNull();

  // Saving keeps the removals for good
  fireEvent.click(screen.getByText('On the wheel (3)'));
  fireEvent.click(screen.getByLabelText('Remove Jaws'));
  fireEvent.click(screen.getByText('Save'));
  expect(await screen.findByText('Saved')).toBeDisabled();
  expect(screen.queryByText('Reset')).toBeNull();
});

const typeOnWheel = (text) => {
  fireEvent.click(screen.getByText('All movies'));
  fireEvent.change(screen.getByLabelText('Find a movie or type anything'), {
    target: { value: text },
  });
};

test('typed text goes on the wheel but is not saved, until it is added as a movie', async () => {
  let added;
  const onAddToList = jest.fn((title, onAdded) => {
    added = onAdded;
  });
  render(<Wheel wheels={[]} onAddToList={onAddToList} />);
  pick('Alien');
  typeOnWheel(' Doomsday ');
  fireEvent.click(screen.getByText('Put “Doomsday” on the wheel'));
  expect(slices()).toEqual(['Alien', 'Doomsday']);

  fireEvent.click(screen.getByText('Save'));
  expect(await screen.findByText('Saved')).toBeDisabled();
  expect(requests[0].data.movies).toEqual([{ movieId: 'm1', color: 0 }]);

  // Still on the wheel, and leaving says it will be gone
  expect(slices()).toEqual(['Alien', 'Doomsday']);
  fireEvent.click(tab('New wheel'));
  expect(screen.getByRole('alert')).toHaveTextContent('aren’t saved');
  fireEvent.click(screen.getByText('Keep editing'));

  expect(screen.getAllByText('Add to list')).toHaveLength(1);
  fireEvent.click(screen.getByText('Add to list'));
  expect(onAddToList.mock.calls[0][0]).toBe('Doomsday');
  act(() => added({ movieId: 'm9', title: 'Avengers: Doomsday', image: null }));
  expect(slices()).toEqual(['Alien', 'Avengers: Doomsday']);
  expect(screen.queryByText('Add to list')).toBeNull();
  expect(screen.getByText('Save')).toBeEnabled();
});

test('does not offer to add text that is already a movie here', () => {
  render(<Wheel wheels={[]} />);
  typeOnWheel('alien');
  expect(screen.queryByText(/on the wheel$/)).toBeNull();
  typeOnWheel('alie');
  expect(screen.getByText('Put “alie” on the wheel')).toBeInTheDocument();
});

test('stops clearly inside the winning slice, and only animates a spin', () => {
  jest.useFakeTimers();
  render(<Wheel wheels={[savedWheel]} />);
  pick('Scream');
  pick('Jaws');
  const wheel = document.querySelector('.wheel');

  for (let i = 0; i < 50; i += 1) {
    fireEvent.click(screen.getByText(/^Spin/, { selector: 'button' }));
    expect(wheel).toHaveClass('spinning');
    act(() => jest.advanceTimersByTime(4000));

    const rotation = Number(
      wheel.getAttribute('transform').match(/rotate\((.*)\)/)[1]
    );
    const slice = ((360 - (rotation % 360)) % 360) / 120;
    expect(slice % 1).toBeGreaterThan(0.1);
    expect(slice % 1).toBeLessThan(0.9);
    expect(document.querySelector('.wheel-status').textContent).toBe(
      slices()[Math.floor(slice)]
    );
  }

  fireEvent.click(tab('New wheel'));
  fireEvent.click(screen.getByText('Leave wheel'));
  expect(wheel).not.toHaveClass('spinning');
  jest.useRealTimers();
});

test('someone who can only view can spin, but gets no save or delete', () => {
  render(<Wheel wheels={[savedWheel]} canSaveWheels={false} />);
  expect(slices()).toEqual(['Alien']);
  expect(screen.queryByLabelText('Wheel name')).toBeNull();
  expect(screen.queryByText('Save')).toBeNull();
  expect(screen.queryByText('Delete')).toBeNull();
  pick('Scream');
  expect(screen.getByText('Spin')).toBeEnabled();

  fireEvent.click(tab('New wheel'));
  expect(slices()).toEqual([]);
});
