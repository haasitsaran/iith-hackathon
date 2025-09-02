import React from 'react';
import { useState, useEffect, useRef } from 'react';
import axios from 'axios';

function Dashboard({ user, onLogout }) {
    const timeoutId = useRef(null);
    const INACTIVITY_TIMEOUT = 60 * 1000; // 10 minutes

    // --- New State for Transaction Form ---
    const [amount, setAmount] = useState('');
    const [recipient, setRecipient] = useState('');
    const [message, setMessage] = useState({ text: '', type: '' });

    const resetTimer = () => {
        if (timeoutId.current) clearTimeout(timeoutId.current);
        timeoutId.current = setTimeout(onLogout, INACTIVITY_TIMEOUT);
    };

    useEffect(() => {
        const events = ['mousemove', 'keydown', 'mousedown', 'touchstart'];
        resetTimer();
        events.forEach(event => window.addEventListener(event, resetTimer));
        return () => {
            if (timeoutId.current) clearTimeout(timeoutId.current);
            events.forEach(event => window.removeEventListener(event, resetTimer));
        };
    }, [onLogout]);

    const handleTransaction = async (e) => {
        e.preventDefault();
        setMessage({ text: '', type: '' }); // Clear previous messages

        const token = localStorage.getItem('token');
        if (!token) {
            onLogout(); // Logout if token is missing
            return;
        }

        try {
            const response = await axios.post(
                'http://127.0.0.1:8000/transactions/analyze',
                { amount: parseFloat(amount), recipient },
                { headers: { Authorization: `Bearer ${token}` } }
            );
            setMessage({ text: response.data.message, type: 'success' });
            setAmount('');
            setRecipient('');
        } catch (error) {
            setMessage({
                text: error.response?.data?.detail || 'Transaction failed.',
                type: 'error'
            });
        }
    };

    return (
        <div className="bg-white p-8 rounded-lg shadow-lg text-center w-full max-w-md">
            {/* User Welcome Section */}
            <div className="flex justify-between items-center border-b pb-4 mb-4">
                <div>
                    <h2 className="text-2xl font-bold text-gray-800">Dashboard</h2>
                    {user && user.username ? (
                        <p className="text-md text-gray-600">
                            Welcome, <span className="font-semibold text-blue-600">{user.username}</span>!
                        </p>
                    ) : (
                        <p className="text-md text-gray-500">Loading...</p>
                    )}
                </div>
                <button
                    onClick={onLogout}
                    className="bg-red-500 text-white py-2 px-4 rounded-lg hover:bg-red-600 transition"
                >
                    Logout
                </button>
            </div>
            
            {/* New Transaction Form Section */}
            <div className="mt-6 text-left">
                <h3 className="text-xl font-semibold text-gray-700 mb-4 text-center">Make a Transaction</h3>
                <form onSubmit={handleTransaction}>
                    <div className="mb-4">
                         <input
                            type="text"
                            placeholder="Recipient Account"
                            value={recipient}
                            onChange={(e) => setRecipient(e.target.value)}
                            className="w-full px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                            required
                        />
                    </div>
                    <div className="mb-4">
                        <input
                            type="number"
                            placeholder="Amount"
                            step="0.01"
                            value={amount}
                            onChange={(e) => setAmount(e.target.value)}
                            className="w-full px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                            required
                        />
                    </div>
                    <button type="submit" className="w-full bg-green-500 text-white py-2 rounded-lg hover:bg-green-600 transition">
                        Submit Transaction
                    </button>
                </form>
                 {message.text && (
                    <p className={`mt-4 p-3 rounded-lg text-center ${
                        message.type === 'success' 
                            ? 'bg-green-100 text-green-700' 
                            : 'bg-red-100 text-red-700'
                    }`}>
                        {message.text}
                    </p>
                )}
            </div>
        </div>
    );
}

export default Dashboard;

