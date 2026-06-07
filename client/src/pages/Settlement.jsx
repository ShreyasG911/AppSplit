import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { ArrowLeft, DollarSign, RefreshCcw } from 'lucide-react';
import axios from 'axios';

const Settlement = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const user = JSON.parse(localStorage.getItem('splitease_user') || '{}');

  const [group, setGroup] = useState(null);
  const [balances, setBalances] = useState([]);
  const [toUser, setToUser] = useState('');
  const [amount, setAmount] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const config = { headers: { Authorization: `Bearer ${user.token}` } };
        
        const groupRes = await axios.get(`http://localhost:5000/api/groups/${id}`, config);
        setGroup(groupRes.data);

        const balRes = await axios.get(`http://localhost:5000/api/groups/${id}/balances`, config);
        // Filter balances to only show those where the current user owes money
        const myDebts = balRes.data.filter(b => b.from === user._id);
        setBalances(myDebts);

        if (myDebts.length > 0) {
          setToUser(myDebts[0].to);
          setAmount(myDebts[0].amount.toString());
        }

      } catch (error) {
        console.error(error);
      }
    };
    fetchData();
  }, [id, user._id, user.token]);

  const handleSettle = async (e) => {
    e.preventDefault();
    if (!toUser || !amount) return;

    setLoading(true);
    try {
      await axios.post('http://localhost:5000/api/settlements', {
        toUser,
        amount: Number(amount),
        groupId: id
      }, {
        headers: { Authorization: `Bearer ${user.token}` }
      });
      navigate(`/groups/${id}`);
    } catch (error) {
      console.error(error);
      alert('Failed to settle up');
    } finally {
      setLoading(false);
    }
  };

  // When a different user is selected, pre-fill their amount
  const handleUserSelect = (e) => {
    const selectedUserId = e.target.value;
    setToUser(selectedUserId);
    const debt = balances.find(b => b.to === selectedUserId);
    if (debt) {
      setAmount(debt.amount.toString());
    }
  };

  if (!group) return <div className="min-h-screen bg-dark flex items-center justify-center">Loading...</div>;

  return (
    <div className="max-w-md mx-auto min-h-screen bg-dark animate-fade-in flex flex-col">
      <div className="px-4 py-4 flex items-center gap-4 bg-surface border-b border-white/5">
        <button onClick={() => navigate(-1)} className="text-slate-400 hover:text-white transition-colors">
          <ArrowLeft size={24} />
        </button>
        <h1 className="text-lg font-semibold">Settle Up</h1>
      </div>

      <form onSubmit={handleSettle} className="p-4 flex-1 flex flex-col">
        <div className="flex justify-center mb-8 mt-6">
          <div className="w-20 h-20 rounded-full bg-success/20 border-4 border-success/30 flex items-center justify-center text-success animate-pulse">
            <RefreshCcw size={32} />
          </div>
        </div>

        {balances.length === 0 ? (
          <div className="text-center bg-surface p-6 rounded-2xl border border-white/5">
            <h3 className="text-lg font-medium text-slate-200 mb-2">You're all settled up!</h3>
            <p className="text-sm text-slate-400">You don't owe anyone in this group.</p>
          </div>
        ) : (
          <div className="space-y-6 flex-1">
            <div className="form-group">
              <label className="form-label">Pay To</label>
              <select 
                className="form-input appearance-none bg-surface border-white/10 text-lg" 
                value={toUser}
                onChange={handleUserSelect}
                required
              >
                <option value="" disabled>Select a person</option>
                {balances.map(b => (
                  <option key={b.to} value={b.to}>{b.toName} (Owe ₹{b.amount.toFixed(2)})</option>
                ))}
                {/* Allow paying anyone else in the group just in case */}
                <optgroup label="Other Members">
                  {group.members.filter(m => m._id !== user._id && !balances.some(b => b.to === m._id)).map(m => (
                    <option key={m._id} value={m._id}>{m.name}</option>
                  ))}
                </optgroup>
              </select>
            </div>

            <div className="form-group relative">
              <label className="form-label">Amount</label>
              <span className="absolute left-4 top-[2.4rem] text-2xl font-bold text-success">₹</span>
              <input 
                type="number" 
                step="0.01"
                min="0.01"
                className="form-input text-4xl font-bold pl-10 text-success h-20 text-center rounded-2xl bg-surface border-white/10" 
                placeholder="0.00" 
                value={amount}
                onChange={e => setAmount(e.target.value)}
                required
              />
            </div>
          </div>
        )}

        {balances.length > 0 && (
          <button 
            type="submit" 
            disabled={loading || !toUser || !amount}
            className="w-full mt-8 py-4 text-lg font-semibold rounded-xl bg-success text-white shadow-lg shadow-success/30 hover:bg-emerald-400 transition-colors"
          >
            {loading ? 'Recording...' : 'Mark as Settled'}
          </button>
        )}
      </form>
    </div>
  );
};

export default Settlement;
