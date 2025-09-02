import React, { useState, useEffect } from 'react';
import axios from 'axios';
// Corrected import paths to be explicit
import Login from './components/Login.jsx'; 
import Register from './components/Register.jsx';
import Dashboard from './components/Dashboard.jsx';

function App() {
    const [token, setToken] = useState(localStorage.getItem('token'));
    const [user, setUser] = useState(null);
    const [currentView, setCurrentView] = useState('login'); // 'login' or 'register'

    useEffect(() => {
        const fetchUser = async () => {
            if (token) {
                try {
                    // This is a placeholder for user data since we don't have a /me endpoint yet
                    setUser({ username: 'Authenticated User' }); 
                } catch (error) {
                    handleLogout();
                }
            }
        };
        fetchUser();
    }, [token]);

    const handleLogin = (newToken) => {
        localStorage.setItem('token', newToken);
        setToken(newToken);
    };

    const handleLogout = () => {
        localStorage.removeItem('token');
        setToken(null);
        setUser(null);
        setCurrentView('login');
    };

    const switchView = (view) => {
        setCurrentView(view);
    };

    return (
        <div className="flex items-center justify-center min-h-screen bg-gray-100">
            {!token ? (
                <div>
                    {currentView === 'login' ? (
                        <Login onLogin={handleLogin} onSwitchView={() => switchView('register')} />
                    ) : (
                        <Register onSwitchView={() => switchView('login')} />
                    )}
                </div>
            ) : (
                <Dashboard user={user} onLogout={handleLogout} />
            )}
        </div>
    );
}

export default App;

