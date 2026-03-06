import React, { useState, useEffect, useContext } from 'react';
import { useParams, Link } from 'react-router-dom';
import axios from 'axios';
import { AuthContext } from '../context/AuthContext';
import html2pdf from 'html2pdf.js';
import { Download, Home } from 'lucide-react';

const FeedbackReport = () => {
    const { id } = useParams();
    const { token } = useContext(AuthContext);
    const [interview, setInterview] = useState(null);
    const [isLoading, setIsLoading] = useState(true);

    useEffect(() => {
        const fetchResults = async () => {
            try {
                const res = await axios.get(`http://localhost:5000/api/interviews/${id}`, {
                    headers: { Authorization: `Bearer ${token}` }
                });
                setInterview(res.data);
            } catch (err) {
                console.error('Error fetching interview results', err);
            } finally {
                setIsLoading(false);
            }
        };

        fetchResults();
    }, [id, token]);

    if (isLoading) return <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '100vh' }}>Loading Report...</div>;
    if (!interview) return <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '100vh' }}>Report Not Found.</div>;

    const totalScore = interview.questions.reduce((acc, q) => acc + (q.score || 0), 0);
    const avgScore = (totalScore / interview.questions.length).toFixed(1);

    const handleExportPDF = () => {
        const element = document.getElementById('report-container');
        const opt = {
            margin: 10,
            filename: `${interview.role.replace(/\s+/g, '_')}_Mock_Interview_Report.pdf`,
            image: { type: 'jpeg', quality: 0.98 },
            html2canvas: { scale: 2, useCORS: true },
            jsPDF: { unit: 'mm', format: 'a4', orientation: 'portrait' }
        };
        html2pdf().set(opt).from(element).save();
    };

    return (
        <div style={{ maxWidth: '900px', margin: '0 auto', padding: '3rem 2rem' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '1rem' }}>
                <Link to="/" className="btn-primary" style={{ background: 'rgba(255,255,255,0.1)', display: 'flex', alignItems: 'center', gap: '0.5rem', padding: '0.8rem 1.5rem', borderRadius: '8px', color: '#f8fafc', textDecoration: 'none' }}>
                    <Home size={18} /> Back to Home
                </Link>
                <button
                    onClick={handleExportPDF}
                    className="btn-primary"
                    style={{ background: 'var(--gradient-primary)', display: 'flex', alignItems: 'center', gap: '0.5rem', padding: '0.8rem 1.5rem', borderRadius: '8px' }}
                >
                    <Download size={18} /> Export as PDF
                </button>
            </div>

            <div id="report-container" style={{ background: '#0f172a', padding: '2rem', borderRadius: '16px' }}>
                <header style={{ marginBottom: '3rem', textAlign: 'center', animation: 'slideUpFade 0.5s ease' }}>
                    <h1 style={{ fontSize: '2.5rem', marginBottom: '0.5rem' }} className="gradient-text">
                        Performance Report
                    </h1>
                    <p style={{ color: 'var(--text-secondary)', fontSize: '1.2rem', background: 'rgba(255,255,255,0.05)', display: 'inline-block', padding: '0.4rem 1.2rem', borderRadius: '20px', border: '1px solid rgba(255,255,255,0.1)' }}>
                        {interview.role} ({interview.experienceLevel})
                    </p>
                </header>

                <div className="glass-card zoom-in" style={{ marginBottom: '3rem', textAlign: 'center', background: 'rgba(16, 185, 129, 0.1)', borderColor: 'rgba(16, 185, 129, 0.3)', padding: '2rem' }}>
                    <h2 style={{ fontSize: '2rem', color: 'var(--text-primary)', margin: 0 }}>
                        Overall AI Score: <span style={{ color: 'var(--success)', fontWeight: 'bold' }}>{avgScore} / 10</span>
                    </h2>
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: '2rem' }}>
                    {interview.questions.map((q, index) => {
                        const isFollowUp = q.category === 'Follow-up';

                        return (
                            <div key={q._id} className="glass-card hover-highlight" style={{ padding: '2.5rem', marginLeft: isFollowUp ? '3rem' : '0', borderLeft: isFollowUp ? '4px solid var(--warning)' : 'none', animationDelay: `${index * 0.1}s` }}>
                                {isFollowUp && (
                                    <div style={{ fontSize: '0.8rem', color: 'var(--warning)', background: 'rgba(245, 158, 11, 0.1)', padding: '0.3rem 0.8rem', borderRadius: '12px', display: 'inline-block', marginBottom: '1rem', fontWeight: 'bold' }}>
                                        Dynamic Follow-Up
                                    </div>
                                )}

                                <h3 style={{ fontSize: '1.3rem', marginBottom: '1.5rem', borderBottom: '1px solid rgba(255,255,255,0.1)', paddingBottom: '1rem', color: '#f8fafc', display: 'flex', gap: '1rem' }}>
                                    <span style={{ color: 'var(--primary-accent)' }}>Q{index + 1}:</span> {q.questionText}
                                </h3>

                                <div style={{ marginBottom: '2rem' }}>
                                    <h4 style={{ color: 'var(--text-secondary)', fontSize: '0.85rem', textTransform: 'uppercase', letterSpacing: '1.5px', marginBottom: '0.8rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                                        <div style={{ width: '6px', height: '6px', borderRadius: '50%', background: 'var(--text-secondary)' }}></div> Your Answer (Transcribed)
                                    </h4>
                                    <p style={{ lineHeight: 1.7, background: 'rgba(0,0,0,0.3)', padding: '1.25rem', borderRadius: '12px', fontStyle: 'italic', borderLeft: '3px solid var(--text-secondary)' }}>
                                        "{q.userAnswerTranscript || 'No answer provided.'}"
                                    </p>
                                </div>

                                <div style={{ display: 'flex', gap: '2rem', flexWrap: 'wrap' }}>
                                    <div style={{ flex: '1 1 100%' }}>
                                        <h4 style={{ color: 'var(--secondary-accent)', fontSize: '0.85rem', textTransform: 'uppercase', letterSpacing: '1.5px', marginBottom: '0.8rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                                            <div style={{ width: '6px', height: '6px', borderRadius: '50%', background: 'var(--secondary-accent)' }}></div> AI Feedback
                                        </h4>
                                        <p style={{ lineHeight: 1.7, background: 'rgba(168, 85, 247, 0.05)', padding: '1.25rem', borderRadius: '12px', borderLeft: '3px solid var(--secondary-accent)' }}>{q.aiFeedbackText || 'Pending feedback...'}</p>
                                    </div>

                                    <div style={{ display: 'flex', gap: '2rem', marginTop: '1rem', background: 'rgba(0,0,0,0.2)', padding: '1.5rem', borderRadius: '12px', width: '100%', flexWrap: 'wrap', justifyContent: 'space-between' }}>
                                        <div style={{ textAlign: 'center', flex: '1 1 auto' }}>
                                            <h4 style={{ color: 'var(--text-secondary)', fontSize: '0.8rem', textTransform: 'uppercase', letterSpacing: '1px', marginBottom: '0.5rem' }}>Technical Accuracy</h4>
                                            <span style={{ fontSize: '1.8rem', fontWeight: 'bold', color: 'var(--success)', filter: 'drop-shadow(0 0 8px rgba(16,185,129,0.3))' }}>{q.score || 0}<span style={{ fontSize: '1rem', color: 'var(--text-secondary)' }}>/10</span></span>
                                        </div>
                                        <div style={{ width: '1px', background: 'rgba(255,255,255,0.1)' }}></div>
                                        <div style={{ textAlign: 'center', flex: '1 1 auto' }}>
                                            <h4 style={{ color: 'var(--text-secondary)', fontSize: '0.8rem', textTransform: 'uppercase', letterSpacing: '1px', marginBottom: '0.5rem' }}>Structure (STAR)</h4>
                                            <span style={{ fontSize: '1.8rem', fontWeight: 'bold', color: 'var(--warning)', filter: 'drop-shadow(0 0 8px rgba(245, 158, 11, 0.3))' }}>{q.structureScore || 0}<span style={{ fontSize: '1rem', color: 'var(--text-secondary)' }}>/10</span></span>
                                        </div>
                                        <div style={{ width: '1px', background: 'rgba(255,255,255,0.1)' }}></div>
                                        <div style={{ textAlign: 'center', flex: '1 1 auto' }}>
                                            <h4 style={{ color: 'var(--text-secondary)', fontSize: '0.8rem', textTransform: 'uppercase', letterSpacing: '1px', marginBottom: '0.5rem' }}>Confidence (Pace)</h4>
                                            <span style={{ fontSize: '1.8rem', fontWeight: 'bold', color: '#60a5fa', filter: 'drop-shadow(0 0 8px rgba(96,165,250,0.3))' }}>{q.confidenceScore || 0}<span style={{ fontSize: '1rem', color: 'var(--text-secondary)' }}>/10</span></span>
                                        </div>
                                        <div style={{ width: '1px', background: 'rgba(255,255,255,0.1)' }}></div>
                                        <div style={{ textAlign: 'center', flex: '1 1 auto' }}>
                                            <h4 style={{ color: 'var(--text-secondary)', fontSize: '0.8rem', textTransform: 'uppercase', letterSpacing: '1px', marginBottom: '0.5rem' }}>Filler Words</h4>
                                            <span style={{ fontSize: '1.8rem', fontWeight: 'bold', color: q.fillerWordsDetected > 5 ? 'var(--danger)' : '#a78bfa' }}>{q.fillerWordsDetected || 0}</span>
                                        </div>
                                        <div style={{ width: '1px', background: 'rgba(255,255,255,0.1)' }}></div>
                                        <div style={{ textAlign: 'center', flex: '1 1 auto' }}>
                                            <h4 style={{ color: 'var(--text-secondary)', fontSize: '0.8rem', textTransform: 'uppercase', letterSpacing: '1px', marginBottom: '0.5rem' }}>Speed (WPM)</h4>
                                            <span style={{ fontSize: '1.8rem', fontWeight: 'bold', color: '#f8fafc' }}>{q.speakingSpeedWPM || 0}</span>
                                        </div>
                                    </div>
                                </div>

                            </div>
                        );
                    })}
                </div>
            </div>

            <div style={{ marginTop: '3rem', display: 'flex', justifyContent: 'center', gap: '1.5rem' }}>
                <Link to="/" className="btn-primary" style={{ background: 'rgba(255,255,255,0.1)', display: 'inline-block', textDecoration: 'none', padding: '1rem 3rem' }}>
                    Go to Home
                </Link>
                <Link to="/dashboard" className="btn-primary" style={{ background: 'var(--gradient-primary)', display: 'inline-block', textDecoration: 'none', padding: '1rem 3rem' }}>
                    Go to Dashboard
                </Link>
            </div>

        </div>
    );
};

export default FeedbackReport;
