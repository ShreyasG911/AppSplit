import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import { Activity as ActivityIcon, Receipt, DollarSign } from 'lucide-react';
import BottomNav from '../components/BottomNav';
import { API_URL } from '../config/api';

const Activity = () => {
  const navigate = useNavigate();
  const user = JSON.parse(localStorage.getItem('splitease_user') || '{}');

  const [activities, setActivities] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user.token) {
      navigate('/login');
      return;
    }

    const fetchActivityData = async () => {
      try {
        const { data: groupsData } = await axios.get(`${API_URL}/groups`, {
          headers: { Authorization: `Bearer ${user.token}` }
        });

        let allActivities = [];

        // Aggregate expenses and settlements across all groups
        await Promise.all(groupsData.map(async (group) => {
          // Note: In an MVP without a unified endpoint, we fetch expenses for each group.
          // Since we don't have a direct /api/settlements/group/:id endpoint natively exposed without modifying backend,
          // we'll just stick to Expenses for the activity feed for now to keep it lightweight.
          const { data: expenses } = await axios.get(`${API_URL}/expenses/group/${group._id}`, {
            headers: { Authorization: `Bearer ${user.token}` }
          });
          
          const groupActivities = expenses.map(exp => ({
            ...exp,
            groupName: group.name,
            type: 'expense'
          }));
          
          allActivities = [...allActivities, ...groupActivities];
        }));

        // Sort by date descending
        allActivities.sort((a, b) => new Date(b.date) - new Date(a.date));
        setActivities(allActivities);

      } catch (error) {
        console.error('Error fetching activity data', error);
      } finally {
        setLoading(false);
      }
    };

    fetchActivityData();
  }, [user, navigate]);

  return (
    <div className="max-w-md mx-auto min-h-screen bg-dark animate-fade-in relative pb-24">
      <div className="px-6 py-8">
        <h2 className="text-2xl font-bold text-white mb-6 tracking-tight">Recent Activity</h2>
        
        {loading ? (
          <div className="animate-pulse space-y-3">
            {[1,2,3,4].map(i => <div key={i} className="h-20 bg-surface rounded-xl"></div>)}
          </div>
        ) : activities.length === 0 ? (
          <div className="card text-center py-10 border-dashed">
            <ActivityIcon size={32} className="mx-auto text-slate-500 mb-3" />
            <p className="text-slate-400 text-sm">No activity found. Go add some expenses!</p>
          </div>
        ) : (
          <div className="space-y-4 relative">
            {/* Timeline line */}
            <div className="absolute left-6 top-2 bottom-0 w-px bg-white/10 z-0"></div>
            
            {activities.map((act) => (
              <div key={act._id} className="relative z-10 flex gap-4">
                <div className="w-12 h-12 rounded-full bg-surface border border-white/10 flex items-center justify-center shrink-0 shadow-lg">
                  <Receipt size={18} className="text-primary" />
                </div>
                <div className="bg-surface rounded-xl p-4 border border-white/5 flex-1 shadow-md">
                  <div className="flex justify-between items-start mb-1">
                    <h4 className="font-medium text-slate-100">{act.title}</h4>
                    <p className="font-bold text-primary">₹{act.amount.toFixed(2)}</p>
                  </div>
                  <div className="flex justify-between items-end mt-2">
                    <div>
                      <p className="text-xs text-slate-400">Paid by <span className="text-slate-200">{act.paidBy.name === user.name ? 'You' : act.paidBy.name}</span></p>
                      <p className="text-[10px] text-primary-light mt-0.5">{act.groupName}</p>
                    </div>
                    <p className="text-[10px] text-slate-500">{new Date(act.date).toLocaleDateString()}</p>
                  </div>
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

export default Activity;
