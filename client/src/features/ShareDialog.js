import React, { useState, useEffect } from 'react';
import { ListDialog, ConfirmBox } from './ListDialog';
import useListRequest from '../app/hooks/useListRequest';

// The invite code of a list, for its admin and editors. Only the admin can
// replace it.
export default function ShareDialog({ list, onClose }) {
  const { busy, error, setError, send } = useListRequest(list.id);
  const [joinCode, setJoinCode] = useState('');
  const [codeCopied, setCodeCopied] = useState(false);
  const [confirming, setConfirming] = useState(false);

  useEffect(() => {
    let closed = false;
    send(
      'join-code',
      { method: 'POST' },
      'Could not get the code. Try again.'
    ).then((data) => {
      if (data && !closed) setJoinCode(data.joinCode);
    });
    return () => {
      closed = true;
    };
    // Only when the dialog opens
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const copyCode = async () => {
    try {
      await navigator.clipboard.writeText(joinCode);
      setCodeCopied(true);
    } catch (err) {
      setError('Could not copy it. Select the code and copy it yourself.');
    }
  };

  const makeNewCode = async () => {
    const data = await send(
      'generate-code',
      { method: 'POST' },
      'Could not make a new code. Try again.'
    );
    if (!data) return;
    setJoinCode(data.joinCode);
    setCodeCopied(false);
    setConfirming(false);
  };

  return (
    <ListDialog title={`Share ${list.name}`} error={error} onClose={onClose}>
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
      {list.role === 'admin' &&
        (confirming ? (
          <ConfirmBox
            question="The code above will stop working. People already in the list stay in it."
            action="Make a new code"
            busy={busy}
            onConfirm={makeNewCode}
            onCancel={() => setConfirming(false)}
          />
        ) : (
          <div className="list-share-new-code">
            <button
              className="button-quiet"
              disabled={!joinCode || busy}
              onClick={() => setConfirming(true)}
            >
              New code
            </button>
          </div>
        ))}
    </ListDialog>
  );
}
