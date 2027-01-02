import React, { useState } from 'react';
import { ListDialog, ConfirmBox } from './ListDialog';
import useListRequest from '../app/hooks/useListRequest';

const ROLES = [
  { value: 'viewer', label: 'Viewer' },
  { value: 'editor', label: 'Editor' },
];

const KICKED = 'kicked';

const getName = ({ user }) => user.name || user.email || 'No name';

// Everyone in a list with their role, for its admin. They can change roles and
// kick people out.
export default function PeopleDialog({ list, onClose }) {
  const { busy, error, send } = useListRequest(list.id);
  const [changes, setChanges] = useState({}); // a member's id -> their new role, or KICKED
  const [kickingId, setKickingId] = useState(null);

  const members = list.members
    .map((member) => ({ ...member, role: changes[member.id] || member.role }))
    .filter((member) => member.role !== KICKED);

  const saveChange = (memberId, change) =>
    setChanges((prev) => ({ ...prev, [memberId]: change }));

  const changeRole = async (memberId, role) => {
    const updated = await send(
      `members/${memberId}/role`,
      { method: 'PATCH', body: JSON.stringify({ role }) },
      'Could not change that. Try again.'
    );
    if (updated) saveChange(memberId, updated.role);
  };

  const kick = async (memberId) => {
    const done = await send(
      `members/${memberId}`,
      { method: 'DELETE' },
      'Could not kick them out. Try again.'
    );
    if (!done) return;
    saveChange(memberId, KICKED);
    setKickingId(null);
  };

  const renderMember = (member) => {
    const name = getName(member);

    if (member.userId === list.ownerId) {
      return (
        <li key={member.id}>
          <span className="list-member-name">{name}</span>
          <span className="list-member-role">Admin</span>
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
          aria-label={`Kick ${name}`}
          disabled={busy}
          onClick={() => setKickingId(member.id)}
        >
          Kick
        </button>
        {kickingId === member.id && (
          <ConfirmBox
            question={`${name} will lose this list and its wheels. The invite code changes too, so they can’t use it to come back.`}
            action={`Kick ${name}`}
            busy={busy}
            onConfirm={() => kick(member.id)}
            onCancel={() => setKickingId(null)}
          />
        )}
      </li>
    );
  };

  return (
    <ListDialog
      title={`People in ${list.name}`}
      error={error}
      onClose={onClose}
    >
      <ul className="list-members">{members.map(renderMember)}</ul>
      {members.length > 1 && (
        <p className="list-roles-note">
          Viewers can look around and spin the wheels. Editors can also add and
          remove movies and wheels.
        </p>
      )}
    </ListDialog>
  );
}
