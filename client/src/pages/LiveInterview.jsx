import React, { useState, useEffect, useRef, useContext } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import axios from 'axios';
import { AuthContext } from '../context/AuthContext';
import { Mic, MicOff, Video, VideoOff, Square, Play, Briefcase } from 'lucide-react';

const LiveInterview = () => {
    const { id } = useParams();
    const { token } = useContext(AuthContext);
    const navigate = useNavigate();

    const [interview, setInterview] = useState(null);
    const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
    const [isRecording, setIsRecording] = useState(false);
    const [isEvaluating, setIsEvaluating] = useState(false); // To block UI while AI generates follow-up

    // Media states
    const [stream, setStream] = useState(null);
    const [isVideoEnabled, setIsVideoEnabled] = useState(true);
    const [isAudioEnabled, setIsAudioEnabled] = useState(true);

    const videoRef = useRef(null);
    const mediaRecorderRef = useRef(null);
    const audioChunksRef = useRef([]);

    useEffect(() => {
        const fetchInterview = async () => {
            try {
                const res = await axios.get(`http://localhost:5000/api/interviews/${id}`, {
                    headers: { Authorization: `Bearer ${token}` }
                });
                setInterview(res.data);
            } catch (err) {
                console.error('Error fetching interview', err);
                navigate('/dashboard');
            }
        };

        fetchInterview();

        return () => {
            window.speechSynthesis.cancel();
        };
    }, [id, token, navigate]);

    // Text to Speech for questions
    useEffect(() => {
        if (interview && interview.questions[currentQuestionIndex]) {
            const questionText = interview.questions[currentQuestionIndex].questionText;

            // Cancel any previous speech
            window.speechSynthesis.cancel();

            const utterance = new SpeechSynthesisUtterance(questionText);
            // Optional: Pick a good voice or adjust pitch/rate
            utterance.rate = 1.0;
            utterance.pitch = 1.0;

            window.speechSynthesis.speak(utterance);
        }
    }, [interview, currentQuestionIndex]);

    useEffect(() => {
        const initMedia = async () => {
            try {
                const mediaStream = await navigator.mediaDevices.getUserMedia({
                    video: true,
                    audio: true
                });
                setStream(mediaStream);
                if (videoRef.current) {
                    videoRef.current.srcObject = mediaStream;
                }
            } catch (err) {
                console.error('Error accessing media devices.', err);
            }
        };

        initMedia();

        return () => {
            if (stream) {
                stream.getTracks().forEach(track => track.stop());
            }
        };
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    const toggleVideo = () => {
        if (stream) {
            const videoTrack = stream.getVideoTracks()[0];
            if (videoTrack) {
                videoTrack.enabled = !videoTrack.enabled;
                setIsVideoEnabled(videoTrack.enabled);
            }
        }
    };

    const toggleAudio = () => {
        if (stream) {
            const audioTrack = stream.getAudioTracks()[0];
            if (audioTrack) {
                audioTrack.enabled = !audioTrack.enabled;
                setIsAudioEnabled(audioTrack.enabled);
            }
        }
    };

    const startRecording = () => {
        if (!stream) return;
        window.speechSynthesis.cancel(); // Stop speaking if they start talking

        setIsRecording(true);
        audioChunksRef.current = [];

        const audioStream = new MediaStream(stream.getAudioTracks());
        const mediaRecorder = new MediaRecorder(audioStream);

        mediaRecorder.ondataavailable = (e) => {
            if (e.data.size > 0) {
                audioChunksRef.current.push(e.data);
            }
        };

        mediaRecorder.onstop = processAudio;
        mediaRecorderRef.current = mediaRecorder;
        mediaRecorder.start(1000);
    };

    const stopRecording = () => {
        if (mediaRecorderRef.current && isRecording) {
            mediaRecorderRef.current.stop();
            setIsRecording(false);
        }
    };

    const processAudio = async () => {
        if (!interview || currentQuestionIndex >= interview.questions.length) return;

        setIsEvaluating(true);

        const audioBlob = new Blob(audioChunksRef.current, { type: 'audio/webm' });
        const formData = new FormData();
        formData.append('audio', audioBlob, 'answer.webm');

        const currentQuestion = interview.questions[currentQuestionIndex];
        if (!currentQuestion?._id) return;

        formData.append('questionId', currentQuestion._id);

        try {
            // Await asynchronous evaluation to handle dynamic follow-ups
            const res = await axios.post(`http://localhost:5000/api/interviews/${id}/answer`, formData, {
                headers: {
                    Authorization: `Bearer ${token}`,
                    'Content-Type': 'multipart/form-data'
                }
            });

            // If AI evaluated that a dynamic follow-up is needed, inject it
            let finalQuestionsLength = interview.questions.length;
            if (res.data.newFollowUpQuestion) {
                setInterview(prev => {
                    const newQuestions = [...prev.questions];
                    if (newQuestions.length >= 5) {
                        newQuestions.pop(); // Remove an unasked question at the end
                    }
                    newQuestions.splice(currentQuestionIndex + 1, 0, res.data.newFollowUpQuestion);
                    finalQuestionsLength = newQuestions.length;
                    return { ...prev, questions: newQuestions };
                });
            }

            // Proceed to next question 
            if (currentQuestionIndex < finalQuestionsLength - 1 && currentQuestionIndex < 4) {
                setCurrentQuestionIndex(prev => prev + 1);
            } else {
                // Finished
                if (stream) stream.getTracks().forEach(track => track.stop());
                navigate(`/feedback/${id}`);
            }

        } catch (err) {
            console.error('Failed processing audio', err);
            // Proceed anyway on failure to not hard block the user forever
            if (currentQuestionIndex < interview.questions.length - 1) {
                setCurrentQuestionIndex(prev => prev + 1);
            } else {
                if (stream) stream.getTracks().forEach(track => track.stop());
                navigate(`/feedback/${id}`);
            }
        } finally {
            setIsEvaluating(false);
        }
    };

    const replayQuestion = () => {
        if (interview && interview.questions[currentQuestionIndex]) {
            window.speechSynthesis.cancel(); // Cancel current first
            const utterance = new SpeechSynthesisUtterance(interview.questions[currentQuestionIndex].questionText);
            window.speechSynthesis.speak(utterance);
        }
    };

    if (!interview) return <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '100vh', color: 'var(--primary-accent)', fontSize: '1.25rem' }}>Loading Interview...</div>;

    const currentQuestion = interview.questions[currentQuestionIndex];

    return (
        <div style={{ maxWidth: '1400px', margin: '0 auto', padding: '2rem', minHeight: '80vh', display: 'flex', flexDirection: 'column' }}>

            {/* Header */}
            <header style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '2rem', padding: '1.5rem 2rem', background: 'rgba(255,255,255,0.03)', borderRadius: '16px', border: '1px solid rgba(255,255,255,0.1)', backdropFilter: 'blur(10px)', animation: 'slideUpFade 0.4s ease' }}>
                <div>
                    <h1 style={{ fontSize: '1.8rem', margin: 0 }} className="gradient-text">{interview.role} Mock Interview</h1>
                    <p style={{ color: 'var(--text-secondary)', margin: '0.4rem 0 0 0', fontSize: '1rem', display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                        <Briefcase size={16} /> {interview.experienceLevel} Level
                        {interview.mode === 'HR' && <span style={{ marginLeft: '1rem', padding: '0.2rem 0.6rem', background: 'rgba(59, 130, 246, 0.2)', borderRadius: '12px', fontSize: '0.8rem', color: '#60a5fa' }}>HR Mode</span>}
                        {interview.stressSimulation && <span style={{ marginLeft: '0.5rem', padding: '0.2rem 0.6rem', background: 'rgba(239, 68, 68, 0.2)', borderRadius: '12px', fontSize: '0.8rem', color: 'var(--danger)' }}>Stress Mode Active</span>}
                    </p>
                </div>
                <div style={{ padding: '0.6rem 1.5rem', background: 'rgba(99, 102, 241, 0.15)', border: '1px solid rgba(99, 102, 241, 0.3)', borderRadius: '30px', color: '#a78bfa', fontWeight: 'bold', fontSize: '1.1rem', boxShadow: '0 4px 12px rgba(99, 102, 241, 0.2)' }}>
                    Question {currentQuestionIndex + 1} of {interview.questions.length}
                </div>
            </header>

            <div style={{ display: 'flex', gap: '2rem', flexWrap: 'wrap', flex: 1 }}>

                {/* AI / Video Section (Left) */}
                <div className="glass-card zoom-in" style={{ flex: '1 1 55%', padding: '1.5rem', display: 'flex', flexDirection: 'column', position: 'relative', overflow: 'hidden' }}>

                    {/* The Candidate's Camera */}
                    <div style={{ position: 'relative', width: '100%', borderRadius: '16px', overflow: 'hidden', backgroundColor: '#000', flex: 1, minHeight: '400px', display: 'flex', justifyContent: 'center', alignItems: 'center', boxShadow: '0 8px 32px rgba(0,0,0,0.5)' }}>
                        {!isVideoEnabled && <div style={{ position: 'absolute', zIndex: 10, color: 'var(--text-secondary)' }}><VideoOff size={48} /></div>}
                        <video
                            ref={videoRef}
                            autoPlay
                            playsInline
                            muted
                            style={{ position: 'absolute', width: '100%', height: '100%', objectFit: 'cover', transform: 'scaleX(-1)', opacity: isVideoEnabled ? 1 : 0.3 }}
                        />

                        {/* Interactive Recording Overlay */}
                        {isRecording && (
                            <div style={{ position: 'absolute', top: '20px', right: '20px', background: 'rgba(239, 68, 68, 0.9)', color: 'white', padding: '0.5rem 1rem', borderRadius: '20px', display: 'flex', alignItems: 'center', gap: '0.5rem', fontWeight: 'bold', zIndex: 20, boxShadow: '0 4px 12px rgba(239, 68, 68, 0.4)', animation: 'pulse 1.5s infinite' }}>
                                <div style={{ width: '10px', height: '10px', background: 'white', borderRadius: '50%' }} /> Recording...
                            </div>
                        )}

                        {/* Controls Overlay */}
                        <div style={{ position: 'absolute', bottom: '20px', left: '50%', transform: 'translateX(-50%)', display: 'flex', gap: '1rem', background: 'rgba(15, 23, 42, 0.8)', padding: '0.75rem 1.5rem', borderRadius: '30px', backdropFilter: 'blur(8px)', border: '1px solid rgba(255,255,255,0.1)', zIndex: 20 }}>
                            <button onClick={toggleAudio} style={{ background: isAudioEnabled ? 'rgba(255,255,255,0.15)' : 'var(--danger)', border: 'none', color: 'white', padding: '0.75rem', borderRadius: '50%', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', transition: 'all 0.2s' }}>
                                {isAudioEnabled ? <Mic size={22} /> : <MicOff size={22} />}
                            </button>
                            <button onClick={toggleVideo} style={{ background: isVideoEnabled ? 'rgba(255,255,255,0.15)' : 'var(--danger)', border: 'none', color: 'white', padding: '0.75rem', borderRadius: '50%', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', transition: 'all 0.2s' }}>
                                {isVideoEnabled ? <Video size={22} /> : <VideoOff size={22} />}
                            </button>
                        </div>
                    </div>
                </div>

                {/* Subtitle / Question Area (Right) */}
                <div className="glass-card" style={{ flex: '1 1 35%', display: 'flex', flexDirection: 'column', padding: '2rem', borderTop: '4px solid #a78bfa' }}>
                    <div style={{ flex: 1, display: 'flex', flexDirection: 'column' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '1rem' }}>
                            <span style={{ fontSize: '0.9rem', color: '#a78bfa', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '2px' }}>
                                Interviewer Asks:
                            </span>
                            <button onClick={replayQuestion} title="Replay Question" style={{ background: 'transparent', border: 'none', color: 'var(--text-secondary)', cursor: 'pointer', padding: '0.5rem', borderRadius: '50%' }} className="hover-highlight">
                                <Play size={20} />
                            </button>
                        </div>

                        <h2 style={{ fontSize: '1.75rem', marginTop: '0', lineHeight: 1.5, fontWeight: 500, color: '#f8fafc' }}>
                            "{currentQuestion?.questionText}"
                        </h2>
                    </div>

                    <div style={{ marginTop: '2rem', display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
                        {isEvaluating ? (
                            <button
                                className="btn-primary"
                                disabled
                                style={{ background: 'rgba(255,255,255,0.1)', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.75rem', padding: '1.25rem', fontSize: '1.1rem', borderRadius: '12px', opacity: 0.8 }}
                            >
                                <div style={{ animation: 'spin 1s linear infinite' }}>⏳</div> AI is evaluating & formulating follow-ups...
                            </button>
                        ) : isRecording ? (
                            <button
                                className="btn-primary"
                                onClick={stopRecording}
                                style={{ background: 'linear-gradient(135deg, #ef4444, #b91c1c)', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.75rem', padding: '1.25rem', fontSize: '1.1rem', borderRadius: '12px', boxShadow: '0 8px 25px rgba(239,68,68,0.4)', animation: 'pulse 2s infinite' }}
                            >
                                <Square size={20} fill="currentColor" /> Submit Answer
                            </button>
                        ) : (
                            <button
                                className="btn-primary"
                                onClick={startRecording}
                                style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.75rem', padding: '1.25rem', fontSize: '1.1rem', borderRadius: '12px', boxShadow: '0 8px 25px rgba(99,102,241,0.4)' }}
                            >
                                <Mic size={20} /> Start Speaking
                            </button>
                        )}
                        <p style={{ textAlign: 'center', fontSize: '0.9rem', color: 'var(--text-secondary)', margin: 0 }}>
                            {isEvaluating ? "Analyzing your answer for technical accuracy and STAR structure..." : isRecording ? "Click to submit your answer when finished." : "Click Start Speaking to record your answer."}
                        </p>
                    </div>
                </div>

            </div>

            {/* Injected styles for animations */}
            <style dangerouslySetInnerHTML={{
                __html: `
                @keyframes pulse {
                    0% { transform: scale(1); opacity: 1; }
                    50% { transform: scale(1.05); opacity: 0.8; }
                    100% { transform: scale(1); opacity: 1; }
                }
            `}} />
        </div>
    );
};

export default LiveInterview;
