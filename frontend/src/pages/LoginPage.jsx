import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import {
  IconActivity,
  IconShieldCheck,
  IconVideo,
  IconClock,
  IconMail,
  IconLock,
  IconUser,
  IconPhone,
  IconEye,
  IconEyeOff,
  IconAlertCircle,
  IconCheckCircle,
} from '../components/Icons';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000';

export default function LoginPage() {
  const { token, role, login } = useAuth();
  const navigate = useNavigate();

  const [isRegister, setIsRegister] = useState(false);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [phone, setPhone] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (token) {
      navigate(role === 'doctor' ? '/doctor' : '/my-appointments', { replace: true });
    }
  }, [token, role, navigate]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    if (!email.trim() || !password.trim()) {
      setError('Email and password are required.');
      return;
    }

    if (isRegister) {
      if (!name.trim()) {
        setError('Full name is required.');
        return;
      }
      if (!/^\d{10}$/.test(phone.trim())) {
        setError('Phone number must be exactly 10 digits.');
        return;
      }
    }

    setSubmitting(true);
    try {
      const endpoint = isRegister ? '/api/v1/auth/register' : '/api/v1/auth/login';
      const payload = isRegister
        ? { name: name.trim(), email: email.trim(), password, phone: phone.trim() }
        : { email: email.trim(), password };

      const res = await fetch(`${API_URL}${endpoint}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      const data = await res.json();

      if (!res.ok) {
        setError(data.message || 'Authentication failed.');
        return;
      }

      if (isRegister) {
        setSuccess('Account created! Please sign in with your email and password.');
        setIsRegister(false);
        setPassword('');
        return;
      }

      login(data.user, data.token);
      navigate(data.user?.role === 'doctor' ? '/doctor' : '/my-appointments');
    } catch {
      setError('Unable to connect to the server.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="auth-page page-enter">
      <section className="auth-showcase">
        <div className="showcase-content">
          <div className="showcase-pill">
            <IconActivity size={14} />
            <span>MediSlot Clinic Platform</span>
          </div>
          <h2 className="showcase-title">
            Precision appointment scheduling for modern clinics.
          </h2>
          <p className="showcase-desc">
            Eliminate double-booked morning slots, calculate instant consultation fees, and track
            every patient visit from check-in to completion.
          </p>

          <div className="feature-list">
            <div className="feature-item">
              <span className="feature-icon">
                <IconShieldCheck size={18} />
              </span>
              <div>
                <div className="feature-title">Conflict-Free Slot Reservation</div>
                <div className="feature-text">
                  Atomic booking checks prevent two patients from claiming the same doctor slot.
                </div>
              </div>
            </div>

            <div className="feature-item">
              <span className="feature-icon">
                <IconVideo size={18} />
              </span>
              <div>
                <div className="feature-title">20% Savings on Video Consultations</div>
                <div className="feature-text">
                  Transparent dynamic fee calculation across in-person and telehealth visits.
                </div>
              </div>
            </div>

            <div className="feature-item">
              <span className="feature-icon">
                <IconClock size={18} />
              </span>
              <div>
                <div className="feature-title">Real-Time Status &amp; Reminders</div>
                <div className="feature-text">
                  Non-blocking SMS reminder dispatch and live forward-only visit tracking.
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="showcase-footer">
          <span>Morning Slots: 09:00 – 12:30</span>
          <span>Role-Based JWT Security</span>
        </div>
      </section>

      <section className="auth-card">
        <div className="auth-card-head">
          <h1>{isRegister ? 'Create Patient Account' : 'Welcome back'}</h1>
          <p>
            {isRegister
              ? 'Register to book and manage your clinic appointments.'
              : 'Sign in with your MediSlot account to continue.'}
          </p>
        </div>

        <div className="auth-tabs" role="tablist">
          <button
            type="button"
            role="tab"
            aria-selected={!isRegister}
            className={`auth-tab ${!isRegister ? 'active' : ''}`}
            onClick={() => {
              setIsRegister(false);
              setError('');
            }}
          >
            Sign In
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={isRegister}
            className={`auth-tab ${isRegister ? 'active' : ''}`}
            onClick={() => {
              setIsRegister(true);
              setError('');
              setSuccess('');
            }}
          >
            Register
          </button>
        </div>

        {error && (
          <div className="alert alert-error" role="alert">
            <span className="alert-content">
              <IconAlertCircle size={17} />
              <span>{error}</span>
            </span>
          </div>
        )}
        {success && (
          <div className="alert alert-success" role="status">
            <span className="alert-content">
              <IconCheckCircle size={17} />
              <span>{success}</span>
            </span>
          </div>
        )}

        <form onSubmit={handleSubmit}>
          {isRegister && (
            <div className="form-group">
              <label htmlFor="name">Full Name</label>
              <div className="input-wrap">
                <span className="input-icon">
                  <IconUser size={16} />
                </span>
                <input
                  id="name"
                  type="text"
                  className="form-control with-icon"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g. Aarav Patel"
                  required
                />
              </div>
            </div>
          )}

          <div className="form-group">
            <label htmlFor="email">Email Address</label>
            <div className="input-wrap">
              <span className="input-icon">
                <IconMail size={16} />
              </span>
              <input
                id="email"
                type="email"
                className="form-control with-icon"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="name@example.com"
                required
              />
            </div>
          </div>

          <div className="form-group">
            <label htmlFor="password">Password</label>
            <div className="input-wrap">
              <span className="input-icon">
                <IconLock size={16} />
              </span>
              <input
                id="password"
                type={showPassword ? 'text' : 'password'}
                className="form-control with-icon with-action"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter your password"
                required
              />
              <button
                type="button"
                className="input-action"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
              >
                {showPassword ? <IconEyeOff size={16} /> : <IconEye size={16} />}
              </button>
            </div>
          </div>

          {isRegister && (
            <div className="form-group">
              <label htmlFor="phone">Phone Number (10 digits)</label>
              <div className="input-wrap">
                <span className="input-icon">
                  <IconPhone size={16} />
                </span>
                <input
                  id="phone"
                  type="tel"
                  className="form-control with-icon"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="9876543210"
                  pattern="\d{10}"
                  required
                />
              </div>
            </div>
          )}

          <button type="submit" className="btn btn-full" disabled={submitting}>
            {submitting
              ? 'Authenticating...'
              : isRegister
                ? 'Create Patient Account'
                : 'Sign In to MediSlot'}
          </button>
        </form>
      </section>
    </div>
  );
}
