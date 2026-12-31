// Confetti is a brighter version of each slice, so it shows on the dark page
export const COLORS = [
  { slice: '#36546f', confetti: '#7fb0dc' },
  { slice: '#7d5f2a', confetti: '#e3b653' },
  { slice: '#3d5f4c', confetti: '#80c39c' },
  { slice: '#6d4559', confetti: '#d993b2' },
  { slice: '#2c6466', confetti: '#63c2c4' },
  { slice: '#85503a', confetti: '#e59a78' },
  { slice: '#544c78', confetti: '#aba0e0' },
  { slice: '#59623a', confetti: '#b9c878' },
];

export const getColorIndex = (index, total) => {
  const color = index % COLORS.length;
  // The last slice touches the first, so they can't share a color
  return index === total - 1 && index > 0 && color === 0 ? 4 : color;
};
