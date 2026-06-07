import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import { User, LogOut, Check, Edit2, X } from 'lucide-react';
import BottomNav from '../components/BottomNav';
import { API_URL } from '../config/api';

const Profile = () => {
  const navigate = useNavigate();
  const user = JSON.parse(localStorage.getItem('splitease_user') || '{}');

  const [isEditing, setIsEditing] = useState(false);
  const [name, setName] = useState('');
  const [username, setUsername] = useState('');
  const [phoneNumber, setPhoneNumber] = useState('');
  const [password, setPassword] = useState('');

  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    if (!user.token) {
      navigate('/login');
      return;
    }
    // Load initial values from localStorage token
    setName(user.name || '');
    setUsername(user.username || '');
    setPhoneNumber(user.phoneNumber || '');
  }, [navigate]);

  const handleUpdate = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    setSuccess('');

    try {
      const payload = { name, username };
      if (password) payload.password = password;

      const { data } = await axios.put(`${API_URL}/auth/profile`, payload, {
        headers: { Authorization: `Bearer ${user.token}` }
      });

      // Seamlessly update local storage
      localStorage.setItem('splitease_user', JSON.stringify(data));
      setSuccess('Profile updated successfully!');
      setPassword(''); // Clear password field after save
      setIsEditing(false); // Drop out of edit mode
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to update profile');
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = () => {
    localStorage.removeItem('splitease_user');
    navigate('/login');
  };

  return (
    <div className="max-w-md mx-auto min-h-screen bg-dark animate-fade-in relative pb-24">
      <div className="px-6 py-8">
        <div className="flex justify-between items-center mb-6">
          <h2 className="text-2xl font-bold text-white tracking-tight">Profile</h2>
          {!isEditing && (
            <button 
              onClick={() => { setIsEditing(true); setSuccess(''); setError(''); }}
              className="w-10 h-10 rounded-full bg-surface border border-white/5 flex items-center justify-center text-primary hover:bg-primary/10 transition-colors"
            >
              <Edit2 size={18} />
            </button>
          )}
        </div>

        <div className="flex justify-center mb-8">
          <div className="w-24 h-24 rounded-full bg-slate-800 flex items-center justify-center font-bold text-3xl text-primary shadow-lg border-2 border-primary/20">
            {name ? name.charAt(0) : <User size={40} />}
          </div>
        </div>

        {error && (
          <div className="bg-danger/10 border border-danger/20 text-danger p-3 rounded-lg mb-6 text-sm">
            {error}
          </div>
        )}

        {success && (
          <div className="bg-success/10 border border-success/20 text-success p-3 rounded-lg mb-6 text-sm flex items-center gap-2">
            <Check size={16} /> {success}
          </div>
        )}

        {!isEditing ? (
          <div className="space-y-4 animate-fade-in">
            <div className="bg-surface rounded-xl p-4 border border-white/5">
              <p className="text-xs text-slate-500 mb-1">Full Name</p>
              <p className="font-medium text-slate-100">{name}</p>
            </div>
            <div className="bg-surface rounded-xl p-4 border border-white/5">
              <p className="text-xs text-slate-500 mb-1">Username</p>
              <p className="font-medium text-slate-100">{username}</p>
            </div>
            <div className="bg-surface rounded-xl p-4 border border-white/5">
              <p className="text-xs text-slate-500 mb-1">Phone Number</p>
              <p className="font-medium text-slate-100">{phoneNumber || 'Not provided'}</p>
            </div>
            <div className="bg-surface rounded-xl p-4 border border-white/5">
              <p className="text-xs text-slate-500 mb-1">Password</p>
              <p className="font-medium text-slate-100 tracking-widest">••••••••</p>
            </div>
          </div>
        ) : (
          <form onSubmit={handleUpdate} className="space-y-4 animate-fade-in">
            <div className="form-group">
              <label className="form-label text-slate-500">Full Name (Read-Only)</label>
              <input 
                type="text" 
                className="form-input bg-dark border-dashed text-slate-500" 
                value={name}
                readOnly 
                disabled
              />
            </div>

            <div className="form-group">
              <label className="form-label">Username</label>
              <input 
                type="text" 
                className="form-input" 
                value={username}
                onChange={e => setUsername(e.target.value)}
                required 
              />
              <p className="text-[10px] text-slate-500 mt-1">Username must be unique.</p>
            </div>

            <div className="form-group">
              <label className="form-label text-slate-500">Phone Number (Read-Only)</label>
              <input 
                type="tel" 
                className="form-input bg-dark border-dashed text-slate-500" 
                value={phoneNumber}
                readOnly 
                disabled
              />
            </div>

            <div className="form-group">
              <label className="form-label">New Password</label>
              <input 
                type="password" 
                className="form-input" 
                placeholder="Leave blank to keep current"
                value={password}
                onChange={e => setPassword(e.target.value)}
              />
            </div>

            <div className="flex gap-3 mt-6">
              <button 
                type="button" 
                onClick={() => {
                  setIsEditing(false);
                  setName(user.name || '');
                  setUsername(user.username || '');
                  setPassword('');
                  setError('');
                }}
                className="flex-1 btn btn-outline py-3"
              >
                Cancel
              </button>
              <button type="submit" disabled={loading} className="flex-1 btn btn-primary py-3 shadow-[0_0_15px_rgba(99,102,241,0.2)]">
                {loading ? 'Saving...' : 'Save'}
              </button>
            </div>
          </form>
        )}

        <div className="mt-10 border-t border-white/5 pt-6">
          <button 
            onClick={handleLogout}
            className="w-full flex items-center justify-center gap-2 py-3 rounded-xl bg-danger/10 text-danger hover:bg-danger/20 border border-danger/20 transition-colors font-semibold"
          >
            <LogOut size={18} />
            Log Out
          </button>
        </div>
      </div>

      <BottomNav />
    </div>
  );
};

export default Profile;
