import React, { useState, useEffect, useRef, useCallback } from 'react';
import MovieDisplay from '../features/movies/MovieDisplay';
import MoviePopUp from '../features/movies/MoviePopUp';
import WheelDisplay from '../features/wheels/WheelDisplay';
import ListPanel from '../features/ListPanel';
import '../styles/HomePage.css';
import Header from '../app/components/Header';
import FiltersBar from '../features/movies/FiltersBar';
import ListSearch from '../features/movies/ListSearch';
import FirstList from '../features/FirstList';
import useMediaQuery from '../app/hooks/useMediaQuery';
import { useAuth } from '../app/AuthContext';
import { ApiFetch } from '../app/utils/ApiFetch';

const genres = [
  { value: 'Action', label: 'Action' },
  { value: 'Adventure', label: 'Adventure' },
  { value: 'Animation', label: 'Animation' },
  { value: 'Biography', label: 'Biography' },
  { value: 'Comedy', label: 'Comedy' },
  { value: 'Crime', label: 'Crime' },
  { value: 'Documentary', label: 'Documentary' },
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

// Can change a list's movies and wheels. Viewers can only look and spin.
const EDITOR_ROLES = ['admin', 'editor'];

const HomePage = () => {
  const [viewType, setViewType] = useState('grid');
  const [sortBy, setSortType] = useState('alphabetical');
  const [genreTypes, setGenreTypes] = useState([]);
  const [genreDropdownOpen, setGenreDropdownOpen] = useState(false);
  const [listPanelOpen, setListPanelOpen] = useState(false);
  const genreDropdownRef = useRef(null);
  const popupRef = useRef(null);
  const [addMovieToggle, setAddMovieToggle] = useState(false);
  const [addRequest, setAddRequest] = useState({}); // from the wheel: { initialQuery, onAdded }
  const [searchTitle, setSearchTitle] = useState('');
  const [seenToggle, setSeenToggle] = useState(null);
  const [allWheels, setAllWheels] = useState([]);
  const [wheelListIds, setWheelListIds] = useState([]); // lists whose wheels were opened
  const [lists, setLists] = useState([]);
  const [listsLoaded, setListsLoaded] = useState(false);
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
        setListsLoaded(true);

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

  const fetchWheels = async () => {
    try {
      const res = await ApiFetch('/api/wheels/get-saved-wheels');
      if (res.ok) setAllWheels(await res.json());
    } catch (err) {
      console.error('Error fetching wheels:', err);
    }
  };

  // After adding/deleting a movie: reload the list and the sidebar counts
  const refreshMovies = (listId) =>
    Promise.all([handleSelectList(listId, true), fetchLists()]);

  // Opens the new list if it's the only one. Returns whether it worked.
  const createList = async (name) => {
    try {
      const res = await ApiFetch('/api/lists/create', {
        method: 'POST',
        body: JSON.stringify({ name: name.trim() }),
      });
      if (!res.ok) return false;

      const list = await res.json();
      await fetchLists();
      if (!selectedListId) openList(list.id);
      return true;
    } catch (err) {
      console.error('Error creating list:', err);
      return false;
    }
  };

  const handleListDeleted = (deletedId) => {
    const remaining = lists.filter((list) => list.id !== deletedId);
    setLists(remaining);
    setMoviesByList(({ [deletedId]: removed, ...rest }) => rest);

    setAllWheels((prev) => prev.filter((wheel) => wheel.listId !== deletedId));
    setWheelListIds((prev) => prev.filter((id) => id !== deletedId));

    if (selectedListId !== deletedId) return;
    if (remaining.length > 0) handleSelectList(remaining[0].id);
    else setSelectedListId(null);
  };

  // Picking a list closes the panel, so the movies are in view
  const openList = async (listId, forceRefresh) => {
    setListPanelOpen(false);
    // A list that was just joined brings its wheels along
    if (forceRefresh) await fetchWheels();
    return handleSelectList(listId, forceRefresh);
  };

  const selectedList = lists.find((list) => list.id === selectedListId);
  const canEdit = (listId) =>
    EDITOR_ROLES.includes(lists.find((list) => list.id === listId)?.role);
  const isWheelDisplayView = viewType === 'wheel';

  useEffect(() => {
    if (!isWheelDisplayView || !listsLoaded) return;
    setWheelListIds((prev) =>
      prev.includes(selectedListId) ? prev : [...prev, selectedListId]
    );
  }, [isWheelDisplayView, listsLoaded, selectedListId]);

  const isPhone = useMediaQuery('(max-width: 700px)');

  // In the header on wide screens. On phones it goes below the view buttons,
  // so they stay in the same place when the wheel opens without it.
  const listSearch = !isWheelDisplayView && (
    <ListSearch value={searchTitle} onChange={setSearchTitle} />
  );

  const handleGenreTypeChange = (e) => {
    const genre = e.target.value;
    setGenreTypes((prev) =>
      prev.includes(genre) ? prev.filter((g) => g !== genre) : [...prev, genre]
    );
  };

  const addMovieButtonClicked = () => {
    setAddRequest({});
    setAddMovieToggle((prev) => !prev);
  };
  const addFromWheel = (initialQuery, onAdded) => {
    setAddRequest({ initialQuery, onAdded });
    setAddMovieToggle(true);
  };
  const handleClosePopUp = () => {
    setAddMovieToggle(false);
  };

  const toggleGenreDropdown = () => setGenreDropdownOpen((prev) => !prev);
  const genreReset = () => setGenreTypes([]);

  useEffect(() => {
    function handleClickOutside(event) {
      if (
        genreDropdownRef.current &&
        !genreDropdownRef.current.contains(event.target)
      ) {
        setGenreDropdownOpen(false);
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
    <div className={`main-content ${isWheelDisplayView ? 'wheel-open' : ''}`}>
      <Header
        canAddMovie={!selectedList || canEdit(selectedListId)}
        onAddMovie={addMovieButtonClicked}
        onLogOut={handleLogOut}
      >
        {!isPhone && listSearch}
      </Header>

      <FiltersBar
        listName={selectedList?.name}
        movies={moviesByList[selectedListId]}
        listPanelOpen={listPanelOpen}
        toggleListPanel={() => setListPanelOpen((p) => !p)}
        viewType={viewType}
        setViewType={setViewType}
        sortBy={sortBy}
        setSortBy={setSortType}
        genres={genres}
        genreTypes={genreTypes}
        handleGenreTypeChange={handleGenreTypeChange}
        genreDropdownOpen={genreDropdownOpen}
        toggleGenreDropdown={toggleGenreDropdown}
        genreReset={genreReset}
        genreDropdownRef={genreDropdownRef}
        seenToggle={seenToggle}
        setSeenToggle={setSeenToggle}
      >
        {isPhone && listSearch}
      </FiltersBar>

      <div ref={popupRef}>
        {addMovieToggle && (
          <MoviePopUp
            onClose={handleClosePopUp}
            addMovieBool={true}
            initialQuery={addRequest.initialQuery}
            onAdded={addRequest.onAdded}
            listMovies={moviesByList[selectedListId]}
            listId={selectedListId}
            refreshMovies={refreshMovies}
          />
        )}
      </div>

      <div className="main-area">
        <ListPanel
          isOpen={listPanelOpen}
          lists={lists}
          selectedListId={selectedListId}
          onSelectList={openList}
          onCreateList={createList}
          refreshLists={fetchLists}
          onListDeleted={handleListDeleted}
        />

        <div className="page-content">
          {/* Each list's wheels stay in place once opened, so an unsaved wheel
              isn't lost when switching lists or going back to the movies */}
          {wheelListIds.map((listId) => (
            <div
              key={listId}
              className="wheel-page"
              hidden={!isWheelDisplayView || listId !== selectedListId}
            >
              <WheelDisplay
                listId={listId}
                canEdit={canEdit(listId)}
                allMovies={moviesByList[listId]}
                allWheels={allWheels.filter((wheel) => wheel.listId === listId)}
                setAllWheels={setAllWheels}
                onAddToList={addFromWheel}
              />
            </div>
          ))}
          {!isWheelDisplayView && listsLoaded && lists.length === 0 && (
            <FirstList onCreateList={createList} />
          )}
          {!isWheelDisplayView && (
            <MovieDisplay
              sortBy={sortBy}
              genres={genreTypes}
              searchTitle={searchTitle}
              seenToggle={seenToggle}
              selectedListId={selectedListId}
              canEdit={canEdit(selectedListId)}
              moviesByList={moviesByList}
              setMoviesByList={setMoviesByList}
              refreshMovies={refreshMovies}
            />
          )}
        </div>
      </div>

      <footer className="footer">
        <p>
          This product uses the TMDB API but is not endorsed or certified by
          TMDB.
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
