import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import LoginPage from './LoginPage';

const mockNavigate = jest.fn();
const mockSetUser = jest.fn();

jest.mock('react-router-dom', () => ({ useNavigate: () => mockNavigate }), {
  virtual: true,
});
jest.mock('../app/AuthContext', () => ({
  useAuth: () => ({ setUser: mockSetUser }),
}));

let reply;

beforeEach(() => {
  localStorage.clear();
  mockNavigate.mockClear();
  global.fetch = jest.fn(async () => ({ json: async () => reply }));
});

const fill = (label, value) =>
  fireEvent.change(screen.getByLabelText(label), { target: { value } });

test('signs in and opens the app', async () => {
  reply = { success: true, token: 't1', user: { id: 'u1' } };
  render(<LoginPage />);
  fill('Email', 'a@b.co');
  fill('Password', 'pw');
  fireEvent.click(screen.getByText('Sign in'));
  expect(screen.getByText('Signing in...')).toBeDisabled();

  await waitFor(() => expect(mockNavigate).toHaveBeenCalledWith('/'));
  expect(localStorage.getItem('token')).toBe('t1');
  expect(global.fetch.mock.calls[0][0]).toContain('/api/auth/login');
});

test('shows why creating an account failed', async () => {
  reply = { success: false, message: 'An account with this email exists.' };
  render(<LoginPage />);
  fireEvent.click(screen.getByText('Create an account'));
  fill('Name', 'Sam');
  fill('Email', 'a@b.co');
  fill('Password', 'pw');
  fireEvent.click(screen.getByText('Create account'));

  expect(await screen.findByRole('alert')).toHaveTextContent('email exists');
  expect(global.fetch.mock.calls[0][0]).toContain('/api/auth/register');
  expect(screen.getByText('Create account')).toBeEnabled();
  expect(mockNavigate).not.toHaveBeenCalled();
});
