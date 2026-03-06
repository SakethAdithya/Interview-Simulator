import React, { useContext } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, AuthContext } from './context/AuthContext';
import Navbar from './components/Navbar';
import Login from './pages/Login';
import Register from './pages/Register';
import Dashboard from './pages/Dashboard';
import InterviewSetup from './pages/InterviewSetup';
import ResumeDiagnosticDashboard from './pages/ResumeDiagnosticDashboard';
import LiveInterview from './pages/LiveInterview';
import FeedbackReport from './pages/FeedbackReport';
import Home from './pages/Home';
import './index.css';

const PrivateRoute = ({ children }) => {
    const { user, isLoading } = useContext(AuthContext);

    if (isLoading) {
        return <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '100vh' }}>Loading...</div>;
    }

    return user ? <>{children}</> : <Navigate to="/login" />;
};

const AppContent = () => {
    return (
        <>
            <Navbar />
            <Routes>
                <Route path="/login" element={<Login />} />
                <Route path="/register" element={<Register />} />
                <Route
                    path="/dashboard"
                    element={
                        <PrivateRoute>
                            <Dashboard />
                        </PrivateRoute>
                    }
                />
                <Route
                    path="/interview-setup"
                    element={
                        <PrivateRoute>
                            <InterviewSetup />
                        </PrivateRoute>
                    }
                />
                <Route
                    path="/diagnostic/:id"
                    element={
                        <PrivateRoute>
                            <ResumeDiagnosticDashboard />
                        </PrivateRoute>
                    }
                />
                <Route
                    path="/interview/:id"
                    element={
                        <PrivateRoute>
                            <LiveInterview />
                        </PrivateRoute>
                    }
                />
                <Route
                    path="/feedback/:id"
                    element={
                        <PrivateRoute>
                            <FeedbackReport />
                        </PrivateRoute>
                    }
                />

                {/* Public Home Page */}
                <Route path="/" element={<Home />} />

                {/* Fallback to home */}
                <Route path="*" element={<Navigate to="/" />} />
            </Routes>
        </>
    );
};

function App() {
    return (
        <Router>
            <AuthProvider>
                <AppContent />
            </AuthProvider>
        </Router>
    );
}

export default App;
