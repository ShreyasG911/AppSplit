import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { ArrowLeft, Check, Receipt, PieChart, Coins } from 'lucide-react';
import axios from 'axios';
import { API_URL } from '../config/api';

const AddExpense = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const user = JSON.parse(localStorage.getItem('splitease_user') || '{}');

  const [group, setGroup] = useState(null);
  const [title, setTitle] = useState('');
  const [amount, setAmount] = useState('');
  const [paidBy, setPaidBy] = useState(user._id);
  
  // Splitting logic
  const [splitType, setSplitType] = useState('equal'); // 'equal' or 'exact'
  const [participants, setParticipants] = useState([]); // array of userIds
  const [customSplits, setCustomSplits] = useState({}); // { userId: amount }
  
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const fetchGroup = async () => {
      try {
        const { data } = await axios.get(`${API_URL}/groups/${id}`, {
          headers: { Authorization: `Bearer ${user.token}` }
        });
        setGroup(data);
        // Default: everyone participates
        setParticipants(data.members.map(m => m._id));
      } catch (error) {
        console.error(error);
      }
    };
    fetchGroup();
  }, [id, user.token]);

  const toggleParticipant = (memberId) => {
    if (splitType !== 'equal') return; // Selection only for equal split
    if (participants.includes(memberId)) {
      setParticipants(participants.filter(pid => pid !== memberId));
    } else {
      setParticipants([...participants, memberId]);
    }
  };

  const handleCustomAmountChange = (memberId, value) => {
    setCustomSplits(prev => ({
      ...prev,
      [memberId]: value
    }));
  };

  // Calculations for exact splits
  const totalExpenseAmount = Number(amount) || 0;
  const currentAssignedAmount = Object.values(customSplits).reduce((sum, val) => sum + (Number(val) || 0), 0);
  const amountLeft = totalExpenseAmount - currentAssignedAmount;

  const handleSave = async (e) => {
    e.preventDefault();
    if (!title || !amount) return;
    
    // Validation
    if (splitType === 'equal' && participants.length === 0) {
      alert("Please select at least one participant.");
      return;
    }
    
    if (splitType === 'exact' && Math.abs(amountLeft) > 0.01) {
      alert(`Please assign the exact total amount. You have ₹${amountLeft.toFixed(2)} left.`);
      return;
    }

    setLoading(true);
    
    // Map custom splits to API format
    const splitsPayload = splitType === 'exact' 
      ? Object.keys(customSplits)
          .filter(userId => Number(customSplits[userId]) > 0)
          .map(userId => ({ user: userId, amount: Number(customSplits[userId]) }))
      : [];

    try {
      await axios.post(`${API_URL}/expenses`, {
        title,
        amount: totalExpenseAmount,
        paidBy,
        participants, // Needed for backward compat in 'equal'
        splitType,
        splits: splitsPayload,
        groupId: id
      }, {
        headers: { Authorization: `Bearer ${user.token}` }
      });
      navigate(`/groups/${id}`);
    } catch (error) {
      console.error(error);
      alert(error.response?.data?.message || 'Failed to add expense');
    } finally {
      setLoading(false);
    }
  };

  if (!group) return <div className="min-h-screen bg-dark text-white flex items-center justify-center">Loading...</div>;

  return (
    <div className="max-w-md mx-auto min-h-screen bg-dark animate-fade-in flex flex-col">
      {/* Header */}
      <div className="px-4 py-4 flex items-center gap-4 bg-surface border-b border-white/5">
        <button onClick={() => navigate(-1)} className="text-slate-400 hover:text-white transition-colors">
          <ArrowLeft size={24} />
        </button>
        <h1 className="text-lg font-semibold">Add an Expense</h1>
      </div>

      <form onSubmit={handleSave} className="p-4 flex-1 flex flex-col pb-24">
        <div className="flex justify-center mb-6 mt-4">
          <div className="w-16 h-16 rounded-2xl bg-primary/20 flex items-center justify-center text-primary">
            <Receipt size={32} />
          </div>
        </div>

        <div className="space-y-4 flex-1">
          <div className="form-group">
            <label className="form-label">Description</label>
            <input 
              type="text" 
              className="form-input text-lg font-medium" 
              placeholder="E.g., Dinner, Uber, Groceries" 
              value={title}
              onChange={e => setTitle(e.target.value)}
              required
            />
          </div>

          <div className="form-group relative">
            <label className="form-label">Total Amount</label>
            <span className="absolute left-4 top-[2.2rem] text-xl font-bold text-primary">₹</span>
            <input 
              type="number" 
              step="0.01"
              min="0.01"
              className="form-input text-2xl font-bold pl-8 text-primary" 
              placeholder="0.00" 
              value={amount}
              onChange={e => setAmount(e.target.value)}
              required
            />
          </div>

          <div className="form-group mt-6">
            <label className="form-label">Paid By</label>
            <select 
              className="form-input appearance-none" 
              value={paidBy}
              onChange={e => setPaidBy(e.target.value)}
            >
              {group.members.map(m => (
                <option key={m._id} value={m._id}>{m.name} {m._id === user._id ? '(You)' : ''}</option>
              ))}
            </select>
          </div>

          {/* Split Options */}
          <div className="form-group mt-6">
            <div className="flex bg-surface p-1 rounded-xl mb-4">
              <button
                type="button"
                onClick={() => setSplitType('equal')}
                className={`flex-1 flex items-center justify-center gap-2 py-2 text-sm font-medium rounded-lg transition-colors ${splitType === 'equal' ? 'bg-primary text-white shadow-md' : 'text-slate-400 hover:text-white'}`}
              >
                <PieChart size={16} /> Split Equally
              </button>
              <button
                type="button"
                onClick={() => setSplitType('exact')}
                className={`flex-1 flex items-center justify-center gap-2 py-2 text-sm font-medium rounded-lg transition-colors ${splitType === 'exact' ? 'bg-primary text-white shadow-md' : 'text-slate-400 hover:text-white'}`}
              >
                <Coins size={16} /> Exact Amounts
              </button>
            </div>

            {/* EQUAL SPLIT UI */}
            {splitType === 'equal' && (
              <>
                <div className="flex justify-between items-end mb-2">
                  <label className="form-label mb-0">Split between ({participants.length})</label>
                  <button 
                    type="button"
                    onClick={() => setParticipants(participants.length === group.members.length ? [] : group.members.map(m => m._id))}
                    className="text-xs text-primary-light font-medium"
                  >
                    {participants.length === group.members.length ? 'Deselect All' : 'Select All'}
                  </button>
                </div>
                
                <div className="bg-surface border border-white/5 rounded-xl overflow-hidden">
                  {group.members.map((m, idx) => {
                    const isSelected = participants.includes(m._id);
                    return (
                      <div 
                        key={m._id} 
                        onClick={() => toggleParticipant(m._id)}
                        className={`flex items-center gap-3 p-3 cursor-pointer transition-colors ${idx !== group.members.length - 1 ? 'border-b border-white/5' : ''} hover:bg-white/5`}
                      >
                        <div className={`w-5 h-5 rounded flex items-center justify-center border transition-colors ${isSelected ? 'bg-primary border-primary' : 'border-slate-500'}`}>
                          {isSelected && <Check size={14} className="text-white" />}
                        </div>
                        <span className={`flex-1 text-sm ${isSelected ? 'text-white font-medium' : 'text-slate-400'}`}>
                          {m.name}
                        </span>
                        {isSelected && amount && (
                          <span className="text-xs font-semibold text-slate-300">
                            ₹{(Number(amount) / participants.length).toFixed(2)}
                          </span>
                        )}
                      </div>
                    );
                  })}
                </div>
              </>
            )}

            {/* EXACT AMOUNT SPLIT UI */}
            {splitType === 'exact' && (
              <>
                <div className="flex justify-between items-end mb-2">
                  <label className="form-label mb-0">Assign exact amounts</label>
                  <span className={`text-xs font-semibold ${Math.abs(amountLeft) < 0.01 ? 'text-success' : amountLeft < 0 ? 'text-danger' : 'text-primary-light'}`}>
                    {Math.abs(amountLeft) < 0.01 ? '✓ Balanced' : `₹${Math.abs(amountLeft).toFixed(2)} ${amountLeft < 0 ? 'over' : 'left'}`}
                  </span>
                </div>
                
                <div className="bg-surface border border-white/5 rounded-xl overflow-hidden">
                  {group.members.map((m, idx) => (
                    <div 
                      key={m._id} 
                      className={`flex items-center gap-3 p-3 transition-colors ${idx !== group.members.length - 1 ? 'border-b border-white/5' : ''}`}
                    >
                      <div className="w-8 h-8 rounded-full bg-slate-800 flex items-center justify-center font-bold text-xs">
                        {m.name.charAt(0)}
                      </div>
                      <span className="flex-1 text-sm text-slate-200 font-medium">
                        {m.name}
                      </span>
                      <div className="relative w-24">
                        <span className="absolute left-2 top-1.5 text-xs text-slate-400">₹</span>
                        <input
                          type="number"
                          step="0.01"
                          min="0"
                          placeholder="0.00"
                          value={customSplits[m._id] || ''}
                          onChange={(e) => handleCustomAmountChange(m._id, e.target.value)}
                          className="w-full bg-dark/50 border border-white/10 rounded-lg py-1.5 pl-6 pr-2 text-sm text-right focus:outline-none focus:border-primary"
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </>
            )}
          </div>
        </div>

        {/* Fixed Submit Button */}
        <div className="fixed bottom-0 left-0 right-0 p-4 bg-gradient-to-t from-dark via-dark to-transparent max-w-md mx-auto">
          <button 
            type="submit" 
            disabled={loading || !title || !amount || (splitType === 'exact' && Math.abs(amountLeft) > 0.01)}
            className="btn btn-primary w-full py-4 text-lg shadow-[0_0_20px_rgba(99,102,241,0.3)] disabled:opacity-50 disabled:shadow-none"
          >
            {loading ? 'Saving...' : 'Save Expense'}
          </button>
        </div>
      </form>
    </div>
  );
};

export default AddExpense;
