import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';

const Login = () => {
  const [authMode, setAuthMode] = useState('login'); // 'login', 'register', 'reset'
  
  // Form States
  const [identifier, setIdentifier] = useState(''); // Used for login (username or phone)
  const [username, setUsername] = useState('');     // Used for registration & reset
  const [password, setPassword] = useState('');     // Shared
  const [name, setName] = useState('');             // Registration only
  const [phone, setPhone] = useState('');           // Registration & reset
  
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const navigate = useNavigate();

  const handleLogin = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    
    try {
      const response = await fetch('http://localhost:5000/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ identifier, password })
      });
      const data = await response.json();
      
      if (response.ok) {
        localStorage.setItem('splitease_user', JSON.stringify(data));
        navigate('/');
      } else {
        setError(data.message || 'Login failed');
      }
    } catch (err) {
      setError('Server connection failed. Ensure backend is running.');
    } finally {
      setLoading(false);
    }
  };

  const handleRegister = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    
    try {
      const response = await fetch('http://localhost:5000/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, username, password, phoneNumber: phone })
      });
      const data = await response.json();
      
      if (response.ok) {
        localStorage.setItem('splitease_user', JSON.stringify(data));
        navigate('/');
      } else {
        setError(data.message || 'Registration failed');
      }
    } catch (err) {
      setError('Server connection failed. Ensure backend is running.');
    } finally {
      setLoading(false);
    }
  };

  const handleResetPassword = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    
    try {
      const response = await fetch('http://localhost:5000/api/auth/reset-password', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username, phoneNumber: phone, newPassword: password })
      });
      const data = await response.json();
      
      if (response.ok) {
        alert('Password reset successful! You can now log in.');
        setAuthMode('login');
        setPassword('');
      } else {
        setError(data.message || 'Password reset failed');
      }
    } catch (err) {
      setError('Server connection failed. Ensure backend is running.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex items-center justify-center min-h-screen p-4 bg-dark">
      <div className="card w-full max-w-sm animate-fade-in">
        <div className="text-center mb-8">
          <h2 className="text-2xl font-bold text-white mb-2">SplitEase</h2>
          <p className="text-slate-400 text-sm">
            {authMode === 'login' ? 'Login to your account' : authMode === 'register' ? 'Create a new account' : 'Reset your password'}
          </p>
        </div>

        {error && (
          <div className="bg-danger/10 border border-danger/20 text-danger p-3 rounded-lg mb-6 text-sm">
            {error}
          </div>
        )}

        {/* LOGIN FORM */}
        {authMode === 'login' && (
          <form onSubmit={handleLogin} className="animate-fade-in">
            <div className="form-group">
              <label className="form-label">Username or Phone</label>
              <input 
                type="text" 
                className="form-input" 
                placeholder="Enter username or phone number"
                value={identifier} 
                onChange={e => setIdentifier(e.target.value)} 
                required 
              />
            </div>
            <div className="form-group">
              <label className="form-label">Password</label>
              <input 
                type="password" 
                className="form-input" 
                placeholder="Enter your password"
                value={password} 
                onChange={e => setPassword(e.target.value)} 
                required 
              />
            </div>
            <button type="submit" className="btn btn-primary w-full mt-4" disabled={loading}>
              {loading ? 'Logging in...' : 'Login'}
            </button>
            <div className="flex justify-between items-center mt-6">
              <button 
                type="button" 
                onClick={() => setAuthMode('register')} 
                className="text-slate-400 hover:text-primary transition-colors text-sm"
              >
                Register
              </button>
              <button 
                type="button" 
                onClick={() => { setAuthMode('reset'); setPassword(''); setError(''); }} 
                className="text-primary hover:text-primary-light transition-colors text-sm"
              >
                Forgot Password?
              </button>
            </div>
          </form>
        )}

        {/* REGISTER FORM */}
        {authMode === 'register' && (
          <form onSubmit={handleRegister} className="animate-fade-in">
            <div className="form-group">
              <label className="form-label">Full Name</label>
              <input 
                type="text" 
                className="form-input" 
                placeholder="John Doe"
                value={name} 
                onChange={e => setName(e.target.value)} 
                required 
              />
            </div>
            <div className="form-group">
              <label className="form-label">Username</label>
              <input 
                type="text" 
                className="form-input" 
                placeholder="johndoe123"
                value={username} 
                onChange={e => setUsername(e.target.value)} 
                required 
              />
            </div>
            <div className="form-group">
              <label className="form-label">Phone Number (Optional)</label>
              <input 
                type="tel" 
                className="form-input" 
                placeholder="1234567890"
                value={phone} 
                onChange={e => setPhone(e.target.value)} 
              />
            </div>
            <div className="form-group">
              <label className="form-label">Password</label>
              <input 
                type="password" 
                className="form-input" 
                placeholder="Create a password"
                value={password} 
                onChange={e => setPassword(e.target.value)} 
                required 
              />
            </div>
            <button type="submit" className="btn btn-primary w-full mt-4" disabled={loading}>
              {loading ? 'Creating account...' : 'Create Account'}
            </button>
            <div className="text-center mt-6">
              <button 
                type="button" 
                onClick={() => setAuthMode('login')} 
                className="text-slate-400 hover:text-primary transition-colors text-sm"
              >
                Already have an account? Login
              </button>
            </div>
          </form>
        )}

        {/* RESET PASSWORD FORM */}
        {authMode === 'reset' && (
          <form onSubmit={handleResetPassword} className="animate-fade-in">
            <div className="form-group">
              <label className="form-label">Username</label>
              <input 
                type="text" 
                className="form-input" 
                placeholder="Enter your exact username"
                value={username} 
                onChange={e => setUsername(e.target.value)} 
                required 
              />
            </div>
            <div className="form-group">
              <label className="form-label">Phone Number</label>
              <input 
                type="tel" 
                className="form-input" 
                placeholder="Enter your exact phone number"
                value={phone} 
                onChange={e => setPhone(e.target.value)} 
                required
              />
            </div>
            <div className="form-group">
              <label className="form-label">New Password</label>
              <input 
                type="password" 
                className="form-input" 
                placeholder="Create a new password"
                value={password} 
                onChange={e => setPassword(e.target.value)} 
                required 
              />
            </div>
            <button type="submit" className="btn btn-primary w-full mt-4" disabled={loading}>
              {loading ? 'Resetting...' : 'Reset Password'}
            </button>
            <div className="text-center mt-6">
              <button 
                type="button" 
                onClick={() => setAuthMode('login')} 
                className="text-slate-400 hover:text-primary transition-colors text-sm"
              >
                Remembered it? Back to Login
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
};

export default Login;
