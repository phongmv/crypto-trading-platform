import React, { useState } from 'react';

/**
 * Login Component
 * User login and signup page with authentication
 */
const LoginPage = ({ onLoginSuccess }) => {
  const [isSignup, setIsSignup] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState({ type: '', text: '' });

  /** Validate the form, call /auth/login or /auth/signup and store the token. */
  const handleSubmit = async (e) => {
    e.preventDefault();
    setMessage({ type: '', text: '' });

    // Validation
    if (!email || !password) {
      setMessage({ type: 'error', text: 'Email and password are required' });
      return;
    }

    if (isSignup && password !== confirmPassword) {
      setMessage({ type: 'error', text: 'Passwords do not match' });
      return;
    }

    if (isSignup && password.length < 8) {
      setMessage({
        type: 'error',
        text: 'Password must be at least 8 characters',
      });
      return;
    }

    if (
      isSignup &&
      (!/[A-Z]/.test(password) ||
      !/[a-z]/.test(password) ||
      !/[0-9]/.test(password))
    ) {
      setMessage({
        type: 'error',
        text: 'Password must contain uppercase, lowercase, and numbers',
      });
      return;
    }

    setLoading(true);

    try {
      const endpoint = isSignup ? '/auth/signup' : '/auth/login';
      const response = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password, confirmPassword }),
      });

      // Check if response has content
      const contentType = response.headers.get('content-type');
      if (!contentType || !contentType.includes('application/json')) {
        setMessage({
          type: 'error',
          text: 'Server error: Invalid response format',
        });
        setLoading(false);
        return;
      }

      const data = await response.json();

      if (response.ok) {
        // Store token in localStorage
        localStorage.setItem('token', data.token);
        localStorage.setItem('user', JSON.stringify(data.user));

        setMessage({
          type: 'success',
          text: isSignup
            ? 'Account created! Welcome to CryptoTrade with $10,000!'
            : 'Login successful!',
        });

        // Call parent callback
        setTimeout(() => {
          onLoginSuccess(data.user, data.token);
        }, 1000);
      } else {
        setMessage({
          type: 'error',
          text: data.error || 'Authentication failed',
        });
      }
    } catch (error) {
      console.error('Authentication error:', error);
      setMessage({
        type: 'error',
        text: error.message || 'Network error occurred',
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="galaxy-bg min-h-screen flex items-center justify-center px-4">
      <div className="w-full max-w-md">
        {/* Logo and Header */}
        <div className="text-center mb-8">
          <div className="flex justify-center mb-4">
            <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-galaxy-cyan/25 to-galaxy-magenta/20 border border-white/10 shadow-neon-cyan flex items-center justify-center">
              <span className="text-white font-bold text-3xl neon-title">₿</span>
            </div>
          </div>
          <h1 className="text-4xl font-bold text-white mb-2 neon-title">
            CryptoTrade
          </h1>
          <p className="text-galaxy-muted text-lg">
            {isSignup
              ? 'Start trading with $10,000'
              : 'Professional Paper Trading Platform'}
          </p>
        </div>

        {/* Card */}
        <div className="galaxy-glass border border-white/10 rounded-2xl p-8 shadow-glass galaxy-warp">
          {/* Tabs */}
          <div className="flex gap-4 mb-8">
            <button
              onClick={() => {
                setIsSignup(false);
                setMessage({ type: '', text: '' });
                setConfirmPassword('');
              }}
              className={`flex-1 py-3 px-4 rounded-xl font-semibold transition-all border border-white/10 ${
                !isSignup
                  ? 'bg-gradient-to-r from-galaxy-cyan/18 to-transparent text-white shadow-neon-cyan'
                  : 'bg-white/5 text-galaxy-muted hover:bg-white/8'
              }`}
              type="button"
            >
              Login
            </button>
            <button
              onClick={() => {
                setIsSignup(true);
                setMessage({ type: '', text: '' });
              }}
              className={`flex-1 py-3 px-4 rounded-xl font-semibold transition-all border border-white/10 ${
                isSignup
                  ? 'bg-gradient-to-r from-galaxy-magenta/18 to-transparent text-white shadow-neon-magenta'
                  : 'bg-white/5 text-galaxy-muted hover:bg-white/8'
              }`}
              type="button"
            >
              Sign Up
            </button>
          </div>

          {/* Form */}
          <form onSubmit={handleSubmit} className="space-y-4">
            {/* Email */}
            <div>
              <label className="block text-sm font-medium text-galaxy-muted mb-2">
                Email Address
              </label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="w-full px-4 py-3 rounded-xl bg-white/5 border border-white/10 text-white placeholder-white/25 focus:outline-none focus:border-galaxy-cyan focus:ring-2 focus:ring-galaxy-cyan/20 transition"
              />
            </div>

            {/* Password */}
            <div>
              <label className="block text-sm font-medium text-galaxy-muted mb-2">
                Password
              </label>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full px-4 py-3 rounded-xl bg-white/5 border border-white/10 text-white placeholder-white/25 focus:outline-none focus:border-galaxy-cyan focus:ring-2 focus:ring-galaxy-cyan/20 transition"
              />
              {isSignup && (
                <p className="text-xs text-galaxy-muted mt-1">
                  ✓ 8+ characters ✓ Uppercase ✓ Lowercase ✓ Numbers
                </p>
              )}
            </div>

            {/* Confirm Password (Signup only) */}
            {isSignup && (
              <div>
                <label className="block text-sm font-medium text-galaxy-muted mb-2">
                  Confirm Password
                </label>
                <input
                  type="password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full px-4 py-3 rounded-xl bg-white/5 border border-white/10 text-white placeholder-white/25 focus:outline-none focus:border-galaxy-magenta focus:ring-2 focus:ring-galaxy-magenta/20 transition"
                />
              </div>
            )}

            {/* Message */}
            {message.text && (
              <div
                className={`p-3 rounded-xl text-sm font-medium border border-white/10 ${
                  message.type === 'error'
                    ? 'bg-galaxy-magenta/12 text-galaxy-magenta'
                    : 'bg-galaxy-cyan/12 text-galaxy-cyan'
                }`}
              >
                {message.text}
              </div>
            )}

            {/* Submit Button */}
            <button
              type="submit"
              disabled={loading}
              className="w-full py-3 px-4 rounded-xl border border-white/10 bg-gradient-to-r from-galaxy-cyan/18 to-galaxy-magenta/12 hover:from-galaxy-cyan/22 hover:to-galaxy-magenta/16 text-white font-semibold transition-all shadow-glass disabled:opacity-60 disabled:cursor-not-allowed"
            >
              {loading ? (
                <span className="flex items-center justify-center gap-2">
                  <span className="loader-accretion" />
                  {isSignup ? 'Creating Account...' : 'Logging In...'}
                </span>
              ) : isSignup ? (
                'Create Account'
              ) : (
                'Login'
              )}
            </button>
          </form>

          {/* Sign Up Info */}
          {isSignup && (
            <div className="mt-6 p-4 bg-galaxy-cyan/8 border border-white/10 rounded-xl">
              <p className="text-sm text-galaxy-cyan text-center font-medium">
                🎉 New users get $10,000 starting balance!
              </p>
            </div>
          )}
        </div>

        {/* Footer */}
        <p className="text-center text-galaxy-muted text-sm mt-6">
          © 2026 CryptoTrade. All rights reserved.
        </p>
      </div>
    </div>
  );
};

export default LoginPage;

