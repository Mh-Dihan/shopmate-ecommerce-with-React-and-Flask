import React, { useEffect, useState } from 'react';
import { useNavigate, Link, useLocation } from 'react-router-dom';
import { initiateSocialLogin } from '../services/auth';
import { authAPI } from '../services/api';
import { useAuth } from '../context/AuthContext';
import './LoginPage.css';

export default function LoginPage() {
  const [mode, setMode] = useState<'login' | 'register' | 'reset'>('login');
  const [form, setForm] = useState({ name: '', email: '', password: '', confirm: '' });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const { login, register } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const params = new URLSearchParams(location.search);
  const redirectTarget = params.get('redirect') || '/';

  useEffect(() => {
    const oauthError = params.get('error');
    if (oauthError) {
      setError(oauthError);
    }
  }, [location.search, params]);

  const update = (k: string, v: string) => setForm((f) => ({ ...f, [k]: v }));
  const sanitizePassword = (value: string) => value.replace(/\s+/g, '');
  const changeMode = (nextMode: 'login' | 'register' | 'reset') => {
    setMode(nextMode);
    setError('');
    setSuccess('');
    setForm((current) => ({
      ...current,
      name: nextMode === 'register' ? current.name : '',
      password: '',
      confirm: '',
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    if (/\s/.test(form.password) || /\s/.test(form.confirm)) {
      setError('Password cannot contain spaces.');
      return;
    }
    if ((mode === 'register' || mode === 'reset') && form.password !== form.confirm) {
      setError('Passwords do not match.');
      return;
    }
    if (form.password.length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }

    setLoading(true);
    try {
      if (mode === 'login') {
        await login(form.email, form.password);
        navigate(redirectTarget);
      } else if (mode === 'register') {
        await register(form.name, form.email, form.password);
        navigate(redirectTarget);
      } else {
        await authAPI.resetPassword(form.email, form.password);
        setSuccess('Password reset successful. Sign in with your new password.');
        setMode('login');
        setForm((current) => ({ ...current, password: '', confirm: '' }));
      }
    } catch (err: any) {
      if (mode === 'login') {
        setError(err.response?.data?.message || 'Invalid credentials.');
      } else if (mode === 'register') {
        setError(err.response?.data?.message || 'Registration failed.');
      } else {
        setError(err.response?.data?.message || 'Unable to reset password.');
      }
    } finally {
      setLoading(false);
    }
  };

  const handleSocialLogin = (provider: 'google' | 'apple' | 'facebook') => {
    setError('');
    setSuccess('');
    initiateSocialLogin(provider, redirectTarget);
  };

  return (
    <div className="loginpage">
      <div className="loginpage__bg">
        <img src="/assets/images/hero-banner.svg" alt="" className="loginpage__bg-img" />
      </div>

      <div className="loginpage__card">
        <Link to="/" className="loginpage__logo">
          <img src="/assets/images/logo.svg" alt="ShopMate" />
        </Link>

        <div className="loginpage__tabs">
          <button
            className={`loginpage__tab ${mode === 'login' ? 'loginpage__tab--active' : ''}`}
            onClick={() => changeMode('login')}
          >
            Sign In
          </button>
          <button
            className={`loginpage__tab ${mode === 'register' ? 'loginpage__tab--active' : ''}`}
            onClick={() => changeMode('register')}
          >
            Create Account
          </button>
        </div>

        <h2 className="loginpage__title">
          {mode === 'login' ? 'Welcome back' : mode === 'register' ? 'Join ShopMate' : 'Reset Password'}
        </h2>
        <p className="loginpage__sub">
          {mode === 'login'
            ? 'Sign in to access your orders and wishlist'
            : mode === 'register'
              ? 'Create an account for a personalised experience'
              : 'Enter your email and set a new password.'}
        </p>

        {error && <div className="loginpage__error">{error}</div>}
        {success && <div className="loginpage__success">{success}</div>}

        <form onSubmit={handleSubmit} className="loginpage__form">
          {mode === 'register' && (
            <div className="loginpage__field">
              <label>Full Name</label>
              <input
                type="text"
                value={form.name}
                onChange={(e) => update('name', e.target.value)}
                placeholder="Your Name"
                required
              />
            </div>
          )}

          <div className="loginpage__field">
            <label>Email Address</label>
            <input
              type="email"
              value={form.email}
              onChange={(e) => update('email', e.target.value)}
              placeholder="user@example.com"
              required
            />
          </div>

          <div className="loginpage__field">
            <label>{mode === 'reset' ? 'New Password' : 'Password'}</label>
            <input
              type="password"
              value={form.password}
              onChange={(e) => update('password', sanitizePassword(e.target.value))}
              placeholder={mode === 'login' ? '••••••••' : 'At least 6 characters'}
              required
            />
          </div>

          {(mode === 'register' || mode === 'reset') && (
            <div className="loginpage__field">
              <label>Confirm Password</label>
              <input
                type="password"
                value={form.confirm}
                onChange={(e) => update('confirm', sanitizePassword(e.target.value))}
                placeholder="Repeat your password"
                required
              />
            </div>
          )}

          {mode === 'login' && (
            <div className="loginpage__forgot">
              <button
                type="button"
                className="loginpage__forgot-btn"
                onClick={() => changeMode('reset')}
              >
                Forgot password?
              </button>
            </div>
          )}

          <button type="submit" className="btn btn-gold loginpage__submit" disabled={loading}>
            {loading
              ? 'Please wait...'
              : mode === 'login'
                ? 'Sign In ->'
                : mode === 'register'
                  ? 'Create Account ->'
                  : 'Reset Password ->'}
          </button>
        </form>

        {mode !== 'reset' && <div className="loginpage__or"><span>or continue with</span></div>}

        <p className="loginpage__switch">
          {mode === 'login' ? "Don't have an account? " : mode === 'register' ? 'Already a member? ' : 'Remembered your password? '}
          <button
            className="loginpage__switch-btn"
            onClick={() => changeMode(mode === 'login' ? 'register' : 'login')}
          >
            {mode === 'login' ? 'Create one ->' : 'Sign in ->'}
          </button>
        </p>
      </div>
    </div>
  );
}
