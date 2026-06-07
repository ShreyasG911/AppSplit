import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import { Users, UserPlus } from 'lucide-react';
import BottomNav from '../components/BottomNav';

const Friends = () => {
  const navigate = useNavigate();
  const user = JSON.parse(localStorage.getItem('splitease_user') || '{}');

  const [friends, setFriends] = useState([]); // from API
  const [friendBalances, setFriendBalances] = useState({}); // calculated
  const [loading, setLoading] = useState(true);
  const [newFriend, setNewFriend] = useState('');
  const [adding, setAdding] = useState(false);

  const fetchFriendsData = async () => {
    try {
      // 1. Fetch explicit friends list
      const { data: explicitFriends } = await axios.get('http://localhost:5000/api/users/friends', {
        headers: { Authorization: `Bearer ${user.token}` }
      });
      setFriends(explicitFriends);

      // 2. Fetch all groups and calculate balances
      const { data: groupsData } = await axios.get('http://localhost:5000/api/groups', {
        headers: { Authorization: `Bearer ${user.token}` }
      });

      const balances = {};
      
      // Initialize balances for all explicit friends to 0
      explicitFriends.forEach(f => {
        balances[f._id] = { name: f.name, pic: f.profilePicture, balance: 0, _id: f._id };
      });

      // Aggregate balances across all groups
      await Promise.all(groupsData.map(async (group) => {
        const { data: groupBalances } = await axios.get(`http://localhost:5000/api/groups/${group._id}/balances`, {
          headers: { Authorization: `Bearer ${user.token}` }
        });
        
        groupBalances.forEach(txn => {
          if (txn.from === user._id) {
            // I owe them
            const friendId = txn.to;
            if (!balances[friendId]) balances[friendId] = { name: txn.toName, pic: txn.toProfilePic, balance: 0, _id: friendId };
            balances[friendId].balance -= txn.amount;
          }
          if (txn.to === user._id) {
            // They owe me
            const friendId = txn.from;
            if (!balances[friendId]) balances[friendId] = { name: txn.fromName, pic: txn.fromProfilePic, balance: 0, _id: friendId };
            balances[friendId].balance += txn.amount;
          }
        });
      }));

      setFriendBalances(balances);
    } catch (error) {
      console.error('Error fetching friends data', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!user.token) {
      navigate('/login');
      return;
    }
    fetchFriendsData();
  }, [user, navigate]);

  const handleAddFriend = async (e) => {
    e.preventDefault();
    if (!newFriend) return;
    setAdding(true);
    try {
      await axios.post('http://localhost:5000/api/users/friends', { identifier: newFriend }, {
        headers: { Authorization: `Bearer ${user.token}` }
      });
      setNewFriend('');
      fetchFriendsData(); // Refresh list
    } catch (error) {
      alert(error.response?.data?.message || 'Failed to add friend');
    } finally {
      setAdding(false);
    }
  };

  const displayList = Object.values(friendBalances);

  return (
    <div className="max-w-md mx-auto min-h-screen bg-dark animate-fade-in relative pb-24">
      <div className="px-6 py-8">
        <h2 className="text-2xl font-bold text-white mb-6 tracking-tight">Friends</h2>

        <form onSubmit={handleAddFriend} className="mb-6 flex gap-2">
          <input 
            type="text" 
            className="form-input flex-1 bg-surface border-white/5 py-3 text-sm" 
            placeholder="Username or Phone No."
            value={newFriend}
            onChange={e => setNewFriend(e.target.value)}
          />
          <button 
            type="submit"
            disabled={adding || !newFriend}
            className="btn btn-primary px-4 py-3 rounded-xl flex items-center justify-center gap-2 min-w-[100px]"
          >
            {adding ? '...' : <><UserPlus size={18} /> Add</>}
          </button>
        </form>
        
        {loading ? (
          <div className="animate-pulse space-y-3">
            {[1,2,3].map(i => <div key={i} className="h-16 bg-surface rounded-xl"></div>)}
          </div>
        ) : displayList.length === 0 ? (
          <div className="card text-center py-10 border-dashed">
            <Users size={32} className="mx-auto text-slate-500 mb-3" />
            <p className="text-slate-400 text-sm">You haven't added any friends yet.</p>
          </div>
        ) : (
          <div className="space-y-3">
            {displayList.map((friend) => (
              <div key={friend._id} className="bg-surface rounded-xl p-4 border border-white/5 flex items-center gap-3">
                <div className="w-12 h-12 rounded-full bg-slate-800 flex items-center justify-center font-bold text-lg">
                  {friend.name.charAt(0)}
                </div>
                <div className="flex-1">
                  <h4 className="font-medium text-slate-100">{friend.name}</h4>
                  <p className={`text-sm font-semibold mt-0.5 ${Math.abs(friend.balance) < 0.01 ? 'text-slate-500' : friend.balance > 0 ? 'text-success' : 'text-danger'}`}>
                    {Math.abs(friend.balance) < 0.01 ? 'Settled up' : friend.balance > 0 ? `Owes you ₹${friend.balance.toFixed(2)}` : `You owe ₹${Math.abs(friend.balance).toFixed(2)}`}
                  </p>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      <BottomNav />
    </div>
  );
};

export default Friends;
