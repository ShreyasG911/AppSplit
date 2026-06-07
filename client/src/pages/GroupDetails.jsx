import React, { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { ArrowLeft, Plus, DollarSign, Users, Receipt, User } from 'lucide-react';
import axios from 'axios';

const GroupDetails = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState('expenses'); // 'expenses', 'balances', 'members'
  const [group, setGroup] = useState(null);
  const [expenses, setExpenses] = useState([]);
  const [balances, setBalances] = useState([]);
  const [loading, setLoading] = useState(true);
  const [newMember, setNewMember] = useState('');
  const [addingMember, setAddingMember] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [friends, setFriends] = useState([]); // Explicit friends
  
  const user = JSON.parse(localStorage.getItem('splitease_user') || '{}');

  useEffect(() => {
    const fetchData = async () => {
      try {
        const config = { headers: { Authorization: `Bearer ${user.token}` } };
        
        // Fetch Group Info
        const groupRes = await axios.get(`http://localhost:5000/api/groups/${id}`, config);
        setGroup(groupRes.data);

        // Fetch Expenses
        const expRes = await axios.get(`http://localhost:5000/api/expenses/group/${id}`, config);
        setExpenses(expRes.data);

        // Fetch Balances
        const balRes = await axios.get(`http://localhost:5000/api/groups/${id}/balances`, config);
        setBalances(balRes.data);

        // Fetch Explicit Friends
        const friendRes = await axios.get(`http://localhost:5000/api/users/friends`, config);
        setFriends(friendRes.data);

      } catch (error) {
        console.error("Error fetching group data", error);
      } finally {
        setLoading(false);
      }
    };

    if (user.token) fetchData();
  }, [id, user.token]);

  const handleAddMember = async (identifier = null) => {
    const target = identifier || newMember;
    if (!target) return;
    setAddingMember(true);
    try {
      const isPhone = /^\d+$/.test(target);
      const payload = isPhone ? { phoneNumber: target } : { username: target };
      
      const { data } = await axios.put(`http://localhost:5000/api/groups/${id}/members`, payload, {
        headers: { Authorization: `Bearer ${user.token}` }
      });
      
      setGroup(data);
      if (!identifier) setNewMember('');
      alert('Member added successfully!');
    } catch (error) {
      alert(error.response?.data?.message || 'Failed to add member. Ensure they are registered.');
    } finally {
      setAddingMember(false);
    }
  };

  const handleDeleteGroup = async () => {
    if (!window.confirm("Are you sure you want to permanently delete this group? All expenses will be lost.")) return;
    
    setDeleting(true);
    try {
      await axios.delete(`http://localhost:5000/api/groups/${id}`, {
        headers: { Authorization: `Bearer ${user.token}` }
      });
      alert('Group deleted successfully.');
      navigate('/');
    } catch (error) {
      alert(error.response?.data?.message || 'Failed to delete group.');
    } finally {
      setDeleting(false);
    }
  };

  if (loading) return <div className="min-h-screen flex items-center justify-center text-primary">Loading...</div>;
  if (!group) return <div className="min-h-screen flex items-center justify-center">Group not found</div>;

  return (
    <div className="max-w-md mx-auto min-h-screen bg-dark pb-24 animate-fade-in relative">
      {/* Header */}
      <div className="bg-surface border-b border-white/5 sticky top-0 z-20">
        <div className="px-4 py-4 flex items-center gap-4">
          <button onClick={() => navigate('/')} className="p-2 -ml-2 text-slate-400 hover:text-white rounded-full transition-colors">
            <ArrowLeft size={20} />
          </button>
          <div>
            <h1 className="text-lg font-semibold">{group.name}</h1>
            <p className="text-xs text-slate-400">{group.members.length} members</p>
          </div>
        </div>

        {/* Tabs */}
        <div className="flex border-t border-white/5">
          <button 
            onClick={() => setActiveTab('expenses')}
            className={`flex-1 py-3 text-sm font-medium border-b-2 transition-colors ${activeTab === 'expenses' ? 'border-primary text-primary' : 'border-transparent text-slate-400 hover:text-slate-200'}`}
          >
            Expenses
          </button>
          <button 
            onClick={() => setActiveTab('balances')}
            className={`flex-1 py-3 text-sm font-medium border-b-2 transition-colors ${activeTab === 'balances' ? 'border-primary text-primary' : 'border-transparent text-slate-400 hover:text-slate-200'}`}
          >
            Balances
          </button>
          <button 
            onClick={() => setActiveTab('members')}
            className={`flex-1 py-3 text-sm font-medium border-b-2 transition-colors ${activeTab === 'members' ? 'border-primary text-primary' : 'border-transparent text-slate-400 hover:text-slate-200'}`}
          >
            Members
          </button>
        </div>
      </div>

      {/* Content Area */}
      <div className="p-4">
        
        {/* EXPENSES TAB */}
        {activeTab === 'expenses' && (
          <div className="space-y-3">
            {expenses.length === 0 ? (
              <div className="text-center py-12 text-slate-400 text-sm">
                <Receipt className="mx-auto mb-3 opacity-20" size={48} />
                No expenses yet. Add one!
              </div>
            ) : (
              expenses.map(exp => (
                <div key={exp._id} className="bg-surface rounded-xl p-4 border border-white/5 flex justify-between items-center">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-full bg-primary/20 text-primary flex items-center justify-center">
                      <Receipt size={18} />
                    </div>
                    <div>
                      <h4 className="font-medium text-slate-100">{exp.title}</h4>
                      <p className="text-xs text-slate-400">Paid by {exp.paidBy.name === user.name ? 'You' : exp.paidBy.name}</p>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="font-semibold text-slate-100">₹{exp.amount.toFixed(2)}</p>
                    <p className="text-[10px] text-slate-500">{new Date(exp.date).toLocaleDateString()}</p>
                  </div>
                </div>
              ))
            )}
          </div>
        )}

        {/* BALANCES TAB */}
        {activeTab === 'balances' && (
          <div className="space-y-3">
            {balances.length === 0 ? (
              <div className="text-center py-12 text-slate-400 text-sm">
                You are all settled up!
              </div>
            ) : (
              balances.map((txn, idx) => (
                <div key={idx} className="bg-surface rounded-xl p-4 border border-white/5 flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full bg-slate-800 flex items-center justify-center text-sm font-bold">
                    {txn.fromName.charAt(0)}
                  </div>
                  <div className="flex-1">
                    <p className="text-sm">
                      <span className="font-medium text-slate-100">{txn.fromName === user.name ? 'You' : txn.fromName}</span>
                      <span className="text-slate-400"> owes </span>
                      <span className="font-medium text-slate-100">{txn.toName === user.name ? 'You' : txn.toName}</span>
                    </p>
                    <p className="font-bold text-lg text-primary">₹{txn.amount.toFixed(2)}</p>
                  </div>
                </div>
              ))
            )}
          </div>
        )}

        {/* MEMBERS TAB */}
        {activeTab === 'members' && (
          <div className="space-y-3">
            {group.members.map(member => (
              <div key={member._id} className="bg-surface rounded-xl p-4 border border-white/5 flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-gradient-to-br from-slate-700 to-slate-800 flex items-center justify-center font-bold">
                  {member.name.charAt(0)}
                </div>
                <div>
                  <h4 className="font-medium text-slate-100">{member.name} {member._id === user._id && '(You)'}</h4>
                  <p className="text-xs text-slate-400">{member.phoneNumber || member.username}</p>
                </div>
              </div>
            ))}
            
            <div className="mt-6 p-4 rounded-xl border border-white/5 bg-slate-800/30">
              <h5 className="text-sm font-medium text-slate-300 mb-3">Invite to Group</h5>
              
              {/* Quick Add Friends */}
              {friends.filter(f => !group.members.some(m => m._id === f._id)).length > 0 && (
                <div className="mb-4">
                  <p className="text-xs text-slate-400 mb-2">Quick Add Friends:</p>
                  <div className="flex flex-wrap gap-2">
                    {friends.filter(f => !group.members.some(m => m._id === f._id)).map(friend => (
                      <button 
                        key={friend._id}
                        onClick={() => handleAddMember(friend.username)}
                        disabled={addingMember}
                        className="bg-surface border border-white/10 px-3 py-1.5 rounded-full text-xs font-medium hover:border-primary transition-colors flex items-center gap-1.5"
                      >
                        <div className="w-4 h-4 rounded-full bg-primary/20 text-primary flex items-center justify-center text-[8px]">{friend.name.charAt(0)}</div>
                        {friend.name}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              <p className="text-xs text-slate-400 mb-2">Invite New Person:</p>
              <div className="flex gap-2">
                <input 
                  type="text" 
                  className="form-input flex-1 bg-surface border-white/5 py-2 text-sm" 
                  placeholder="Username or Phone No."
                  value={newMember}
                  onChange={e => setNewMember(e.target.value)}
                />
                <button 
                  onClick={() => handleAddMember()}
                  disabled={addingMember || !newMember}
                  className="btn btn-primary px-4 py-2 text-sm rounded-xl whitespace-nowrap"
                >
                  {addingMember ? '...' : '+ Add'}
                </button>
              </div>
            </div>

            {/* Delete Group Option for Creator */}
            {group.createdBy && group.createdBy._id === user._id && (
              <div className="mt-6 pt-6 border-t border-danger/20">
                <button 
                  onClick={handleDeleteGroup}
                  disabled={deleting}
                  className="w-full flex items-center justify-center py-3 rounded-xl bg-danger/10 text-danger hover:bg-danger/20 border border-danger/20 transition-colors font-semibold"
                >
                  {deleting ? 'Deleting...' : 'Delete Group'}
                </button>
                <p className="text-[10px] text-slate-500 text-center mt-2">Only the creator can delete the group, and only if all bills are settled.</p>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Floating Action Buttons */}
      <div className="fixed bottom-0 left-0 right-0 p-4 bg-gradient-to-t from-dark via-dark to-transparent max-w-md mx-auto flex gap-3">
        <Link to={`/groups/${id}/settle`} className="flex-1 btn btn-outline flex-col py-2 gap-1 rounded-2xl bg-surface/90 backdrop-blur">
          <DollarSign size={18} />
          <span className="text-xs font-semibold">Settle Up</span>
        </Link>
        <Link to={`/groups/${id}/add-expense`} className="flex-1 btn btn-primary flex-col py-2 gap-1 rounded-2xl shadow-[0_0_20px_rgba(99,102,241,0.4)]">
          <Plus size={18} />
          <span className="text-xs font-semibold">Add Expense</span>
        </Link>
      </div>
    </div>
  );
};

export default GroupDetails;
