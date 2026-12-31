import React, { useState, useEffect, useRef } from 'react';
import '../../styles/WheelDisplay.css';
import Wheel from './Wheel';
import Confetti from './Confetti';
import { getColorIndex } from './wheelColors';
import WheelPicker from './WheelPicker';
import ToastMessage from '../../app/components/ToastMessage';
import { ApiFetch } from '../../app/utils/ApiFetch';

const SPIN_DURATION_MS = 4000;
const NEW_WHEEL = { id: null, name: '', movies: [] };

// The API nests each movie's details; the wheel only needs a few of them
const toWheel = ({ id, name, movies }) => ({
  id,
  name,
  movies: (movies || []).map(({ movieId, movie }) => ({
    movieId,
    title: movie?.title || '',
    image: movie?.poster || '',
  })),
});

// Typed movies are only for the moment, so they are never saved
const getSavableMovies = (wheel) => wheel.movies.filter((m) => !m.isTyped);

const isSameWheel = (a, b) =>
  a.name === b.name &&
  getSavableMovies(a)
    .map((m) => m.movieId)
    .join() ===
    getSavableMovies(b)
      .map((m) => m.movieId)
      .join();

// How far to turn so the pointer, at the top, ends up on the given slice.
// Stays off the slice's edges, so it never stops on a line between two movies.
const getTurnToSlice = (rotation, index, total) => {
  const sliceAngle = 360 / total;
  const positionInSlice = 0.12 + Math.random() * 0.76;
  const pointerAngle = (index + positionInSlice) * sliceAngle;
  return 360 - ((rotation + pointerAngle) % 360);
};

const prefersReducedMotion = () =>
  window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches;

const WheelDisplay = ({
  allMovies = [],
  allWheels = [],
  listId,
  canEdit,
  setAllWheels,
  onAddToList,
}) => {
  const savedWheels = allWheels.map(toWheel);

  const [wheel, setWheel] = useState(savedWheels[0] || NEW_WHEEL);
  const [removed, setRemoved] = useState([]); // since the wheel was opened or saved
  const [openCount, setOpenCount] = useState(0);
  const [spinning, setSpinning] = useState(false);
  const [rotation, setRotation] = useState(0);
  const [winner, setWinner] = useState(null);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [pendingAction, setPendingAction] = useState(null); // 'save' or 'delete'
  const [confirming, setConfirming] = useState(null); // 'delete' or a wheel to open
  const [toastAction, setToastAction] = useState(null);
  const spinTimerRef = useRef(null);

  useEffect(() => () => clearTimeout(spinTimerRef.current), []);

  const savedVersion =
    savedWheels.find((saved) => saved.id === wheel.id) || NEW_WHEEL;
  // Someone who can't save has nothing to lose by leaving
  const hasChanges = canEdit && !isSameWheel(wheel, savedVersion);
  const savableMovies = getSavableMovies(wheel);
  const hasTyped = savableMovies.length < wheel.movies.length;
  const canSave = hasChanges && savableMovies.length > 0 && !pendingAction;

  const showToast = (type) => setToastAction({ type });

  // Any change to the movies cancels a spin, so it can't land on an old slice
  const resetSpin = () => {
    clearTimeout(spinTimerRef.current);
    setSpinning(false);
    setWinner(null);
  };

  const setMovies = (movies) => {
    setWheel((prev) => ({ ...prev, movies }));
    resetSpin();
  };

  const addMovies = (movies) => {
    const addedIds = new Set(movies.map((movie) => movie.movieId));
    setMovies([
      ...wheel.movies,
      ...movies.map(({ movieId, title, image, isTyped }) => ({
        movieId,
        title,
        image,
        isTyped,
      })),
    ]);
    setRemoved((prev) => prev.filter((r) => !addedIds.has(r.movie.movieId)));
  };

  // Remembers where the movie was, so Reset can put it back there
  const removeMovie = ({ movieId }) => {
    const index = wheel.movies.findIndex((m) => m.movieId === movieId);
    setMovies(wheel.movies.filter((m) => m.movieId !== movieId));
    setRemoved((prev) => [...prev, { movie: wheel.movies[index], index }]);
  };

  // Swaps typed text for the real movie once it has been added to the list
  const replaceTyped = (typedId, { movieId, title, image }) => {
    const added = { movieId, title, image: image || '' };
    if (wheel.movies.some((m) => m.movieId === movieId)) {
      setMovies(wheel.movies.filter((m) => m.movieId !== typedId));
      return;
    }
    const swap = (m) => (m?.movieId === typedId ? added : m);
    setWheel((prev) => ({ ...prev, movies: prev.movies.map(swap) }));
    setWinner(swap);
  };

  const clearMovies = () => {
    setMovies([]);
    setRemoved((prev) => [
      ...prev,
      ...wheel.movies.map((movie) => ({ movie, index: 0 })),
    ]);
  };

  // Undoes the removals, last one first
  const putBackRemoved = () => {
    const movies = [...wheel.movies];
    [...removed]
      .reverse()
      .forEach(({ movie, index }) => movies.splice(index, 0, movie));
    setMovies(movies);
    setRemoved([]);
  };

  const openWheel = (nextWheel) => {
    setWheel(nextWheel);
    setRemoved([]);
    setOpenCount((prev) => prev + 1);
    setRotation(0);
    setConfirming(null);
    resetSpin();
  };

  const requestOpen = (nextWheel) => {
    if (hasChanges || hasTyped) setConfirming(nextWheel);
    else openWheel(nextWheel);
  };

  const spin = () => {
    if (wheel.movies.length < 2 || spinning) return;
    setWinner(null);
    setSpinning(true);

    const { movies } = wheel;
    const winnerIndex = Math.floor(Math.random() * movies.length);
    const extraSpins = 5 + Math.floor(Math.random() * 5);
    setRotation(
      rotation +
        360 * extraSpins +
        getTurnToSlice(rotation, winnerIndex, movies.length)
    );

    spinTimerRef.current = setTimeout(
      () => {
        setSpinning(false);
        setWinner(movies[winnerIndex]);
      },
      prefersReducedMotion() ? 0 : SPIN_DURATION_MS
    );
  };

  // Creates the wheel, or updates it if it was saved before
  const saveWheel = async () => {
    const path = wheel.id
      ? `/api/wheels/update-wheel/${wheel.id}`
      : '/api/wheels/save-wheel';

    setPendingAction('save');
    try {
      const response = await ApiFetch(path, {
        method: 'POST',
        body: JSON.stringify({
          name: wheel.name,
          listId, // where a new wheel is kept
          movies: savableMovies.map((movie, i) => ({
            movieId: movie.movieId,
            color: getColorIndex(i, savableMovies.length),
          })),
        }),
      });

      if (!response.ok) {
        console.error('Error saving wheel:', await response.text());
        showToast('save_failed');
        return;
      }

      const saved = await response.json();
      setAllWheels((prev) =>
        wheel.id
          ? prev.map((w) => (w.id === saved.id ? saved : w))
          : [...prev, saved]
      );
      // Keeps the winner on screen; only the id and name can have changed
      setWheel((prev) => ({ ...prev, id: saved.id, name: saved.name }));
      setRemoved([]);
      setConfirming(null);
      showToast('saved');
    } catch (error) {
      console.error('Error saving wheel:', error);
      showToast('save_failed');
    } finally {
      setPendingAction(null);
    }
  };

  const deleteWheel = async () => {
    setPendingAction('delete');
    try {
      const response = await ApiFetch(`/api/wheels/delete-wheel/${wheel.id}`, {
        method: 'DELETE',
      });

      if (!response.ok) {
        console.error('Error deleting wheel:', await response.text());
        showToast('delete_failed');
        return;
      }

      setAllWheels((prev) => prev.filter((w) => w.id !== wheel.id));
      openWheel(savedWheels.find((w) => w.id !== wheel.id) || NEW_WHEEL);
      showToast('deleted');
    } catch (error) {
      console.error('Error deleting wheel:', error);
      showToast('delete_failed');
    } finally {
      setPendingAction(null);
    }
  };

  const getConfirmText = () => {
    if (confirming === 'delete') {
      return 'Delete this wheel? Your movies stay in your lists.';
    }
    return hasChanges
      ? 'This wheel has changes you haven’t saved.'
      : 'The movies you typed in aren’t saved, so they’ll be gone.';
  };

  const getStatus = () => {
    if (winner) return winner.title;
    if (spinning) return 'Spinning...';
    if (wheel.movies.length < 2) return 'Pick at least 2 movies to spin';
    return `${wheel.movies.length} movies, one winner`;
  };

  return (
    <div className="wheel-view">
      <ToastMessage action={toastAction} />

      <nav className="wheel-tabs" aria-label="Wheels in this list">
        {savedWheels.map((saved) => (
          <button
            key={saved.id}
            className="wheel-tab"
            aria-pressed={saved.id === wheel.id}
            onClick={() => saved.id !== wheel.id && requestOpen(saved)}
          >
            {saved.name}
          </button>
        ))}
        <button
          className="wheel-tab"
          aria-pressed={!wheel.id}
          onClick={() => wheel.id && requestOpen(NEW_WHEEL)}
        >
          New wheel
        </button>
      </nav>

      {canEdit ? (
        <div className="wheel-heading">
          <input
            type="text"
            className="wheel-name"
            placeholder="Name this wheel"
            aria-label="Wheel name"
            value={wheel.name}
            onChange={(e) =>
              setWheel((prev) => ({ ...prev, name: e.target.value }))
            }
            onKeyDown={(e) => e.key === 'Enter' && canSave && saveWheel()}
          />
          <button
            className="button-primary"
            onClick={saveWheel}
            disabled={!canSave}
          >
            {pendingAction === 'save'
              ? 'Saving...'
              : wheel.id && !hasChanges
                ? 'Saved'
                : 'Save'}
          </button>
          {wheel.id && (
            <button
              className="button-quiet"
              onClick={() => setConfirming('delete')}
              disabled={Boolean(pendingAction)}
            >
              {pendingAction === 'delete' ? 'Deleting...' : 'Delete'}
            </button>
          )}
        </div>
      ) : (
        <p className="wheel-view-only">
          {listId
            ? 'You can spin and try changes here, but only editors can save wheels in this list.'
            : 'Make a list first to save wheels.'}
        </p>
      )}

      {confirming && !pendingAction && (
        <div className="wheel-confirm" role="alert">
          <p>{getConfirmText()}</p>
          <button
            className="button-primary"
            onClick={
              confirming === 'delete'
                ? deleteWheel
                : () => openWheel(confirming)
            }
          >
            {confirming === 'delete' ? 'Delete wheel' : 'Leave wheel'}
          </button>
          <button className="button-quiet" onClick={() => setConfirming(null)}>
            {confirming === 'delete' ? 'Keep it' : 'Keep editing'}
          </button>
        </div>
      )}

      <section className="wheel-main" aria-label="Wheel">
        <Wheel
          movies={wheel.movies}
          rotation={rotation}
          spinning={spinning}
          winner={winner}
        />

        <p
          className={`wheel-status ${winner ? 'winner' : ''}`}
          aria-live="polite"
        >
          {winner && <Confetti />}
          <span>{getStatus()}</span>
        </p>

        <div className="wheel-actions">
          <button
            className="button-primary wheel-spin"
            onClick={spin}
            disabled={spinning || wheel.movies.length < 2}
          >
            {winner ? 'Spin again' : 'Spin'}
          </button>
          <button
            className="button-quiet wheel-choose"
            onClick={() => setPickerOpen(true)}
          >
            Edit movies
          </button>
          {winner && (
            <button
              className="button-quiet"
              onClick={() => removeMovie(winner)}
            >
              Take it off
            </button>
          )}
          {removed.length > 0 && (
            <button className="button-quiet" onClick={putBackRemoved}>
              Reset
            </button>
          )}
        </div>
      </section>

      <WheelPicker
        key={openCount}
        listMovies={allMovies}
        wheelMovies={wheel.movies}
        onAdd={addMovies}
        onRemove={removeMovie}
        onClear={clearMovies}
        canAddToList={canEdit}
        onAddToList={({ movieId, title }) =>
          onAddToList(title, (added) => replaceTyped(movieId, added))
        }
        isOpen={pickerOpen}
        onClose={() => setPickerOpen(false)}
      />
    </div>
  );
};

export default WheelDisplay;
