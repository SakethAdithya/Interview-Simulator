import React, { useContext, useEffect, useState } from 'react';
import { AuthContext } from '../context/AuthContext';
import { Link } from 'react-router-dom';
import axios from 'axios';
import { PlayCircle, History, TrendingUp, Target, AlertTriangle, BookOpen } from 'lucide-react';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip as RechartsTooltip, ResponsiveContainer, RadarChart, PolarGrid, PolarAngleAxis, Radar } from 'recharts';

const Dashboard = () => {
    const { user, token } = useContext(AuthContext);
    const [analytics, setAnalytics] = useState(null);
    const [interviews, setInterviews] = useState([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const fetchDashboardData = async () => {
            try {
                // Fetch Analytics Aggregation
                const analyticsRes = await axios.get('http://localhost:5000/api/analytics', {
                    headers: { Authorization: `Bearer ${token}` }
                });
                setAnalytics(analyticsRes.data);

                // Fetch Recent History list
                const historyRes = await axios.get('http://localhost:5000/api/interviews', {
                    headers: { Authorization: `Bearer ${token}` }
                });
                setInterviews(historyRes.data);
            } catch (error) {
                console.error('Failed to fetch dashboard data', error);
            } finally {
                setLoading(false);
            }
        };

        if (token) {
            fetchDashboardData();
        }
    }, [token]);

    if (loading) return <div style={{ textAlign: 'center', marginTop: '5rem', color: 'var(--text-secondary)' }}>Loading SaaS Analytics Engine...</div>;

    const hasData = analytics && analytics.progressData && analytics.progressData.length > 0;

    return (
        <div style={{ maxWidth: '1400px', margin: '0 auto', padding: '3rem 2rem' }}>
            <header style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '3rem', animation: 'slideUpFade 0.5s ease' }}>
                <div>
                    <h1 style={{ fontSize: '2.5rem', margin: '0 0 0.5rem 0' }} className="gradient-text">
                        Welcome back, {user?.name}
                    </h1>
                    <p style={{ color: 'var(--text-secondary)', fontSize: '1.1rem', margin: 0 }}>Track your SaaS interview readiness and weak areas.</p>
                </div>
                <Link to="/interview-setup" className="btn-primary" style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', background: 'var(--gradient-primary)' }}>
                    <PlayCircle size={20} /> New Interview
                </Link>
            </header>

            {!hasData && (
                <div className="glass-card" style={{ padding: '3rem', textAlign: 'center', marginBottom: '2rem' }}>
                    <Target size={48} color="var(--primary-accent)" style={{ marginBottom: '1rem', opacity: 0.8 }} />
                    <h2 style={{ fontSize: '1.5rem', marginBottom: '1rem' }}>No Interview Data Yet</h2>
                    <p style={{ color: 'var(--text-secondary)', marginBottom: '2rem' }}>Complete your first AI mock interview to unlock the Analytics Engine.</p>
                    <Link to="/interview-setup" className="btn-primary">Start First Interview →</Link>
                </div>
            )}

            {hasData && (
                <>
                    {/* Top Row: Readiness & Radar */}
                    <div style={{ display: 'flex', gap: '2rem', flexWrap: 'wrap', marginBottom: '2rem' }}>

                        {/* Global Readiness Score */}
                        <div className="glass-card zoom-in" style={{ flex: '1 1 300px', padding: '2rem', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', textAlign: 'center' }}>
                            <h3 style={{ fontSize: '1.2rem', marginBottom: '1rem', color: 'var(--text-secondary)' }}>Overall Global Readiness</h3>
                            <div style={{ position: 'relative', width: '200px', height: '200px', display: 'flex', alignItems: 'center', justifyContent: 'center', borderRadius: '50%', background: `conic-gradient(var(--success) ${analytics.readinessScore}%, rgba(255,255,255,0.05) 0)` }}>
                                <div style={{ position: 'absolute', width: '170px', height: '170px', background: 'rgba(15, 23, 42, 1)', borderRadius: '50%', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', boxShadow: 'inset 0 4px 10px rgba(0,0,0,0.5)' }}>
                                    <span style={{ fontSize: '3rem', fontWeight: 'bold', background: 'var(--gradient-primary)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>
                                        {analytics.readinessScore}%
                                    </span>
                                    <span style={{ color: 'var(--text-secondary)', fontSize: '0.8rem', textTransform: 'uppercase', letterSpacing: '1px' }}>Score</span>
                                </div>
                            </div>
                        </div>

                        {/* Skill Split Radar Chart */}
                        <div className="glass-card" style={{ flex: '1 1 400px', padding: '2rem' }}>
                            <h3 style={{ fontSize: '1.2rem', marginBottom: '1rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                                <Target color="var(--secondary-accent)" /> Performance Breakdown
                            </h3>
                            <div style={{ width: '100%', height: '280px' }}>
                                <ResponsiveContainer width="100%" height="100%">
                                    <RadarChart cx="50%" cy="50%" outerRadius="75%" data={analytics.radarData}>
                                        <PolarGrid stroke="rgba(255,255,255,0.1)" />
                                        <PolarAngleAxis dataKey="subject" tick={{ fill: 'var(--text-secondary)', fontSize: 13 }} />
                                        <Radar name="Score" dataKey="A" stroke="var(--secondary-accent)" fill="var(--secondary-accent)" fillOpacity={0.6} />
                                    </RadarChart>
                                </ResponsiveContainer>
                            </div>
                        </div>
                    </div>

                    {/* Middle Row: Progress Trending */}
                    <div className="glass-card" style={{ marginBottom: '2rem', padding: '2rem' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', marginBottom: '1.5rem' }}>
                            <TrendingUp size={24} color="var(--success)" />
                            <h2 style={{ fontSize: '1.3rem', margin: 0 }}>Historical Progress (Score out of 100)</h2>
                        </div>
                        <div style={{ height: '300px', width: '100%' }}>
                            <ResponsiveContainer width="100%" height="100%">
                                <LineChart data={analytics.progressData} margin={{ top: 5, right: 20, bottom: 5, left: 0 }}>
                                    <Line type="monotone" dataKey="score" stroke="#10b981" strokeWidth={4} dot={{ r: 6, fill: '#10b981' }} activeDot={{ r: 8 }} />
                                    <CartesianGrid stroke="rgba(255,255,255,0.05)" strokeDasharray="5 5" />
                                    <XAxis dataKey="name" stroke="#94a3b8" />
                                    <YAxis stroke="#94a3b8" domain={[0, 100]} />
                                    <RechartsTooltip
                                        contentStyle={{ backgroundColor: 'rgba(15, 23, 42, 0.95)', border: '1px solid #334155', borderRadius: '12px', boxShadow: '0 8px 30px rgba(0,0,0,0.5)' }}
                                        itemStyle={{ color: '#10b981', fontWeight: 'bold' }}
                                        labelStyle={{ color: '#f8fafc', marginBottom: '0.5rem' }}
                                    />
                                </LineChart>
                            </ResponsiveContainer>
                        </div>
                    </div>

                    {/* Bottom Row: AI Weak Areas & History */}
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(350px, 1fr))', gap: '2rem' }}>

                        {/* Weak Area Detection & Study Plan */}
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '2rem' }}>
                            <div className="glass-card" style={{ padding: '2rem', borderTop: '4px solid var(--danger)' }}>
                                <h3 style={{ fontSize: '1.2rem', marginBottom: '1.5rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                                    <AlertTriangle color="var(--danger)" /> Identified Weak Areas
                                </h3>
                                {analytics.weakAreas.length > 0 ? (
                                    <ul style={{ color: 'var(--text-secondary)', paddingLeft: '1.5rem', display: 'flex', flexDirection: 'column', gap: '0.8rem' }}>
                                        {analytics.weakAreas.map((w, i) => (
                                            <li key={i} style={{ lineHeight: 1.5 }}>
                                                Struggled with: <strong style={{ color: '#f8fafc' }}>{w}</strong>
                                            </li>
                                        ))}
                                    </ul>
                                ) : (
                                    <p style={{ color: 'var(--success)' }}>No major weak areas detected yet!</p>
                                )}
                            </div>

                            <div className="glass-card hover-highlight" style={{ padding: '2rem', background: 'rgba(99, 102, 241, 0.05)' }}>
                                <h3 style={{ fontSize: '1.2rem', marginBottom: '1.5rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                                    <BookOpen color="var(--primary-accent)" /> AI Personalized Study Plan
                                </h3>
                                <ul style={{ listStyle: 'none', padding: 0, margin: 0, display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                                    {analytics.studyPlan.map((step, i) => (
                                        <li key={i} style={{ display: 'flex', gap: '1rem', alignItems: 'flex-start' }}>
                                            <div style={{ background: 'var(--primary-accent)', color: 'white', width: '24px', height: '24px', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '0.8rem', fontWeight: 'bold', flexShrink: 0 }}>
                                                {i + 1}
                                            </div>
                                            <span style={{ color: 'var(--text-secondary)', lineHeight: 1.5 }}>{step}</span>
                                        </li>
                                    ))}
                                </ul>
                            </div>
                        </div>

                        {/* Recent History List */}
                        <div className="glass-card" style={{ padding: '2rem' }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', marginBottom: '1.5rem' }}>
                                <History size={24} color="#f59e0b" />
                                <h2 style={{ fontSize: '1.3rem', margin: 0 }}>Interview History Archives</h2>
                            </div>

                            <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                                {interviews.slice(0, 5).map((interview) => (
                                    <div key={interview._id} style={{ background: 'rgba(255,255,255,0.05)', padding: '1rem', borderRadius: '12px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', transition: 'all 0.3s' }} className="hover-highlight">
                                        <div>
                                            <div style={{ fontWeight: 600, fontSize: '1.1rem', color: '#f8fafc', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                                                {interview.role}
                                                {interview.mode === 'HR' && <span style={{ fontSize: '0.7rem', padding: '0.2rem 0.5rem', background: 'rgba(59, 130, 246, 0.2)', color: '#60a5fa', borderRadius: '8px' }}>HR</span>}
                                            </div>
                                            <div style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', marginTop: '0.4rem' }}>
                                                {new Date(interview.createdAt).toLocaleDateString()}
                                            </div>
                                        </div>
                                        <Link to={`/feedback/${interview._id}`} className="btn-primary" style={{ padding: '0.5rem 1rem', fontSize: '0.9rem', background: 'rgba(255,255,255,0.1)' }}>
                                            Report →
                                        </Link>
                                    </div>
                                ))}
                            </div>
                        </div>

                    </div>
                </>
            )}
        </div>
    );
};

export default Dashboard;
