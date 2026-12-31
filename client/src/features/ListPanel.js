import React, { useState, useEffect } from 'react';
import '../styles/ListPanel.css';
import { ApiFetch } from '../app/utils/ApiFetch';

// 4xx responses carry a message meant for the user; 5xx ones do not
const getErrorMessage = async (response, fallback) =>
  response.status < 500 ? (await response.text()) || fallback : fallback;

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
  const [shareCode, setShareCode] = useState('');
  const [codeCopied, setCodeCopied] = useState(false);
  const [listMembers, setListMembers] = useState([]);
  const [joinCode, setJoinCode] = useState('');
  const [joiningList, setJoiningList] = useState(false);
  const [error, setError] = useState(null); // { place, text }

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

  const confirmDelete = async () => {
    try {
      const res = await ApiFetch(`/api/lists/${deleteConfirmId}`, {
        method: 'DELETE',
      });
      if (!res.ok) {
        showError('delete', await getErrorMessage(res, 'Could not delete it.'));
        return;
      }

      stopEditing();
      setDeleteConfirmId(null);
      onListDeleted?.(deleteConfirmId);
    } catch (err) {
      console.error('Error deleting list:', err);
      showError('delete', 'Could not delete it. Try again.');
    }
  };

  const openShare = async (list) => {
    setShareListId(list.id);
    setShareCode('');
    setCodeCopied(false);
    setListMembers([]);
    setError(null);

    // joinCode is stored hashed, so we can't redisplay an old one —
    // always generate a fresh code when Share is opened
    try {
      const res = await ApiFetch(`/api/lists/${list.id}/generate-code`, {
        method: 'POST',
      });
      if (res.ok) {
        const data = await res.json();
        setShareCode(data.joinCode);
      } else {
        showError(
          'share',
          await getErrorMessage(res, 'Could not make a code. Try again.')
        );
      }
    } catch (err) {
      console.error('Error generating code:', err);
      showError('share', 'Could not make a code. Try again.');
    }

    await fetchMembers(list.id);
  };

  const closeShare = () => {
    setShareListId(null);
    setError(null);
  };

  const fetchMembers = async (listId) => {
    try {
      const res = await ApiFetch(`/api/lists/${listId}/members`);
      if (res.ok) {
        const data = await res.json();
        setListMembers(data);
      }
    } catch (err) {
      console.error('Error fetching members:', err);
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
                    onClick={() => setDeleteConfirmId(list.id)}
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
                <button
                  className="button-quiet"
                  aria-label={`Share ${list.name}`}
                  onClick={() => openShare(list)}
                >
                  Share
                </button>
                <button
                  className="button-quiet"
                  aria-label={`Edit ${list.name}`}
                  onClick={() => startEdit(list)}
                >
                  Edit
                </button>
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

      {deleteConfirmId && (
        <div className="list-dialog-backdrop">
          <div
            className="list-dialog"
            role="dialog"
            aria-modal="true"
            aria-label="Delete list"
          >
            <h2>Delete this list?</h2>
            <p>
              If you made this list, it’s deleted for everyone in it, along with
              its wheels. If someone shared it with you, you just leave it. You
              can’t undo this.
            </p>
            {errorFor('delete')}
            <div className="list-panel-actions">
              <button className="button-primary" onClick={confirmDelete}>
                Delete list
              </button>
              <button
                className="button-quiet"
                onClick={() => setDeleteConfirmId(null)}
              >
                Keep it
              </button>
            </div>
          </div>
        </div>
      )}

      {shareListId && (
        <div className="list-dialog-backdrop">
          <div
            className="list-dialog"
            role="dialog"
            aria-modal="true"
            aria-label="Share list"
          >
            <h2>Share this list</h2>
            {errorFor('share') || (
              <>
                <p>
                  Send this code to a friend. They enter it under My lists. It
                  replaces any code you made before.
                </p>
                <div className="list-panel-actions">
                  <span className="list-share-code">{shareCode}</span>
                  <button
                    className="button-primary"
                    disabled={!shareCode}
                    onClick={() => {
                      navigator.clipboard.writeText(shareCode);
                      setCodeCopied(true);
                    }}
                  >
                    {codeCopied ? 'Copied' : 'Copy'}
                  </button>
                </div>
              </>
            )}

            {listMembers.length > 0 && (
              <>
                <h3>In this list</h3>
                <ul className="list-members">
                  {listMembers.map((member) => (
                    <li key={member.id}>
                      <span>
                        {member.user.name || member.user.email || 'No name'}
                      </span>
                      <span className="list-member-role">{member.role}</span>
                    </li>
                  ))}
                </ul>
              </>
            )}
            <button className="button-quiet" onClick={closeShare}>
              Close
            </button>
          </div>
        </div>
      )}
    </aside>
  );
}
