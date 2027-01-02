import React, { useState, useEffect } from 'react';
import '../styles/ListPanel.css';
import { ApiFetch } from '../app/utils/ApiFetch';
import { getErrorMessage } from '../app/utils/getErrorMessage';
import ShareDialog from './ShareDialog';
import PeopleDialog from './PeopleDialog';

const PersonIcon = () => (
  <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true">
    <circle cx="8" cy="4.75" r="3" />
    <path d="M2 14.5c0-3.2 2.6-5 6-5s6 1.8 6 5" />
  </svg>
);

export default function ListPanel({
  isOpen,
  lists,
  selectedListId,
  onSelectList,
  onCreateList,
  refreshLists,
  onListDeleted,
}) {
  const [creating, setCreating] = useState(false);
  const [newListName, setNewListName] = useState('');
  const [editingId, setEditingId] = useState(null);
  const [editingName, setEditingName] = useState('');
  const [deleteConfirmId, setDeleteConfirmId] = useState(null);
  const [shareListId, setShareListId] = useState(null);
  const [peopleListId, setPeopleListId] = useState(null);
  const [joinCode, setJoinCode] = useState('');
  const [joiningList, setJoiningList] = useState(false);
  const [error, setError] = useState(null); // { place, text }

  const shareList = lists.find((list) => list.id === shareListId);
  const peopleList = lists.find((list) => list.id === peopleListId);
  const listToDelete = lists.find((list) => list.id === deleteConfirmId);
  const isLeaving = listToDelete?.role !== 'admin';

  const showError = (place, text) => setError({ place, text });
  const errorFor = (place) =>
    error?.place === place && (
      <p className="list-panel-error" role="alert">
        {error.text}
      </p>
    );

  // Panel is opened -> make sure the sidebar list is fresh
  useEffect(() => {
    if (isOpen) refreshLists?.();
  }, [isOpen, refreshLists]);

  const stopCreating = () => {
    setCreating(false);
    setNewListName('');
    setError(null);
  };

  const createList = async (event) => {
    event.preventDefault();
    if (!newListName.trim()) return;
    if (await onCreateList(newListName)) stopCreating();
    else showError('create', 'Could not create the list. Try again.');
  };

  const startEdit = (list) => {
    setEditingId(list.id);
    setEditingName(list.name);
    setError(null);
  };

  const stopEditing = () => {
    setEditingId(null);
    setEditingName('');
    setError(null);
  };

  const finishEdit = async (event) => {
    event.preventDefault();
    if (!editingName.trim()) return;
    try {
      const res = await ApiFetch(`/api/lists/${editingId}`, {
        method: 'PATCH',
        body: JSON.stringify({ name: editingName.trim() }),
      });
      if (!res.ok) {
        showError('edit', await getErrorMessage(res, 'Could not rename it.'));
        return;
      }
      stopEditing();
      refreshLists?.();
    } catch (err) {
      console.error('Error updating list:', err);
      showError('edit', 'Could not rename it. Try again.');
    }
  };

  // Someone may have been kicked out, so the number of people is loaded again
  const closePeople = () => {
    setPeopleListId(null);
    refreshLists?.();
  };

  const openDelete = (listId) => {
    setDeleteConfirmId(listId);
    setError(null);
  };

  const confirmDelete = async () => {
    try {
      const res = await ApiFetch(`/api/lists/${deleteConfirmId}`, {
        method: 'DELETE',
      });
      if (!res.ok) {
        showError('delete', await getErrorMessage(res, 'That did not work.'));
        return;
      }

      stopEditing();
      setDeleteConfirmId(null);
      onListDeleted?.(deleteConfirmId);
    } catch (err) {
      console.error('Error deleting list:', err);
      showError('delete', 'That did not work. Try again.');
    }
  };

  const joinListByCode = async (event) => {
    event.preventDefault();
    if (!joinCode.trim()) return;
    setJoiningList(true);
    setError(null);
    try {
      const res = await ApiFetch('/api/lists/join-by-code', {
        method: 'POST',
        body: JSON.stringify({ joinCode: joinCode.trim() }),
      });
      if (!res.ok) {
        showError('join', await getErrorMessage(res, 'Could not join.'));
        return;
      }

      const { listId } = await res.json();
      setJoinCode('');
      await refreshLists?.();
      await onSelectList?.(listId, true);
    } catch (err) {
      console.error('Error joining list:', err);
      showError('join', 'Could not join. Try again.');
    } finally {
      setJoiningList(false);
    }
  };

  return (
    <aside
      className={`list-panel ${isOpen ? 'open' : ''}`}
      aria-label="My lists"
    >
      <ul className="list-panel-lists">
        {lists.map((list) => (
          <li
            key={list.id}
            className={`list-panel-item ${selectedListId === list.id ? 'active' : ''}`}
          >
            {editingId === list.id ? (
              <form className="list-panel-edit" onSubmit={finishEdit}>
                <input
                  type="text"
                  aria-label="List name"
                  value={editingName}
                  onChange={(e) => setEditingName(e.target.value)}
                  autoFocus
                />
                <div className="list-panel-actions">
                  <button className="button-primary">Save</button>
                  <button
                    type="button"
                    className="button-quiet"
                    onClick={stopEditing}
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    className="button-quiet list-panel-delete"
                    onClick={() => openDelete(list.id)}
                  >
                    Delete
                  </button>
                </div>
                {errorFor('edit')}
              </form>
            ) : (
              <>
                <button
                  className="list-panel-open"
                  aria-current={selectedListId === list.id}
                  onClick={() => onSelectList(list.id)}
                >
                  <span className="list-panel-item-name">{list.name}</span>
                  <span className="list-panel-item-count">
                    {list._count?.movies ?? 0} movies
                  </span>
                </button>
                {list.role === 'admin' && list.members?.length > 1 && (
                  <button
                    className="button-quiet list-panel-people"
                    aria-label={`People in ${list.name}`}
                    title="People in this list"
                    onClick={() => setPeopleListId(list.id)}
                  >
                    <PersonIcon />
                  </button>
                )}
                {list.role !== 'viewer' && (
                  <button
                    className="button-quiet"
                    aria-label={`Share ${list.name}`}
                    onClick={() => setShareListId(list.id)}
                  >
                    Share
                  </button>
                )}
                {list.role === 'admin' ? (
                  <button
                    className="button-quiet"
                    aria-label={`Edit ${list.name}`}
                    onClick={() => startEdit(list)}
                  >
                    Edit
                  </button>
                ) : (
                  <button
                    className="button-quiet"
                    aria-label={`Leave ${list.name}`}
                    onClick={() => openDelete(list.id)}
                  >
                    Leave
                  </button>
                )}
              </>
            )}
          </li>
        ))}
      </ul>

      {creating ? (
        <form className="list-panel-edit" onSubmit={createList}>
          <input
            type="text"
            placeholder="List name"
            aria-label="New list name"
            value={newListName}
            onChange={(e) => setNewListName(e.target.value)}
            autoFocus
          />
          <div className="list-panel-actions">
            <button className="button-primary">Create</button>
            <button
              type="button"
              className="button-quiet"
              onClick={stopCreating}
            >
              Cancel
            </button>
          </div>
          {errorFor('create')}
        </form>
      ) : (
        <button
          className="button-quiet list-panel-new"
          onClick={() => setCreating(true)}
        >
          New list
        </button>
      )}

      <form className="list-panel-join" onSubmit={joinListByCode}>
        <label htmlFor="join-code">Have an invite code?</label>
        <div className="list-panel-actions">
          <input
            id="join-code"
            type="text"
            autoComplete="off"
            value={joinCode}
            onChange={(e) => setJoinCode(e.target.value.toUpperCase())}
          />
          <button
            className="button-primary"
            disabled={joiningList || !joinCode.trim()}
          >
            {joiningList ? 'Joining...' : 'Join'}
          </button>
        </div>
        {errorFor('join')}
      </form>

      {listToDelete && (
        <div className="list-dialog-backdrop">
          <div
            className="list-dialog"
            role="dialog"
            aria-modal="true"
            aria-label={isLeaving ? 'Leave list' : 'Delete list'}
          >
            <h2>
              {isLeaving ? 'Leave' : 'Delete'} {listToDelete.name}?
            </h2>
            <p>
              {isLeaving
                ? 'You’ll need the invite code to come back.'
                : 'It’s deleted for everyone in it, along with its wheels. You can’t undo this.'}
            </p>
            {errorFor('delete')}
            <div className="list-panel-actions">
              <button className="button-primary" onClick={confirmDelete}>
                {isLeaving ? 'Leave list' : 'Delete list'}
              </button>
              <button
                className="button-quiet"
                onClick={() => setDeleteConfirmId(null)}
              >
                {isLeaving ? 'Stay' : 'Keep it'}
              </button>
            </div>
          </div>
        </div>
      )}

      {shareList && (
        <ShareDialog list={shareList} onClose={() => setShareListId(null)} />
      )}

      {peopleList && <PeopleDialog list={peopleList} onClose={closePeople} />}
    </aside>
  );
}
