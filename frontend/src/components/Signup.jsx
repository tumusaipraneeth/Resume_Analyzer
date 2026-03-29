// src/components/Signup.jsx
import React, { useState } from 'react';
import axios from 'axios';
import { useNavigate, Link } from 'react-router-dom';

export default function Signup() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const navigate = useNavigate();

  const handleSignup = async (e) => {
    e.preventDefault();
    try {
      // Send the request to your Node.js backend
      await axios.post('http://localhost:5000/api/signup', { email, password });
      
      // If successful, redirect the user to the login page
      navigate('/login');
    } catch (err) {
      setError(err.response?.data?.msg || 'Signup failed. Please try again.');
    }
  };

  return (
    <div className="flex items-center justify-center min-h-screen bg-gray-100">
      <form onSubmit={handleSignup} className="p-8 bg-white rounded shadow-md w-96">
        <h2 className="text-2xl font-bold mb-6 text-center">Sign Up</h2>
        
        {/* Display error message if there is one */}
        {error && <p className="text-red-500 mb-4 text-sm text-center">{error}</p>}
        
        <input 
          type="email" 
          placeholder="Email" 
          required
          className="w-full p-2 mb-4 border rounded"
          onChange={e => setEmail(e.target.value)}
        />
        <input 
          type="password" 
          placeholder="Password" 
          required
          className="w-full p-2 mb-6 border rounded"
          onChange={e => setPassword(e.target.value)}
        />
        
        <button type="submit" className="w-full bg-green-600 hover:bg-green-700 text-white p-2 rounded font-bold transition-colors">
          Create Account
        </button>
        
        <p className="mt-4 text-sm text-center">
          Already have an account? <Link to="/login" className="text-blue-600 hover:underline">Log in</Link>
        </p>
      </form>
    </div>
  );
}