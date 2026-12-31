import React, { useEffect, useState } from 'react';
import '../../styles/Poster.css';

// Shows the title in place of a missing or broken poster
const Poster = ({ title, image }) => {
  const [failed, setFailed] = useState(false);

  useEffect(() => setFailed(false), [image]);

  const hasImage = image && image.trim() !== '' && image !== 'N/A';

  if (!hasImage || failed) {
    return (
      <span className="poster poster--missing" role="img" aria-label={title}>
        {title}
      </span>
    );
  }

  return (
    <img
      className="poster"
      src={image}
      alt={title}
      loading="lazy"
      onError={() => setFailed(true)}
    />
  );
};

export default Poster;
