import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import Login from '../pages/Login.jsx';
import Dashboard from '../pages/Dashboard.jsx';
import GroupDetails from '../pages/GroupDetails.jsx';
import AddExpense from '../pages/AddExpense.jsx';
import Settlement from '../pages/Settlement.jsx';
import Friends from '../pages/Friends.jsx';
import Activity from '../pages/Activity.jsx';
import Profile from '../pages/Profile.jsx';

// Mock simple authentication wrapper
const PrivateRoute = ({ children }) => {
  const user = localStorage.getItem('splitease_user');
  return user ? children : <Navigate to="/login" />;
};

const AppRoutes = () => {
  return (
    <Router>
      <div className="app-container">
        <Routes>
          <Route path="/login" element={<Login />} />
          {/* Protected Routes */}
          <Route path="/" element={<PrivateRoute><Dashboard /></PrivateRoute>} />
          <Route path="/friends" element={<PrivateRoute><Friends /></PrivateRoute>} />
          <Route path="/activity" element={<PrivateRoute><Activity /></PrivateRoute>} />
          <Route path="/profile" element={<PrivateRoute><Profile /></PrivateRoute>} />
          <Route path="/groups/:id" element={<PrivateRoute><GroupDetails /></PrivateRoute>} />
          <Route path="/groups/:id/add-expense" element={<PrivateRoute><AddExpense /></PrivateRoute>} />
          <Route path="/groups/:id/settle" element={<PrivateRoute><Settlement /></PrivateRoute>} />
          <Route path="*" element={<Navigate to="/" />} />
        </Routes>
      </div>
    </Router>
  );
};

export default AppRoutes;
