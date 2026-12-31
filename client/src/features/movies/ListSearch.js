import React from 'react';
import '../../styles/ListSearch.css';

const ListSearch = ({ value, onChange }) => (
  <div className="search">
    <input
      type="text"
      className="search-input"
      placeholder="Find a movie in this list"
      aria-label="Find a movie in this list"
      value={value}
      onChange={(e) => onChange(e.target.value)}
    />
    {value && (
      <button
        className="search-clear"
        onClick={() => onChange('')}
        aria-label="Clear search"
      >
        ×
      </button>
    )}
  </div>
);

export default ListSearch;
