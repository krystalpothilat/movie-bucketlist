import React, { useState } from 'react';
import '../styles/FirstList.css';

// Shown to people who don't have a list yet
const FirstList = ({ onCreateList }) => {
  const [name, setName] = useState('');
  const [isCreating, setIsCreating] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (event) => {
    event.preventDefault();
    setIsCreating(true);
    setError('');
    // Once it works, the new list takes this screen's place
    if (!(await onCreateList(name))) {
      setError('Could not create the list. Try again.');
      setIsCreating(false);
    }
  };

  return (
    <form className="first-list" onSubmit={handleSubmit}>
      <h2>Make your first list</h2>
      <p>
        Lists hold the movies you want to watch. Make one for horror, one for
        date night, or just one for everything.
      </p>
      <div className="first-list-row">
        <input
          type="text"
          placeholder="Watch next"
          aria-label="List name"
          value={name}
          onChange={(e) => setName(e.target.value)}
        />
        <button
          className="button-primary"
          disabled={!name.trim() || isCreating}
        >
          {isCreating ? 'Creating...' : 'Create list'}
        </button>
      </div>
      {error && <p role="alert">{error}</p>}
      <p className="first-list-hint">
        Have an invite code? Open My lists and enter it there.
      </p>
    </form>
  );
};

export default FirstList;
