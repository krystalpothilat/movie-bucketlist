import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import ShareDialog from './ShareDialog';

const list = { id: 'l1', name: 'Horror', ownerId: 'u1', role: 'admin' };
let calls;
let failWith;

const reply = (body, status = 200) => ({
  ok: status < 400,
  status,
  json: async () => body,
  text: async () => body,
});

const member = (id, name, role) => ({
  id: `m${id}`,
  userId: `u${id}`,
  role,
  user: { name },
});

beforeEach(() => {
  calls = [];
  failWith = null;
  global.fetch = jest.fn(async (url, { method = 'GET', body } = {}) => {
    const path = url.split('/lists/l1/')[1];
    calls.push(`${method} ${path}`);
    if (failWith && method !== 'GET') return reply(...failWith);
    if (path === 'join-code') return reply({ joinCode: 'SAMECODE' });
    if (path === 'generate-code') return reply({ joinCode: 'NEWCODE1' });
    if (path === 'members') {
      return reply([member(1, 'Kay', 'admin'), member(2, 'Sam', 'viewer')]);
    }
    if (method === 'PATCH') return reply({ ...JSON.parse(body), id: 'm2' });
    return reply({ success: true, joinCode: 'NEWCODE2' });
  });
});

const openDialog = async (props) => {
  render(<ShareDialog list={{ ...list, ...props }} onClose={() => {}} />);
  await screen.findByText('Sam');
};

test('opening shows the current code, and a new one only after confirming', async () => {
  await openDialog();
  expect(screen.getByText('SAMECODE')).toBeInTheDocument();
  expect(calls).not.toContain('POST generate-code');

  fireEvent.click(screen.getByText('New code'));
  expect(calls).not.toContain('POST generate-code');
  fireEvent.click(screen.getByText('Make a new code'));
  expect(await screen.findByText('NEWCODE1')).toBeInTheDocument();
});

test('the admin can change a role, but not their own', async () => {
  await openDialog();
  expect(screen.queryByLabelText('Role for Kay')).toBeNull();
  const select = screen.getByLabelText('Role for Sam');
  expect([...select.options].map((o) => o.text)).toEqual(['Viewer', 'Editor']);
  fireEvent.change(select, { target: { value: 'editor' } });

  await waitFor(() => expect(select).toHaveValue('editor'));
  expect(calls).toContain('PATCH members/m2/role');
});

test('a refused change keeps the old role and shows why', async () => {
  await openDialog();
  failWith = ['Member not found', 404];
  const select = screen.getByLabelText('Role for Sam');
  fireEvent.change(select, { target: { value: 'editor' } });

  expect(await screen.findByRole('alert')).toHaveTextContent(
    'Member not found'
  );
  expect(select).toHaveValue('viewer');
});

test('removing someone asks first, then shows the changed code', async () => {
  await openDialog();
  fireEvent.click(screen.getByLabelText('Remove Sam'));
  expect(calls).not.toContain('DELETE members/m2');
  fireEvent.click(screen.getByText('Remove them'));

  await waitFor(() => expect(screen.queryByText('Sam')).toBeNull());
  expect(screen.getByText('NEWCODE2')).toBeInTheDocument();
});

test('members only see who is in the list', async () => {
  await openDialog({ role: 'viewer' });
  expect(screen.getByText('Admin')).toBeInTheDocument();
  expect(screen.getByText('Viewer')).toBeInTheDocument();
  expect(screen.queryByText('New code')).toBeNull();
  expect(screen.queryByLabelText('Remove Sam')).toBeNull();
  expect(calls).toEqual(['GET members']);
});
