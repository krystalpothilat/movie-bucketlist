import '../../styles/MovieCard.css';
import { imgs } from '../../assets/imgs';

const MAX_RATING = 5;

const CardRating = ({ rating }) => {
  if (rating == null) {
    return <p className="card-rating card-rating--unrated">Not rated</p>;
  }

  const stars = '★'.repeat(MAX_RATING);

  return (
    <div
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
    </div>
  );
};

const MovieCard = ({ title, image, seen, rating, showRating, onClick }) => {
  return (
    <div
      className={`movie-card ${seen === true ? 'seen' : ''}`}
      onClick={onClick}
    >
      <div className="image-wrapper">
        <img
          src={image && image.trim() !== '' ? image : imgs.gray_temp_img}
          alt={title}
          className="card-img-top"
          onError={(e) => {
            e.target.onerror = null;
            e.target.src = imgs.gray_temp_img;
          }}
        />
      </div>
      <div className="card-body">
        <p className="movie-title">{title}</p>
      </div>
      {showRating && <CardRating rating={rating} />}
    </div>
  );
};

export default MovieCard;
