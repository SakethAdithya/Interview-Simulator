import React, { useContext } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AuthContext } from '../context/AuthContext';
import { Mic2, LogOut, User as UserIcon, LayoutDashboard, Sparkles, LogIn } from 'lucide-react';

const Navbar = () => {
    const { user, logout } = useContext(AuthContext);
    const navigate = useNavigate();

    const handleLogout = () => {
        logout();
        navigate('/login');
    };

    return (
        <nav>
            <Link to="/" className="nav-brand hover-highlight" style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', padding: '0.4rem 0.8rem', borderRadius: '12px' }}>
                <div style={{ background: 'var(--gradient-primary)', padding: '0.4rem', borderRadius: '10px', display: 'flex' }}>
                    <Mic2 size={24} color="white" />
                </div>
                <span>SimulPrep</span>
            </Link>

            <div className="nav-links">
                {user ? (
                    <>
                        <Link to="/dashboard" className="nav-link" style={{ display: 'flex', alignItems: 'center', gap: '0.25rem' }}>
                            <LayoutDashboard size={18} /> Dashboard
                        </Link>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', marginLeft: '1rem', paddingLeft: '1rem', borderLeft: '1px solid var(--border-color)' }}>
                            <span style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', color: 'var(--text-primary)', fontSize: '0.9rem' }}>
                                <UserIcon size={16} />
                                {user.name}
                            </span>
                            <button
                                onClick={handleLogout}
                                style={{ background: 'none', border: 'none', color: 'var(--danger)', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '0.25rem' }}
                            >
                                <LogOut size={16} />
                                Logout
                            </button>
                        </div>
                    </>
                ) : (
                    <>
                        <Link to="/login" className="nav-link" style={{ display: 'flex', gap: '0.4rem' }}>
                            <LogIn size={18} /> Log In
                        </Link>
                        <Link to="/register" className="btn-primary" style={{ margin: 0, padding: '0.6rem 1.2rem', width: 'auto', borderRadius: '8px', fontSize: '0.95rem' }}>
                            <Sparkles size={18} /> Sign Up
                        </Link>
                    </>
                )}
            </div>
        </nav>
    );
};

export default Navbar;
