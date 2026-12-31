import React, { useState, useEffect } from 'react';
import { ApiFetch } from '../app/utils/ApiFetch';
import { getErrorMessage } from '../app/utils/getErrorMessage';

const ROLES = [
  { value: 'viewer', label: 'Viewer' },
  { value: 'editor', label: 'Editor' },
  { value: 'admin', label: 'Admin' },
];

const getName = ({ user }) => user.name || user.email || 'No name';

// The owner manages the invite code and the people here. Everyone else only
// sees who is in the list.
export default function ShareDialog({ list, onClose }) {
  const isOwner = list.role === 'owner';
  const [joinCode, setJoinCode] = useState('');
  const [codeCopied, setCodeCopied] = useState(false);
  const [members, setMembers] = useState(null);
  const [confirming, setConfirming] = useState(null); // 'code' or a member's id
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  // Returns the reply, or null after showing what went wrong
  const send = async (path, options, fallback) => {
    try {
      const res = await ApiFetch(`/api/lists/${list.id}/${path}`, options);
      if (res.ok) return await res.json();
      setError(await getErrorMessage(res, fallback));
    } catch (err) {
      console.error('Error in the share dialog:', err);
      setError(fallback);
    }
    return null;
  };

  useEffect(() => {
    let closed = false;
    const load = async () => {
      const [code, people] = await Promise.all([
        isOwner &&
          send(
            'join-code',
            { method: 'POST' },
            'Could not get the code. Try again.'
          ),
        send('members', {}, 'Could not load the people in this list.'),
      ]);
      if (closed) return;
      if (code) setJoinCode(code.joinCode);
      if (people) setMembers(people);
    };
    load();
    return () => {
      closed = true;
    };
    // Only when the dialog opens
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const change = async (path, options, fallback) => {
    setBusy(true);
    setError('');
    const data = await send(path, options, fallback);
    setBusy(false);
    return data;
  };

  const showNewCode = (code) => {
    setJoinCode(code);
    setCodeCopied(false);
    setConfirming(null);
  };

  const copyCode = async () => {
    try {
      await navigator.clipboard.writeText(joinCode);
      setCodeCopied(true);
    } catch (err) {
      setError('Could not copy it. Select the code and copy it yourself.');
    }
  };

  const makeNewCode = async () => {
    const data = await change(
      'generate-code',
      { method: 'POST' },
      'Could not make a new code. Try again.'
    );
    if (data) showNewCode(data.joinCode);
  };

  const changeRole = async (memberId, role) => {
    const updated = await change(
      `members/${memberId}/role`,
      { method: 'PATCH', body: JSON.stringify({ role }) },
      'Could not change that. Try again.'
    );
    if (!updated) return;
    setMembers((prev) =>
      prev.map((member) =>
        member.id === memberId ? { ...member, role: updated.role } : member
      )
    );
  };

  const removeMember = async (memberId) => {
    const data = await change(
      `members/${memberId}`,
      { method: 'DELETE' },
      'Could not remove them. Try again.'
    );
    if (!data) return;
    setMembers((prev) => prev.filter((member) => member.id !== memberId));
    showNewCode(data.joinCode);
  };

  const renderConfirm = (question, action, onConfirm) => (
    <div className="list-share-confirm">
      <p>{question}</p>
      <div className="list-panel-actions">
        <button className="button-primary" disabled={busy} onClick={onConfirm}>
          {action}
        </button>
        <button
          className="button-quiet"
          disabled={busy}
          onClick={() => setConfirming(null)}
        >
          Cancel
        </button>
      </div>
    </div>
  );

  const renderMember = (member) => {
    const isListOwner = member.userId === list.ownerId;
    const name = getName(member);

    if (!isOwner || isListOwner) {
      return (
        <li key={member.id}>
          <span className="list-member-name">{name}</span>
          <span className="list-member-role">
            {isListOwner
              ? 'Owner'
              : ROLES.find(({ value }) => value === member.role)?.label}
          </span>
        </li>
      );
    }

    return (
      <li key={member.id}>
        <span className="list-member-name">{name}</span>
        <select
          aria-label={`Role for ${name}`}
          value={member.role}
          disabled={busy}
          onChange={(e) => changeRole(member.id, e.target.value)}
        >
          {ROLES.map(({ value, label }) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </select>
        <button
          className="button-quiet"
          aria-label={`Remove ${name}`}
          disabled={busy}
          onClick={() => setConfirming(member.id)}
        >
          Remove
        </button>
        {confirming === member.id &&
          renderConfirm(
            `${name} will lose this list and its wheels. The invite code changes too, so they can’t use it to come back.`,
            'Remove them',
            () => removeMember(member.id)
          )}
      </li>
    );
  };

  return (
    <div className="list-dialog-backdrop">
      <div
        className="list-dialog"
        role="dialog"
        aria-modal="true"
        aria-label={`${isOwner ? 'Share' : 'People in'} ${list.name}`}
      >
        <h2>{isOwner ? `Share ${list.name}` : `People in ${list.name}`}</h2>

        {isOwner && (
          <>
            <p>Send this code to a friend. They enter it under My lists.</p>
            <div className="list-panel-actions">
              <span className="list-share-code">{joinCode}</span>
              <button
                className="button-primary"
                disabled={!joinCode}
                onClick={copyCode}
              >
                {codeCopied ? 'Copied' : 'Copy'}
              </button>
            </div>
            {confirming === 'code' ? (
              renderConfirm(
                'The code above will stop working. People already in the list stay in it.',
                'Make a new code',
                makeNewCode
              )
            ) : (
              <button
                className="button-quiet list-share-new-code"
                disabled={!joinCode || busy}
                onClick={() => setConfirming('code')}
              >
                New code
              </button>
            )}
          </>
        )}

        {error && (
          <p className="list-panel-error" role="alert">
            {error}
          </p>
        )}

        {members && (
          <>
            {isOwner && <h3>In this list</h3>}
            <ul className="list-members">{members.map(renderMember)}</ul>
            {isOwner && members.length > 1 && (
              <p className="list-share-roles">
                Viewers can look around and spin the wheels. Editors can also
                save wheels. Admins can also add and delete movies.
              </p>
            )}
          </>
        )}

        <button className="button-quiet" onClick={onClose}>
          Close
        </button>
      </div>
    </div>
  );
}
