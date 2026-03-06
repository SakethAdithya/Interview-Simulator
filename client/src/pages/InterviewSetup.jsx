import React, { useState, useContext } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import { AuthContext } from '../context/AuthContext';
import { Briefcase, BarChart, UploadCloud, ChevronRight } from 'lucide-react';

const InterviewSetup = () => {
    const [role, setRole] = useState('');
    const [experienceLevel, setExperienceLevel] = useState('Junior');
    const [interviewMode, setInterviewMode] = useState('Technical'); // Technical or HR
    const [stressMode, setStressMode] = useState(false);
    const [file, setFile] = useState(null);
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState('');

    const { token } = useContext(AuthContext);
    const navigate = useNavigate();

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError('');
        setIsLoading(true);

        try {
            let res;
            if (file) {
                const formData = new FormData();
                formData.append('resume', file); // Just the file

                // 1. Send Resume to Parsing Engine
                res = await axios.post(
                    'http://localhost:5000/api/resume/parse',
                    formData,
                    { headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'multipart/form-data' } }
                );

                // Temporarily store Role/Exp for the next step so the Diagnostic dashboard can use them when creating the interview
                localStorage.setItem('tempRole', role);
                localStorage.setItem('tempExperience', experienceLevel);
                localStorage.setItem('tempMode', interviewMode);
                localStorage.setItem('tempStress', stressMode);

                // 2. Redirect to Intelligence Dashboard
                navigate(`/diagnostic/${res.data.profile._id}`);
            } else {
                // Legacy flow without resume (skip Diagnostic)
                res = await axios.post(
                    'http://localhost:5000/api/interviews/setup',
                    { role, experienceLevel, mode: interviewMode, stressSimulation: stressMode },
                    { headers: { Authorization: `Bearer ${token}` } }
                );
                navigate(`/interview/${res.data.interview._id}`);
            }
        } catch (err) {
            console.error(err);
            setError(err.response?.data?.error || 'Failed to setup interview. Ensure the backend has an OPENAI_API_KEY.');
        } finally {
            setIsLoading(false);
        }
    };

    return (
        <div className="auth-container">
            <div className="glass-card" style={{ maxWidth: '600px', animation: 'slideUpFade 0.5s ease' }}>
                <div style={{ display: 'flex', justifyContent: 'center', marginBottom: '1.5rem' }}>
                    <div style={{ background: 'rgba(99, 102, 241, 0.15)', padding: '1rem', borderRadius: '50%' }}>
                        <Briefcase size={36} color="var(--primary-accent)" />
                    </div>
                </div>
                <h2 className="text-center mb-6 gradient-text" style={{ fontSize: '2rem' }}>Setup Your Interview</h2>
                <p className="text-center mb-6" style={{ color: 'var(--text-secondary)' }}>
                    Tell us about the role you are applying for, and our AI will generate targeted questions to test your skills.
                </p>

                {error && <div style={{ color: 'var(--danger)', marginBottom: '1.5rem', textAlign: 'center', background: 'rgba(239, 68, 68, 0.1)', padding: '1rem', borderRadius: '8px' }}>{error}</div>}

                <form onSubmit={handleSubmit}>
                    <div className="form-group">
                        <label>Target Role / Job Title</label>
                        <div style={{ position: 'relative' }}>
                            <Briefcase size={18} style={{ position: 'absolute', left: '1rem', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-secondary)' }} />
                            <input
                                type="text"
                                className="form-input"
                                value={role}
                                onChange={(e) => setRole(e.target.value)}
                                required
                                placeholder="e.g. Frontend Engineer, Product Manager"
                                style={{ paddingLeft: '2.8rem' }}
                            />
                        </div>
                    </div>

                    <div className="form-group">
                        <label>Experience Level</label>
                        <div style={{ position: 'relative' }}>
                            <BarChart size={18} style={{ position: 'absolute', left: '1rem', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-secondary)', zIndex: 1 }} />
                            <select
                                className="form-input"
                                value={experienceLevel}
                                onChange={(e) => setExperienceLevel(e.target.value)}
                                style={{ appearance: 'none', cursor: 'pointer', paddingLeft: '2.8rem', position: 'relative' }}
                            >
                                <option value="Intern">Intern / Entry Level</option>
                                <option value="Junior">Junior (1-3 years)</option>
                                <option value="Mid-Level">Mid-Level (3-5 years)</option>
                                <option value="Senior">Senior (5+ years)</option>
                                <option value="Lead/Manager">Lead / Manager</option>
                            </select>
                        </div>
                    </div>

                    <div style={{ display: 'flex', gap: '1rem', marginBottom: '1.5rem' }}>
                        <div className="form-group" style={{ flex: 1, marginBottom: 0 }}>
                            <label>Interview Type</label>
                            <select
                                className="form-input"
                                value={interviewMode}
                                onChange={(e) => setInterviewMode(e.target.value)}
                                style={{ cursor: 'pointer' }}
                            >
                                <option value="Technical">Technical Round</option>
                                <option value="HR">HR / Behavioral Round</option>
                            </select>
                        </div>

                        <div className="form-group" style={{ flex: 1, marginBottom: 0 }}>
                            <label>Environment</label>
                            <div
                                onClick={() => setStressMode(!stressMode)}
                                style={{
                                    padding: '0.8rem',
                                    borderRadius: '8px',
                                    background: stressMode ? 'rgba(239, 68, 68, 0.1)' : 'rgba(255,255,255,0.05)',
                                    border: stressMode ? '1px solid var(--danger)' : '1px solid transparent',
                                    color: stressMode ? 'var(--danger)' : 'var(--text-secondary)',
                                    cursor: 'pointer',
                                    textAlign: 'center',
                                    transition: 'all 0.3s'
                                }}
                            >
                                {stressMode ? '🔥 Stress Mode ON' : 'Normal Mode'}
                            </div>
                        </div>
                    </div>

                    <div className="form-group">
                        <label>Resume (Optional, PDF only)</label>
                        <div style={{ border: '2px dashed rgba(255,255,255,0.1)', padding: '1.5rem', borderRadius: '12px', textAlign: 'center', transition: 'all 0.3s', background: 'rgba(0,0,0,0.2)' }} className="hover-highlight">
                            <UploadCloud size={32} color="var(--primary-accent)" style={{ marginBottom: '1rem' }} />
                            <input
                                type="file"
                                accept="application/pdf"
                                onChange={(e) => setFile(e.target.files[0])}
                                style={{ display: 'block', width: '100%', color: 'var(--text-secondary)', fontSize: '0.9rem' }}
                            />
                        </div>
                        <p style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', marginTop: '0.5rem', textAlign: 'center' }}>
                            Upload your resume to receive highly personalized questions.
                        </p>
                    </div>

                    <button type="submit" className="btn-primary" disabled={isLoading} style={{ opacity: isLoading ? 0.7 : 1 }}>
                        {isLoading ? 'Generating Interview...' : <>Start Interview Now <ChevronRight size={20} /></>}
                    </button>
                </form>
            </div>
        </div>
    );
};

export default InterviewSetup;
