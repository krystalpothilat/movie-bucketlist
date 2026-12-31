import { useEffect, useState } from 'react';

const matches = (query) => Boolean(window.matchMedia?.(query)?.matches);

const useMediaQuery = (query) => {
  const [isMatch, setIsMatch] = useState(() => matches(query));

  useEffect(() => {
    const list = window.matchMedia?.(query);
    const update = () => setIsMatch(matches(query));
    list?.addEventListener('change', update);
    return () => list?.removeEventListener('change', update);
  }, [query]);

  return isMatch;
};

export default useMediaQuery;
