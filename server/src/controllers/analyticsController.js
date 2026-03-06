const Interview = require('../models/Interview');
const Question = require('../models/Question');
const User = require('../models/User');

const getUserAnalytics = async (req, res) => {
    try {
        const userId = req.user.id;

        // Fetch all interviews for the user
        const interviews = await Interview.find({ userId }).populate('questions').sort({ createdAt: 1 });

        if (!interviews || interviews.length === 0) {
            return res.status(200).json({
                readinessScore: 0,
                radarData: [],
                progressData: [],
                weakAreas: [],
                studyPlan: []
            });
        }

        let totalScore = 0;
        let evaluatedInterviewsCount = 0;

        const progressData = [];
        const categoryScores = {
            'Technical': { total: 0, count: 0 },
            'HR': { total: 0, count: 0 },
            'Communication': { total: 0, count: 0 },
            'System Design': { total: 0, count: 0 },
            'Structure (STAR)': { total: 0, count: 0 }
        };

        const weakTopicCandidates = [];

        interviews.forEach((interview, index) => {
            let interviewTotalScore = 0;
            let questionsEvaluatedCount = 0;

            interview.questions.forEach(q => {
                if (q.score !== undefined && q.score !== null) {
                    interviewTotalScore += q.score;
                    questionsEvaluatedCount++;

                    // Map specific categories
                    const cat = q.category === 'General' ? 'Technical' : q.category;
                    if (categoryScores[cat]) {
                        categoryScores[cat].total += q.score;
                        categoryScores[cat].count++;
                    }

                    // Communication is based on confidenceScore + speaking speed heuristic + filler words penalty
                    const commScore = (q.confidenceScore || 0) * 0.8 + ((10 - Math.min(q.fillerWordsDetected || 0, 10)) * 0.2);
                    categoryScores['Communication'].total += commScore;
                    categoryScores['Communication'].count++;

                    // STAR Method Structure
                    if (q.structureScore) {
                        categoryScores['Structure (STAR)'].total += q.structureScore;
                        categoryScores['Structure (STAR)'].count++;
                    }

                    // Track weak answers (score < 6)
                    if (q.score < 6) {
                        weakTopicCandidates.push({
                            topic: q.questionText.substring(0, 50) + "...",
                            score: q.score
                        });
                    }
                }
            });

            if (questionsEvaluatedCount > 0) {
                const avg = (interviewTotalScore / questionsEvaluatedCount);
                totalScore += avg;
                evaluatedInterviewsCount++;

                progressData.push({
                    name: `Int ${index + 1}`,
                    score: Math.round(avg * 10), // Scale to 100
                    date: interview.createdAt.toLocaleDateString()
                });
            }
        });

        // Calculate final readiness out of 100
        const readinessScore = evaluatedInterviewsCount > 0
            ? Math.round((totalScore / evaluatedInterviewsCount) * 10)
            : 0;

        // Build Radar Data
        const radarData = Object.keys(categoryScores).map(key => {
            const data = categoryScores[key];
            const val = data.count > 0 ? Math.round((data.total / data.count) * 10) : 0;
            return {
                subject: key,
                A: val,
                fullMark: 100
            };
        }).filter(item => item.A > 0); // Only return categories with data

        // Extract Top 3 Weak Areas
        const weakAreas = weakTopicCandidates
            .sort((a, b) => a.score - b.score)
            .slice(0, 4)
            .map(w => w.topic);

        // Generate Study Plan dynamically based on weakness 
        const studyPlan = weakAreas.map(w => `Review fundamentals for: ${w}`);
        if (studyPlan.length === 0) {
            studyPlan.push("Great job! Keep taking mock interviews to maintain your edge.");
        }

        // Save readiness to User model
        const user = await User.findById(userId);
        if (user) {
            user.globalReadinessScore = readinessScore;

            // Map string array to object array expected by User schema
            user.weakAreas = weakAreas.map(w => ({ topic: w, frequency: 1 }));
            await user.save();
        }

        res.status(200).json({
            readinessScore,
            radarData: radarData.length > 0 ? radarData : [{ subject: 'General', A: readinessScore, fullMark: 100 }],
            progressData,
            weakAreas,
            studyPlan
        });

    } catch (error) {
        console.error('Error fetching analytics:', error);
        res.status(500).json({ error: 'Server error generating analytics' });
    }
};

module.exports = { getUserAnalytics };
