import React, { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function OAuthCallbackPage() {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const { completeOAuthLogin } = useAuth();
  const [message, setMessage] = useState('Signing you in...');

  useEffect(() => {
    const token = params.get('token');
    const redirectTarget = params.get('redirect') || '/';
    const error = params.get('error');

    if (error) {
      navigate(`/login?error=${encodeURIComponent(error)}&redirect=${encodeURIComponent(redirectTarget)}`, { replace: true });
      return;
    }

    if (!token) {
      navigate(`/login?error=${encodeURIComponent('Missing OAuth token')}&redirect=${encodeURIComponent(redirectTarget)}`, { replace: true });
      return;
    }

    completeOAuthLogin(token)
      .then(() => navigate(redirectTarget, { replace: true }))
      .catch(() => {
        setMessage('Unable to complete sign-in. Redirecting...');
        navigate(`/login?error=${encodeURIComponent('Unable to complete sign-in')}&redirect=${encodeURIComponent(redirectTarget)}`, { replace: true });
      });
  }, [completeOAuthLogin, navigate, params]);

  return (
    <div className="checkout__success">
      <div className="checkout__success-icon">...</div>
      <h1 className="checkout__success-title">Finishing sign-in</h1>
      <p className="checkout__success-sub">{message}</p>
    </div>
  );
}
