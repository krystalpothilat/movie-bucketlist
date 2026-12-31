import React from 'react';
import WheelSlice from './WheelSlice';
import Poster from '../movies/Poster';
import { COLORS, getColorIndex } from './wheelColors';

const RADIUS = 200;
const PADDING = 20;
const SIZE = (RADIUS + PADDING) * 2;
const CENTER = SIZE / 2;

const LABEL_WIDTH = 170;
const MAX_FONT_SIZE = 20;
const MIN_FONT_SIZE = 11;

// Shrinks to fit a long title, then the width of a slice at the rim
const getFontSize = (title, total) => {
  const fitsTitle = Math.max(
    LABEL_WIDTH / (title.length * 0.52),
    MIN_FONT_SIZE
  );
  const fitsSlice = ((2 * Math.PI * RADIUS) / total) * 0.7;
  return Math.min(MAX_FONT_SIZE, fitsTitle, fitsSlice);
};

const Wheel = ({ movies, rotation, spinning, winner }) => (
  <div className="wheel-space">
    <div className="wheel-stage">
      <svg viewBox={`0 0 ${SIZE} ${SIZE}`} className="wheel-svg">
        <g
          className={`wheel ${spinning ? 'spinning' : ''}`}
          transform={`translate(${CENTER}, ${CENTER}) rotate(${rotation})`}
        >
          {movies.length === 0 ? (
            <circle className="wheel-empty" r={RADIUS} />
          ) : (
            movies.map((movie, i) => (
              <WheelSlice
                key={movie.movieId}
                index={i}
                total={movies.length}
                radius={RADIUS}
                movie={movie}
                fontSize={getFontSize(movie.title, movies.length)}
                color={COLORS[getColorIndex(i, movies.length)].slice}
              />
            ))
          )}
        </g>
        <polygon
          className="wheel-pointer"
          points={`${CENTER},${PADDING + 20} ${CENTER - 15},${PADDING - 10} ${CENTER + 15},${PADDING - 10}`}
        />
      </svg>

      {movies.length === 0 && (
        <p className="wheel-empty-text">Pick some movies to fill the wheel</p>
      )}

      {winner && (
        <div className="wheel-winner-poster">
          <Poster title={winner.title} image={winner.image} />
        </div>
      )}
    </div>
  </div>
);

export default Wheel;
