import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../app/AuthContext';
import '../styles/LoginPage.css';
import '../styles/WheelDisplay.css';
import Wheel from '../features/wheels/Wheel';
import { createTypedMovie } from '../features/wheels/typedMovie';
import { ApiFetch } from '../app/utils/ApiFetch';

const WHEEL_MOVIES = [
  'Jaws',
  'Clueless',
  'Psycho',
  'Titanic',
  'Scream',
  'Rocky',
  'Grease',
  'Alien',
].map(createTypedMovie);

const LoginPage = () => {
  const { setUser } = useAuth();
  const navigate = useNavigate();

  const [isRegister, setIsRegister] = useState(false);
  const [email, setEmail] = useState('');
  const [name, setName] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [isPending, setIsPending] = useState(false);

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (!email || !password) {
      setError('Enter your email and password.');
      return;
    }

    const endpoint = isRegister ? '/api/auth/register' : '/api/auth/login';

    setIsPending(true);
    setError('');
    try {
      const res = await ApiFetch(endpoint, {
        method: 'POST',
        body: JSON.stringify({ email, name, password }),
      });

      const data = await res.json();

      if (data.success) {
        localStorage.setItem('token', data.token);
        setUser(data.user);
        navigate('/');
        return;
      }
      setError(data.message || 'Something went wrong. Try again.');
    } catch (err) {
      setError('Could not reach the server. Try again.');
    }
    setIsPending(false);
  };

  const handleGoogle = () => {
    window.location.href = `${process.env.REACT_APP_BACKEND_API}/api/auth/google`;
  };

  const switchMode = () => {
    setIsRegister((prev) => !prev);
    setError('');
  };

  const submitLabel = isRegister ? 'Create account' : 'Sign in';
  const pendingLabel = isRegister ? 'Creating account...' : 'Signing in...';

  return (
    <main className="login-page">
      <div className="login-panel">
        <h1 className="login-title">Movie Bucket List</h1>
        <p className="login-intro">
          Keep lists of movies to watch. Can’t decide? Spin the wheel.
        </p>

        <button className="login-google" onClick={handleGoogle}>
          <img
            src="https://developers.google.com/identity/images/g-logo.png"
            alt=""
            width="18"
            height="18"
          />
          Continue with Google
        </button>

        <p className="login-or">or use your email</p>

        <form className="login-form" onSubmit={handleSubmit} noValidate>
          {isRegister && (
            <label>
              Name
              <input
                type="text"
                autoComplete="name"
                value={name}
                onChange={(e) => setName(e.target.value)}
              />
            </label>
          )}

          <label>
            Email
            <input
              type="email"
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </label>

          <label>
            Password
            <input
              type="password"
              autoComplete={isRegister ? 'new-password' : 'current-password'}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </label>

          {error && (
            <p className="login-error" role="alert">
              {error}
            </p>
          )}

          <button className="button-primary" disabled={isPending}>
            {isPending ? pendingLabel : submitLabel}
          </button>
        </form>

        <p className="login-switch">
          {isRegister ? 'Already have an account?' : 'New here?'}{' '}
          <button className="button-quiet" onClick={switchMode}>
            {isRegister ? 'Sign in' : 'Create an account'}
          </button>
        </p>
      </div>

      <div className="login-wheel" aria-hidden="true">
        <Wheel movies={WHEEL_MOVIES} rotation={0} />
      </div>
    </main>
  );
};

export default LoginPage;
