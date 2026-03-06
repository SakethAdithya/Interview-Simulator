import React, { useState, useEffect, useContext } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import axios from 'axios';
import { AuthContext } from '../context/AuthContext';
import { Radar, RadarChart, PolarGrid, PolarAngleAxis, ResponsiveContainer } from 'recharts';
import { AlertTriangle, CheckCircle, Target, Briefcase, Zap } from 'lucide-react';

const ResumeDiagnosticDashboard = () => {
    const { id: profileId } = useParams();
    const navigate = useNavigate();
    const { token } = useContext(AuthContext);

    const [profile, setProfile] = useState(null);
    const [isLoading, setIsLoading] = useState(true);

    // JD Matching State
    const [jdText, setJdText] = useState('');
    const [jdMatch, setJdMatch] = useState(null);
    const [isMatching, setIsMatching] = useState(false);

    // Question Prediction
    const [predictedQuestions, setPredictedQuestions] = useState([]);
    const [isPredicting, setIsPredicting] = useState(false);

    // Temporary Interview Context passed from Setup
    const [role] = useState(localStorage.getItem('tempRole') || 'Software Engineer');
    const [experienceLevel] = useState(localStorage.getItem('tempExperience') || 'Mid-Level');

    useEffect(() => {
        const fetchProfile = async () => {
            try {
                const res = await axios.get(`http://localhost:5000/api/resume/${profileId}`, {
                    headers: { Authorization: `Bearer ${token}` }
                });

                // Format skill scores for RadarChart mapping
                // Fallback to empty array if Gemini didn't return skillScores correctly
                const fetchedProfile = res.data;
                if (!fetchedProfile.skillScores || fetchedProfile.skillScores.length === 0) {
                    fetchedProfile.skillScores = [
                        { skillName: "Technical", score: 70 },
                        { skillName: "Communication", score: 50 },
                        { skillName: "Experience", score: 60 }
                    ]; // Default dummy structure if AI generation failed to explicitly list them
                }

                setProfile(fetchedProfile);
            } catch (err) {
                console.error('Error fetching profile', err);
            } finally {
                setIsLoading(false);
            }
        };

        if (profileId && token) {
            fetchProfile();
        }
    }, [profileId, token]);

    const handleMatchJD = async () => {
        if (!jdText) return;
        setIsMatching(true);
        try {
            const res = await axios.post(
                'http://localhost:5000/api/resume/match-jd',
                { profileId, jobDescription: jdText },
                { headers: { Authorization: `Bearer ${token}` } }
            );
            setJdMatch(res.data);

            // Also predict questions now that we have JD
            handlePredictQuestions(jdText);

        } catch (error) {
            console.error('Failed to match JD', error);
        } finally {
            setIsMatching(false);
        }
    };

    const handlePredictQuestions = async (currentJd = '') => {
        setIsPredicting(true);
        try {
            const res = await axios.get(
                `http://localhost:5000/api/resume/predict/${profileId}?role=${encodeURIComponent(role)}&jobDescription=${encodeURIComponent(currentJd)}`,
                { headers: { Authorization: `Bearer ${token}` } }
            );
            setPredictedQuestions(res.data.questions || []);
        } catch (error) {
            console.error('Failed to predict', error);
        } finally {
            setIsPredicting(false);
        }
    };

    const handleProceed = async () => {
        // Create the actual interview passing profileId
        try {
            const mode = localStorage.getItem('tempMode') || 'Technical';
            const stressSimulation = localStorage.getItem('tempStress') === 'true';

            const res = await axios.post(
                'http://localhost:5000/api/interviews/setup',
                { role, experienceLevel, resumeProfileId: profileId, mode, stressSimulation },
                { headers: { Authorization: `Bearer ${token}` } }
            );
            navigate(`/interview/${res.data.interview._id}`);
        } catch (err) {
            console.error(err);
            alert("Error creating live interview");
        }
    };

    if (isLoading) return <div style={{ textAlign: 'center', marginTop: '5rem', color: 'var(--text-secondary)' }}>Analyzing Resume Architecture...</div>;

    return (
        <div style={{ maxWidth: '1200px', margin: '0 auto', padding: '2rem' }}>
            <header style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '3rem', animation: 'slideUpFade 0.4s ease' }}>
                <div>
                    <h1 className="gradient-text" style={{ fontSize: '2.5rem', margin: 0 }}>Resume Diagnostic</h1>
                    <p style={{ color: 'var(--text-secondary)', fontSize: '1.1rem', marginTop: '0.5rem' }}>AI-powered extraction and risk analysis</p>
                </div>
                <button onClick={handleProceed} className="btn-primary" style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', background: 'var(--gradient-primary)' }}>
                    <Zap size={20} /> Proceed to Live Interview
                </button>
            </header>

            <div style={{ display: 'flex', gap: '2rem', flexWrap: 'wrap' }}>

                {/* Visual Radar */}
                <div className="glass-card zoom-in" style={{ flex: '1 1 400px', padding: '2rem' }}>
                    <h3 style={{ fontSize: '1.2rem', marginBottom: '1.5rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                        <Target color="var(--primary-accent)" /> Extracted Skill Strength
                    </h3>
                    <div style={{ width: '100%', height: '300px' }}>
                        <ResponsiveContainer width="100%" height="100%">
                            <RadarChart cx="50%" cy="50%" outerRadius="80%" data={profile.skillScores}>
                                <PolarGrid stroke="rgba(255,255,255,0.1)" />
                                <PolarAngleAxis dataKey="skillName" tick={{ fill: 'var(--text-secondary)', fontSize: 12 }} />
                                {/* <PolarRadiusAxis angle={30} domain={[0, 100]} /> */}
                                <Radar name="Strength" dataKey="score" stroke="var(--primary-accent)" fill="var(--primary-accent)" fillOpacity={0.5} />
                            </RadarChart>
                        </ResponsiveContainer>
                    </div>
                </div>

                {/* Risk Alerts */}
                <div className="glass-card" style={{ flex: '1 1 300px', padding: '2rem', animation: 'slideUpFade 0.6s ease' }}>
                    <h3 style={{ fontSize: '1.2rem', marginBottom: '1.5rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                        <AlertTriangle color="var(--danger)" /> Resume Risk Detector
                    </h3>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                        {profile.risks.length === 0 ? (
                            <div style={{ color: 'var(--success)' }}><CheckCircle size={16} /> No major risks detected. Solid profile.</div>
                        ) : (
                            profile.risks.map((r, i) => (
                                <div key={i} style={{ background: 'rgba(239, 68, 68, 0.1)', borderLeft: '4px solid var(--danger)', padding: '1rem', borderRadius: '8px' }}>
                                    <h4 style={{ color: '#f8fafc', fontSize: '1rem', margin: '0 0 0.5rem 0' }}>{r.type}</h4>
                                    <p style={{ margin: 0, color: 'var(--text-secondary)', fontSize: '0.9rem', marginBottom: '0.5rem' }}>{r.message}</p>
                                    <div style={{ background: 'rgba(0,0,0,0.3)', padding: '0.5rem', borderRadius: '4px', fontSize: '0.85rem', color: '#60a5fa' }}>💡 {r.suggestion}</div>
                                </div>
                            ))
                        )}
                    </div>
                </div>
            </div>

            {/* JD Matcher & Predictions Box */}
            <div className="glass-card" style={{ marginTop: '2rem', padding: '2rem', animation: 'slideUpFade 0.8s ease' }}>
                <h3 style={{ fontSize: '1.5rem', marginBottom: '1.5rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                    <Briefcase color="var(--secondary-accent)" /> Intelligent Job Description Matcher
                </h3>
                <p style={{ color: 'var(--text-secondary)', marginBottom: '1.5rem' }}>
                    Paste the exact Job Description you are applying for. Our AI will grade your resume against it and predict the Top 20 questions you will face.
                </p>
                <div style={{ display: 'flex', gap: '1rem' }}>
                    <textarea
                        className="form-input"
                        style={{ height: '100px', flex: 1, resize: 'vertical' }}
                        placeholder="Paste Job Description here..."
                        value={jdText}
                        onChange={(e) => setJdText(e.target.value)}
                    ></textarea>
                    <button
                        className="btn-primary"
                        style={{ alignSelf: 'flex-start', background: 'var(--gradient-secondary)' }}
                        onClick={handleMatchJD}
                        disabled={isMatching}
                    >
                        {isMatching ? 'Analyzing...' : 'Target & Predict'}
                    </button>
                </div>

                {jdMatch && (
                    <div style={{ marginTop: '2rem', display: 'flex', gap: '2rem', flexWrap: 'wrap' }}>
                        <div style={{ flex: '1 1 30%', background: 'rgba(0,0,0,0.2)', padding: '1.5rem', borderRadius: '12px', textAlign: 'center' }}>
                            <div style={{ fontSize: '3rem', fontWeight: 'bold', color: jdMatch.matchPercentage > 70 ? 'var(--success)' : 'var(--danger)' }}>
                                {jdMatch.matchPercentage}%
                            </div>
                            <div style={{ color: 'var(--text-secondary)', textTransform: 'uppercase', letterSpacing: '1px', fontSize: '0.9rem' }}>Match Score</div>
                        </div>
                        <div style={{ flex: '1 1 60%', display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                            {jdMatch.missingSkills?.length > 0 && (
                                <div>
                                    <strong style={{ color: '#f8fafc' }}>Missing Skills:</strong> <span style={{ color: 'var(--danger)' }}>{jdMatch.missingSkills.join(', ')}</span>
                                </div>
                            )}
                            {jdMatch.weakSections?.length > 0 && (
                                <div>
                                    <strong style={{ color: '#f8fafc' }}>Weak Sections Detected:</strong>
                                    <ul style={{ color: 'var(--text-secondary)', margin: '0.5rem 0 0 1rem' }}>
                                        {jdMatch.weakSections.map((w, i) => <li key={i}>{w}</li>)}
                                    </ul>
                                </div>
                            )}
                        </div>
                    </div>
                )}
            </div>

            {/* Projected Questions */}
            {isPredicting && (
                <div style={{ marginTop: '3rem', color: 'var(--secondary-accent)', fontStyle: 'italic' }}>
                    🔮 AI is generating custom questions based on this JD...
                </div>
            )}
            {!isPredicting && predictedQuestions.length > 0 && (
                <div style={{ marginTop: '3rem' }}>
                    <h3 style={{ fontSize: '1.5rem', marginBottom: '1.5rem', color: '#f8fafc' }}>🔮 Top Projected Questions</h3>
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '1.5rem' }}>
                        {predictedQuestions.map((q, i) => (
                            <div key={i} className="glass-card hover-highlight" style={{ padding: '1.5rem', position: 'relative' }}>
                                <div style={{ position: 'absolute', top: 0, right: 0, padding: '0.2rem 0.8rem', background: 'rgba(99, 102, 241, 0.2)', color: 'var(--primary-accent)', borderRadius: '0 12px 0 12px', fontSize: '0.8rem', fontWeight: 'bold' }}>
                                    {q.category}
                                </div>
                                <h4 style={{ color: '#f8fafc', fontSize: '1.1rem', marginBottom: '1rem', marginTop: '0.5rem' }}>{q.question}</h4>
                                <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rrem', fontStyle: 'italic', margin: 0 }}>
                                    <strong>Why:</strong> {q.reasoning}
                                </p>
                            </div>
                        ))}
                    </div>
                </div>
            )}

        </div>
    );
};

export default ResumeDiagnosticDashboard;
