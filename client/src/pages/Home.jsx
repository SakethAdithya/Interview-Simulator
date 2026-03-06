import React, { useContext } from 'react';
import { Link } from 'react-router-dom';
import { AuthContext } from '../context/AuthContext';
import { UploadCloud, Mic, TrendingUp, Sparkles, ChevronRight } from 'lucide-react';

const Home = () => {
    const { user } = useContext(AuthContext);

    const features = [
        {
            icon: <UploadCloud size={32} color="var(--primary-accent)" />,
            title: "Resume Intelligence Engine",
            description: "Upload your resume for deep AI extraction, dynamic skill scoring, exact Job Description match percentage, and targeted question prediction.",
            bg: "rgba(99, 102, 241, 0.15)",
            path: "/interview-setup"
        },
        {
            icon: <Mic size={32} color="var(--secondary-accent)" />,
            title: "Adaptive Simulation Engine",
            description: "Engage in real-time voice-driven mock interviews featuring dynamic follow-up questions, stress testing scenarios, and instant STAR method evaluations.",
            bg: "rgba(168, 85, 247, 0.15)",
            path: "/interview-setup"
        },
        {
            icon: <TrendingUp size={32} color="var(--success)" />,
            title: "SaaS Analytics Engine",
            description: "Track your global readiness score, visualize multi-category skill radar charts, and receive highly tailored AI study plans based on identified weak areas.",
            bg: "rgba(16, 185, 129, 0.15)",
            path: "/dashboard"
        }
    ];

    return (
        <div style={{ maxWidth: '1200px', margin: '0 auto', padding: '4rem 2rem' }}>
            {/* Hero Section */}
            <header style={{ textAlign: 'center', marginBottom: '6rem', animation: 'slideUpFade 0.6s ease' }}>
                <div style={{ display: 'inline-flex', alignItems: 'center', gap: '0.5rem', background: 'rgba(99, 102, 241, 0.15)', padding: '0.5rem 1rem', borderRadius: '30px', color: 'var(--primary-accent)', fontWeight: 600, fontSize: '0.9rem', marginBottom: '2rem', border: '1px solid rgba(99, 102, 241, 0.3)' }}>
                    <Sparkles size={16} /> The Ultimate AI Interview Coach
                </div>

                <h1 style={{ fontSize: '3.5rem', marginBottom: '1.5rem', lineHeight: '1.2' }} className="gradient-text">
                    Master Your Next Interview <br /> With AI Precision
                </h1>

                <p style={{ color: 'var(--text-secondary)', fontSize: '1.25rem', maxWidth: '700px', margin: '0 auto 3rem auto', lineHeight: '1.6' }}>
                    Simulate real-world technical interviews tailored exactly to your resume. Get instant feedback on your answers and track your growth.
                </p>

                {user ? (
                    <Link to="/dashboard" className="btn-primary" style={{ display: 'inline-flex', padding: '1rem 2.5rem', width: 'auto', fontSize: '1.1rem', borderRadius: '30px' }}>
                        Go to Dashboard <ChevronRight size={20} />
                    </Link>
                ) : (
                    <div style={{ display: 'flex', gap: '1rem', justifyContent: 'center' }}>
                        <Link to="/register" className="btn-primary" style={{ display: 'inline-flex', padding: '1rem 2.5rem', width: 'auto', fontSize: '1.1rem', borderRadius: '30px' }}>
                            Start Practicing Free <ChevronRight size={20} />
                        </Link>
                        <Link to="/login" className="glass-card" style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center', padding: '1rem 2.5rem', width: 'auto', fontSize: '1.1rem', borderRadius: '30px', color: 'var(--text-primary)', textDecoration: 'none', background: 'rgba(255,255,255,0.05)', animation: 'none' }}>
                            Log In
                        </Link>
                    </div>
                )}
            </header>

            {/* Features Section */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: '2rem' }}>
                {features.map((feature, index) => (
                    <Link to={feature.path} key={index} className="glass-card hover-highlight" style={{ padding: '2.5rem', display: 'flex', flexDirection: 'column', animationDelay: `${0.2 * (index + 1)}s`, textDecoration: 'none', color: 'inherit' }}>
                        <div style={{ background: feature.bg, padding: '1rem', borderRadius: '16px', display: 'inline-block', alignSelf: 'flex-start', marginBottom: '1.5rem', boxShadow: '0 4px 12px rgba(0,0,0,0.2)' }}>
                            {feature.icon}
                        </div>
                        <h3 style={{ fontSize: '1.4rem', color: '#f8fafc', marginBottom: '1rem', fontWeight: 600 }}>
                            {feature.title}
                        </h3>
                        <p style={{ color: 'var(--text-secondary)', lineHeight: '1.7', fontSize: '1.05rem', margin: 0, flex: 1 }}>
                            {feature.description}
                        </p>
                        <div style={{ marginTop: '1.5rem', color: 'var(--primary-accent)', fontWeight: 600, display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                            Try it now <ChevronRight size={18} />
                        </div>
                    </Link>
                ))}
            </div>

            {/* Stats / Trust Banner */}
            <div className="glass-card zoom-in" style={{ marginTop: '6rem', padding: '3rem', textAlign: 'center', background: 'linear-gradient(135deg, rgba(99, 102, 241, 0.1), rgba(168, 85, 247, 0.1))', border: '1px solid rgba(168, 85, 247, 0.2)' }}>
                <h2 style={{ fontSize: '2rem', marginBottom: '2rem' }} className="gradient-text">Ready to ace your behavioral and technical rounds?</h2>
                <div style={{ display: 'flex', justifyContent: 'center', gap: '4rem', flexWrap: 'wrap' }}>
                    <div>
                        <div style={{ fontSize: '2.5rem', fontWeight: 'bold', color: 'var(--primary-accent)' }}>100%</div>
                        <div style={{ color: 'var(--text-secondary)' }}>Automated</div>
                    </div>
                    <div>
                        <div style={{ fontSize: '2.5rem', fontWeight: 'bold', color: 'var(--secondary-accent)' }}>Real-time</div>
                        <div style={{ color: 'var(--text-secondary)' }}>Voice Interviews</div>
                    </div>
                    <div>
                        <div style={{ fontSize: '2.5rem', fontWeight: 'bold', color: 'var(--success)' }}>Unlimited</div>
                        <div style={{ color: 'var(--text-secondary)' }}>Practice Sessions</div>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default Home;
