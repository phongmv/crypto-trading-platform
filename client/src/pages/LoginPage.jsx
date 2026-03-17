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
      !/[A-Z]/.test(password) &&
      !/[a-z]/.test(password) &&
      !/[0-9]/.test(password)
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
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 flex items-center justify-center px-4">
      <div className="w-full max-w-md">
        {/* Logo and Header */}
        <div className="text-center mb-8">
          <div className="flex justify-center mb-4">
            <div className="w-16 h-16 rounded-xl bg-gradient-to-br from-blue-500 to-blue-600 flex items-center justify-center shadow-lg">
              <span className="text-white font-bold text-3xl">₿</span>
            </div>
          </div>
          <h1 className="text-4xl font-bold text-white mb-2">CryptoTrade</h1>
          <p className="text-gray-400 text-lg">
            {isSignup
              ? 'Start trading with $10,000'
              : 'Professional Crypto Trading Platform'}
          </p>
        </div>

        {/* Card */}
        <div className="bg-slate-800/80 backdrop-blur border border-slate-700 rounded-2xl p-8 shadow-2xl">
          {/* Tabs */}
          <div className="flex gap-4 mb-8">
            <button
              onClick={() => {
                setIsSignup(false);
                setMessage({ type: '', text: '' });
                setConfirmPassword('');
              }}
              className={`flex-1 py-3 px-4 rounded-lg font-semibold transition-all ${
                !isSignup
                  ? 'bg-blue-500 text-white shadow-lg'
                  : 'bg-slate-700 text-gray-400 hover:bg-slate-600'
              }`}
            >
              Login
            </button>
            <button
              onClick={() => {
                setIsSignup(true);
                setMessage({ type: '', text: '' });
              }}
              className={`flex-1 py-3 px-4 rounded-lg font-semibold transition-all ${
                isSignup
                  ? 'bg-blue-500 text-white shadow-lg'
                  : 'bg-slate-700 text-gray-400 hover:bg-slate-600'
              }`}
            >
              Sign Up
            </button>
          </div>

          {/* Form */}
          <form onSubmit={handleSubmit} className="space-y-4">
            {/* Email */}
            <div>
              <label className="block text-sm font-medium text-gray-300 mb-2">
                Email Address
              </label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="w-full px-4 py-3 bg-slate-700 border border-slate-600 rounded-lg text-white placeholder-gray-500 focus:outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 transition"
              />
            </div>

            {/* Password */}
            <div>
              <label className="block text-sm font-medium text-gray-300 mb-2">
                Password
              </label>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full px-4 py-3 bg-slate-700 border border-slate-600 rounded-lg text-white placeholder-gray-500 focus:outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 transition"
              />
              {isSignup && (
                <p className="text-xs text-gray-400 mt-1">
                  ✓ 8+ characters ✓ Uppercase ✓ Lowercase ✓ Numbers
                </p>
              )}
            </div>

            {/* Confirm Password (Signup only) */}
            {isSignup && (
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-2">
                  Confirm Password
                </label>
                <input
                  type="password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full px-4 py-3 bg-slate-700 border border-slate-600 rounded-lg text-white placeholder-gray-500 focus:outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 transition"
                />
              </div>
            )}

            {/* Message */}
            {message.text && (
              <div
                className={`p-3 rounded-lg text-sm font-medium ${
                  message.type === 'error'
                    ? 'bg-red-500/20 text-red-400 border border-red-500/30'
                    : 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30'
                }`}
              >
                {message.text}
              </div>
            )}

            {/* Submit Button */}
            <button
              type="submit"
              disabled={loading}
              className="w-full py-3 px-4 bg-gradient-to-r from-blue-500 to-blue-600 hover:from-blue-600 hover:to-blue-700 disabled:from-gray-600 disabled:to-gray-700 text-white font-semibold rounded-lg transition-all shadow-lg hover:shadow-xl disabled:cursor-not-allowed"
            >
              {loading ? (
                <span className="flex items-center justify-center gap-2">
                  <div className="w-4 h-4 border-2 border-white/20 border-t-white rounded-full animate-spin"></div>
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
            <div className="mt-6 p-4 bg-blue-500/10 border border-blue-500/30 rounded-lg">
              <p className="text-sm text-blue-300 text-center font-medium">
                🎉 New users get $10,000 starting balance!
              </p>
            </div>
          )}
        </div>

        {/* Footer */}
        <p className="text-center text-gray-500 text-sm mt-6">
          © 2026 CryptoTrade. All rights reserved.
        </p>
      </div>
    </div>
  );
};

export default LoginPage;

