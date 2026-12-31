import React, { useState } from 'react';
import '../../styles/Confetti.css';
import { COLORS } from './wheelColors';

const PIECE_COUNT = 44;

const randomBetween = (min, max) => min + Math.random() * (max - min);

// x runs from -1 (far left) to 1 (far right); the CSS turns it into a distance
const createPieces = () =>
  Array.from({ length: PIECE_COUNT }, (_, i) => ({
    '--x': randomBetween(-1, 1).toFixed(2),
    '--rise': `${randomBetween(-90, -25).toFixed(0)}px`,
    '--fall': `${randomBetween(15, 60).toFixed(0)}px`,
    '--turn': `${randomBetween(-540, 540).toFixed(0)}deg`,
    '--delay': `${randomBetween(0, 0.15).toFixed(2)}s`,
    '--color': COLORS[i % COLORS.length].confetti,
  }));

const Confetti = () => {
  const [pieces] = useState(createPieces);

  return (
    <span className="confetti" aria-hidden="true">
      {pieces.map((style, i) => (
        <span key={i} className="confetti-piece" style={style} />
      ))}
    </span>
  );
};

export default Confetti;
