import React, { useState, useEffect, useRef, useCallback } from 'react';
import MovieDisplay from '../features/movies/MovieDisplay';
import MoviePopUp from '../features/movies/MoviePopUp';
import WheelDisplay from '../features/wheels/WheelDisplay';
import ListPanel from '../features/ListPanel';
import 'bootstrap/dist/css/bootstrap.min.css';
import '../styles/HomePage.css';
import Header from '../app/components/Header';
import FiltersBar from '../features/movies/FiltersBar';
import { useAuth } from '../app/AuthContext';
import { ApiFetch } from '../app/utils/ApiFetch';

const genres = [
  { value: 'Action', label: 'Action' },
  { value: 'Adventure', label: 'Adventure' },
  { value: 'Animation', label: 'Animation' },
  { value: 'Biography', label: 'Biography' },
  { value: 'Comedy', label: 'Comedy' },
  { value: 'Crime', label: 'Crime' },
  { value: 'Drama', label: 'Drama' },
  { value: 'Family', label: 'Family' },
  { value: 'Fantasy', label: 'Fantasy' },
  { value: 'Film-Noir', label: 'Film-Noir' },
  { value: 'History', label: 'History' },
  { value: 'Horror', label: 'Horror' },
  { value: 'Musical', label: 'Musical' },
  { value: 'Mystery', label: 'Mystery' },
  { value: 'Romance', label: 'Romance' },
  { value: 'Sci-Fi', label: 'Sci-Fi' },
  { value: 'Thriller', label: 'Thriller' },
  { value: 'War', label: 'War' },
  { value: 'Western', label: 'Western' },
];

const HomePage = () => {
  const [viewType, setViewType] = useState('grid');
  const [sortBy, setSortType] = useState('alphabetical');
  const [genreTypes, setGenreTypes] = useState([]);
  const [genreDropdownOpen, setGenreDropdownOpen] = useState(false);
  const [seenDropdownOpen, setSeenDropdownOpen] = useState(false);
  const [listPanelOpen, setListPanelOpen] = useState(false);
  const genreDropdownRef = useRef(null);
  const seenDropdownRef = useRef(null);
  const popupRef = useRef(null);
  const [addMovieToggle, setAddMovieToggle] = useState(false);
  const [searchTitle, setSearchTitle] = useState('');
  const [seenToggle, setSeenToggle] = useState(null);
  const [allWheels, setAllWheels] = useState([]);
  const [lists, setLists] = useState([]);
  const [selectedListId, setSelectedListId] = useState(null);
  const [moviesByList, setMoviesByList] = useState({});
  useEffect(() => {
    Promise.all([
      ApiFetch('/api/wheels/get-saved-wheels').then((r) => r.json()),

      ApiFetch('/api/lists/get-lists').then((r) => r.json()),
    ])
      .then(([wheels, lists]) => {
        setAllWheels(wheels);
        setLists(lists);

        if (lists.length > 0) {
          const firstListId = lists[0].id;
          setSelectedListId(firstListId);

          ApiFetch(`/api/lists/${firstListId}/movies`)
            .then((res) => res.json())
            .then((movies) => {
              setMoviesByList((prev) => ({
                ...prev,
                [firstListId]: movies,
              }));
            })
            .catch((err) =>
              console.error('Error fetching initial list movies:', err)
            );
        }
      })
      .catch((err) => console.error('Error fetching data:', err));
  }, []);

  const handleSelectList = async (listId, forceRefresh = false) => {
    setSelectedListId(listId);

    if (moviesByList[listId] && !forceRefresh) return;

    try {
      const res = await ApiFetch(`/api/lists/${listId}/movies`);

      if (!res.ok) {
        console.error('Failed fetching movies');
        return;
      }

      const movies = await res.json();

      setMoviesByList((prev) => ({
        ...prev,
        [listId]: movies,
      }));
    } catch (err) {
      console.error(err);
    }
  };

  const fetchLists = useCallback(async () => {
    try {
      const res = await ApiFetch('/api/lists/get-lists');

      if (res.ok) {
        setLists(await res.json());
      }
    } catch (err) {
      console.error('Error fetching lists:', err);
    }
  }, []);

  // After adding/deleting a movie: reload the list and the sidebar counts
  const refreshMovies = (listId) =>
    Promise.all([handleSelectList(listId, true), fetchLists()]);

  const handleListDeleted = (deletedId) => {
    const remaining = lists.filter((list) => list.id !== deletedId);
    setLists(remaining);
    setMoviesByList(({ [deletedId]: removed, ...rest }) => rest);

    if (selectedListId !== deletedId) return;
    if (remaining.length > 0) handleSelectList(remaining[0].id);
    else setSelectedListId(null);
  };

  const isWheelDisplayView = viewType === 'wheel';

  const setGridView = () => setViewType('grid');
  const setWheelDisplayView = () => setViewType('wheel');

  const handleSortTypeChange = (e) => setSortType(e.target.value);

  const handleGenreTypeChange = (e) => {
    const genre = e.target.value;
    setGenreTypes((prev) =>
      prev.includes(genre) ? prev.filter((g) => g !== genre) : [...prev, genre]
    );
  };

  const handleGenreTypeTagChange = (genre) => {
    setGenreTypes((prev) => prev.filter((g) => g !== genre));
  };

  const addMovieButtonClicked = () => {
    setAddMovieToggle((prev) => !prev);
  };
  const handleClosePopUp = () => {
    setAddMovieToggle(false);
  };

  const handleSeenToggleChange = (event) => {
    const { value } = event.target;
    if (value === 'yes') {
      setSeenToggle((prev) => (prev == null || prev === 'no' ? 'yes' : null));
    } else if (value === 'no') {
      setSeenToggle((prev) => (prev == null || prev === 'yes' ? 'no' : null));
    }
  };

  const options = [
    { value: 'yes', label: 'Yes' },
    { value: 'no', label: 'No' },
  ];

  const toggleGenreDropdown = () => setGenreDropdownOpen((prev) => !prev);
  const toggleSeenDropdown = () => setSeenDropdownOpen((prev) => !prev);
  const genreReset = () => setGenreTypes([]);

  useEffect(() => {
    function handleClickOutside(event) {
      if (
        genreDropdownRef.current &&
        !genreDropdownRef.current.contains(event.target)
      ) {
        setGenreDropdownOpen(false);
      }
      if (
        seenDropdownRef.current &&
        !seenDropdownRef.current.contains(event.target)
      ) {
        setSeenDropdownOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  useEffect(() => {
    function handleClickOutside(event) {
      if (popupRef.current && !popupRef.current.contains(event.target)) {
        setAddMovieToggle(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const { logout } = useAuth();
  const handleLogOut = () => logout();

  return (
    <div className="main-content">
      <Header
        searchTitle={searchTitle}
        onSearchChange={setSearchTitle}
        onClearSearch={() => setSearchTitle('')}
      />

      <FiltersBar
        viewType={viewType}
        setViewType={setViewType}
        setGridView={setGridView}
        setWheelDisplayView={setWheelDisplayView}
        sortBy={sortBy}
        setSortBy={setSortType}
        handleSortTypeChange={handleSortTypeChange}
        genres={genres}
        genreTypes={genreTypes}
        handleGenreTypeChange={handleGenreTypeChange}
        handleGenreTypeTagChange={handleGenreTypeTagChange}
        genreDropdownOpen={genreDropdownOpen}
        toggleGenreDropdown={toggleGenreDropdown}
        genreReset={genreReset}
        genreDropdownRef={genreDropdownRef}
        options={options}
        seenToggle={seenToggle}
        handleSeenToggleChange={handleSeenToggleChange}
        seenDropdownOpen={seenDropdownOpen}
        toggleSeenDropdown={toggleSeenDropdown}
        seenDropdownRef={seenDropdownRef}
        isWheelDisplayView={isWheelDisplayView}
        handleLogOut={handleLogOut}
        addMovieButtonClicked={addMovieButtonClicked}
        listPanelOpen={listPanelOpen}
        toggleListPanel={() => setListPanelOpen((p) => !p)}
      />

      <div ref={popupRef}>
        {addMovieToggle && (
          <MoviePopUp
            onClose={handleClosePopUp}
            addMovieBool={true}
            listId={selectedListId}
            refreshMovies={refreshMovies}
          />
        )}
      </div>

      <div style={{ display: 'flex', flex: 1, minHeight: 0 }}>
        <ListPanel
          isOpen={listPanelOpen}
          lists={lists}
          selectedListId={selectedListId}
          onSelectList={handleSelectList}
          refreshLists={fetchLists}
          onListDeleted={handleListDeleted}
        />

        <div className="page-content">
          {isWheelDisplayView ? (
            <WheelDisplay
              allMovies={moviesByList[selectedListId]}
              allWheels={allWheels}
              setAllWheels={setAllWheels}
            />
          ) : (
            <MovieDisplay
              viewType={viewType}
              sortBy={sortBy}
              genres={genreTypes}
              searchTitle={searchTitle}
              seenToggle={seenToggle}
              selectedListId={selectedListId}
              moviesByList={moviesByList}
              setMoviesByList={setMoviesByList}
              refreshMovies={refreshMovies}
            />
          )}
        </div>
      </div>

      <footer className="footer">
        <p>
          &copy; {new Date().getFullYear()} Movie Bucket List. All rights
          reserved.
        </p>
        <p>
          Created by{' '}
          <a
            href="https://www.linkedin.com/in/krystalpothilat"
            target="_blank"
            rel="noopener noreferrer"
            id="linked-in-tag"
          >
            Krystal Pothilat
          </a>
        </p>
      </footer>
    </div>
  );
};

export default HomePage;
