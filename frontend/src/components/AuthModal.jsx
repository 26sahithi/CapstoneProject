import React, { useState } from 'react';
import axios from 'axios';
import useStore from '../store/useStore';
import { UserPlus, LogIn, Lock, User as UserIcon } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

export const AuthModal = () => {
  const [isLogin, setIsLogin] = useState(true);
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  
  const login = useStore(state => state.login);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!username || !password) {
      setError("Please fill all fields.");
      return;
    }
    
    setLoading(true);
    setError('');
    
    try {
      const endpoint = isLogin ? '/api/auth/login' : '/api/auth/register';
      const response = await axios.post(`http://localhost:5000${endpoint}`, { username, password });
      
      login(response.data.token, response.data.username);
    } catch (err) {
      setError(err.response?.data?.error || "Authentication failed. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-overlay">
      <motion.div 
        className="auth-box glass-panel"
        initial={{ scale: 0.8, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        exit={{ scale: 0.8, opacity: 0 }}
        transition={{ type: "spring", bounce: 0.5 }}
      >
        <div style={{ textAlign: 'center', marginBottom: '32px' }}>
             <h2 style={{ fontSize: '2rem', fontWeight: 800, color: 'var(--primary)', marginBottom: '8px' }}>
                 {isLogin ? 'Welcome Back!' : 'Join Us Today'}
             </h2>
             <p style={{ color: 'var(--text-muted)' }}>
                 {isLogin ? 'Sign in to sync your AI history.' : 'Create an account to save your dashboard preferences securely.'}
             </p>
        </div>

        {error && (
            <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} className="auth-error">
                {error}
            </motion.div>
        )}

        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
            <div className="input-group">
                <UserIcon className="input-icon" size={20} />
                <input 
                  type="text" 
                  placeholder="Username" 
                  className="input-field with-icon"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                />
            </div>
            
            <div className="input-group">
                <Lock className="input-icon" size={20} />
                <input 
                  type="password" 
                  placeholder="Password" 
                  className="input-field with-icon"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                />
            </div>
            
            <button type="submit" className="btn-primary auth-submit" disabled={loading} style={{ height: '56px', fontSize: '1.1rem', marginTop: '12px' }}>
                {loading ? <div className="spinner"></div> : (
                   <>
                      {isLogin ? <LogIn size={20} /> : <UserPlus size={20} />}
                      {isLogin ? 'Sign In' : 'Create Account'}
                   </>
                )}
            </button>
        </form>

        <div style={{ textAlign: 'center', marginTop: '24px' }}>
            <button 
                type="button"
                className="auth-toggle-link"
                onClick={() => { setIsLogin(!isLogin); setError(''); setUsername(''); setPassword(''); }}
            >
                {isLogin ? "Don't have an account? Sign up." : "Already have an account? Sign in."}
            </button>
        </div>
      </motion.div>
    </div>
  );
};
