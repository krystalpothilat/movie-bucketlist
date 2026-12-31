import '../../styles/MovieCard.css';
import Poster from './Poster';

const MAX_RATING = 5;

const CardRating = ({ rating }) => {
  const stars = '★'.repeat(MAX_RATING);

  return (
    <span
      className="card-rating"
      role="img"
      aria-label={`Rated ${rating} out of ${MAX_RATING}`}
    >
      <span className="card-rating-stars">
        {stars}
        {/* gold stars, clipped to the rating so halves work */}
        <span
          className="card-rating-fill"
          style={{ width: `${(rating / MAX_RATING) * 100}%` }}
        >
          {stars}
        </span>
      </span>
    </span>
  );
};

const MovieCard = ({ title, image, seen, rating, showRating, onClick }) => {
  return (
    <button className={`movie-card ${seen ? 'seen' : ''}`} onClick={onClick}>
      <span className="poster-frame">
        <Poster title={title} image={image} />
      </span>
      <span className="movie-title">{title}</span>
      {showRating && rating != null && <CardRating rating={rating} />}
    </button>
  );
};

export default MovieCard;
