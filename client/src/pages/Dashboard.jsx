import React, { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { LogOut, Users, PlusCircle, Receipt, ArrowUpRight, ArrowDownRight, ChevronRight } from 'lucide-react';
import axios from 'axios';
import BottomNav from '../components/BottomNav';

const Dashboard = () => {
  const navigate = useNavigate();
  const [user, setUser] = useState(JSON.parse(localStorage.getItem('splitease_user') || '{}'));
  const [groups, setGroups] = useState([]);
  const [loading, setLoading] = useState(true);
  const [totalOwed, setTotalOwed] = useState(0);
  const [totalReceivable, setTotalReceivable] = useState(0);
  const [showCreateGroup, setShowCreateGroup] = useState(false);
  const [newGroupName, setNewGroupName] = useState('');
  const [creatingGroup, setCreatingGroup] = useState(false);

  const fetchData = async () => {
    try {
      const { data: groupsData } = await axios.get('http://localhost:5000/api/groups', {
        headers: { Authorization: `Bearer ${user.token}` }
      });
      setGroups(groupsData);

      // Fetch balances for all groups dynamically
      let owed = 0;
      let receivable = 0;
      
      await Promise.all(groupsData.map(async (group) => {
        const { data: balances } = await axios.get(`http://localhost:5000/api/groups/${group._id}/balances`, {
          headers: { Authorization: `Bearer ${user.token}` }
        });
        
        balances.forEach(txn => {
          if (txn.from === user._id) owed += txn.amount;
          if (txn.to === user._id) receivable += txn.amount;
        });
      }));

      setTotalOwed(owed);
      setTotalReceivable(receivable);

    } catch (error) {
      console.error('Error fetching data', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!user.token) {
      navigate('/login');
      return;
    }
    fetchData();
  }, [user, navigate]);

  const handleCreateGroup = async (e) => {
    e.preventDefault();
    if (!newGroupName) return;
    setCreatingGroup(true);
    try {
      await axios.post('http://localhost:5000/api/groups', { name: newGroupName }, {
        headers: { Authorization: `Bearer ${user.token}` }
      });
      setNewGroupName('');
      setShowCreateGroup(false);
      fetchData(); // Refresh the list
    } catch (error) {
      console.error(error);
      alert('Failed to create group');
    } finally {
      setCreatingGroup(false);
    }
  };

  const handleLogout = () => {
    localStorage.removeItem('splitease_user');
    navigate('/login');
  };

  return (
    <div className="max-w-md mx-auto min-h-screen pb-20 animate-fade-in px-4 pt-6">
      {/* Header */}
      <header className="flex justify-between items-center mb-8">
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 rounded-full bg-gradient-to-tr from-primary to-primary-light flex items-center justify-center text-white font-bold text-xl shadow-lg shadow-primary/20">
            {user.name ? user.name.charAt(0).toUpperCase() : 'U'}
          </div>
          <div>
            <p className="text-sm text-slate-400">Welcome back,</p>
            <h1 className="text-lg font-semibold text-slate-100">{user.name || 'User'}</h1>
          </div>
        </div>
        <button onClick={handleLogout} className="p-2 text-slate-400 hover:text-white hover:bg-white/10 rounded-full transition-colors">
          <LogOut size={20} />
        </button>
      </header>

      {/* Balances Card */}
      <div className="card mb-8 p-0 overflow-hidden bg-gradient-to-br from-surface to-slate-800 border-white/5 relative">
        <div className="absolute top-0 right-0 w-32 h-32 bg-primary/20 rounded-full blur-3xl -mr-10 -mt-10"></div>
        <div className="p-6 relative z-10">
          <p className="text-slate-400 text-sm mb-1">Total Balance</p>
          <h2 className="text-3xl font-bold text-white mb-6 tracking-tight">+₹{(totalReceivable - totalOwed).toFixed(2)}</h2>
          
          <div className="flex gap-4">
            <div className="flex-1 bg-white/5 rounded-xl p-3 border border-white/5 backdrop-blur-md">
              <div className="flex items-center gap-2 mb-1">
                <ArrowDownRight size={16} className="text-success" />
                <span className="text-xs text-slate-400">You Receive</span>
              </div>
              <p className="text-lg font-semibold text-success">₹{totalReceivable.toFixed(2)}</p>
            </div>
            <div className="flex-1 bg-white/5 rounded-xl p-3 border border-white/5 backdrop-blur-md">
              <div className="flex items-center gap-2 mb-1">
                <ArrowUpRight size={16} className="text-danger" />
                <span className="text-xs text-slate-400">You Owe</span>
              </div>
              <p className="text-lg font-semibold text-danger">₹{totalOwed.toFixed(2)}</p>
            </div>
          </div>
        </div>
      </div>



      {/* My Groups */}
      <section>
        <div className="flex justify-between items-center mb-4">
          <h3 className="text-lg font-semibold">My Groups</h3>
          <button onClick={() => setShowCreateGroup(!showCreateGroup)} className="text-primary-light text-sm font-medium flex items-center hover:text-primary">
            {showCreateGroup ? 'Cancel' : 'Create New'} <PlusCircle size={16} className="ml-1" />
          </button>
        </div>

        {showCreateGroup && (
          <form onSubmit={handleCreateGroup} className="mb-4 flex gap-2 animate-fade-in">
            <input 
              type="text" 
              className="form-input flex-1 bg-surface border-white/5 py-2 text-sm" 
              placeholder="Enter Group Name"
              value={newGroupName}
              onChange={e => setNewGroupName(e.target.value)}
              autoFocus
            />
            <button type="submit" disabled={creatingGroup || !newGroupName} className="btn btn-primary px-4 py-2 text-sm rounded-xl">
              {creatingGroup ? '...' : 'Create'}
            </button>
          </form>
        )}

        {loading ? (
          <div className="animate-pulse space-y-3">
            {[1,2,3].map(i => <div key={i} className="h-16 bg-surface rounded-xl"></div>)}
          </div>
        ) : groups.length === 0 ? (
          <div className="card text-center py-10 border-dashed">
            <Users size={32} className="mx-auto text-slate-500 mb-3" />
            <p className="text-slate-400 mb-4 text-sm">You aren't part of any groups yet.</p>
            <button onClick={() => setShowCreateGroup(true)} className="btn btn-outline text-sm py-2">Create a Group</button>
          </div>
        ) : (
          <div className="space-y-3">
            {groups.map(group => (
              <Link to={`/groups/${group._id}`} key={group._id} className="flex items-center justify-between p-4 rounded-xl bg-surface border border-white/5 hover:border-primary/30 transition-all group">
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 rounded-full bg-slate-800 border border-white/10 flex items-center justify-center font-semibold text-slate-300">
                    {group.name.substring(0, 2).toUpperCase()}
                  </div>
                  <div>
                    <h4 className="font-medium text-slate-100 group-hover:text-primary transition-colors">{group.name}</h4>
                    <p className="text-xs text-slate-400">{group.members.length} members</p>
                  </div>
                </div>
                <ChevronRight size={20} className="text-slate-500 group-hover:text-primary transition-colors" />
              </Link>
            ))}
          </div>
        )}
      </section>
      
      <BottomNav />
    </div>
  );
};

export default Dashboard;
