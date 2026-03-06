const fs = require('fs');
const Interview = require('../models/Interview');
const Question = require('../models/Question');

const submitAnswer = async (req, res) => {
    try {
        const { id } = req.params;
        const { questionId } = req.body;
        const file = req.file;

        if (!file || !questionId) {
            res.status(400).json({ error: 'Audio file and question ID are required' });
            return;
        }

        const interview = await Interview.findById(id);
        if (!interview || interview.userId.toString() !== req.user?.id) {
            res.status(403).json({ error: 'Not authorized' });
            return;
        }

        const question = await Question.findById(questionId);
        if (!question || question.interviewId.toString() !== id) {
            res.status(400).json({ error: 'Invalid question for this interview' });
            return;
        }

        const apiKey = process.env.OPENAI_API_KEY;
        if (!apiKey) {
            throw new Error('API key is missing from environment variables');
        }

        const audioBytes = file.buffer || fs.readFileSync(file.path);
        const audioBase64 = audioBytes.toString('base64');
        const mimeType = file.mimetype || 'audio/webm';

        const prompt = `You are evaluating an interview answer based on the provided audio recording. 
    Role: ${interview.role}, Experience Level: ${interview.experienceLevel}.
    Interview Mode: ${interview.mode}. Stress Simulation: ${interview.stressSimulation}.
    Question: "${question.questionText}"
    
    Evaluate the candidate's audio answer and return a strict JSON object with the following schema:
    {
        "transcript": "Exact transcription of the candidate's answer",
        "feedback": "Constructive feedback on accuracy and completeness",
        "score": 8, // Technical Accuracy (0-10)
        "confidenceScore": 7, // Pacing, tone, and delivery confidence (0-10)
        "structureScore": 6, // E.g., usage of the STAR method if it's an HR round (0-10)
        "fillerWordsDetected": 3, // Estimated count of filler words (um, ah, like)
        "speakingSpeedWPM": 120, // Estimated words per minute based on audio length
        "followUpQuestion": "If the answer is shallow or mentions a technology without trade-offs, ask ONE follow-up question to dig deeper. If no follow-up is needed, return null/empty string."
    }
    
    Do not wrap the JSON in markdown blocks (like \`\`\`json). Just return raw JSON.`;

        const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${apiKey}`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                contents: [
                    {
                        role: "user",
                        parts: [
                            { text: prompt },
                            {
                                inlineData: {
                                    mimeType: mimeType,
                                    data: audioBase64
                                }
                            }
                        ]
                    }
                ]
            })
        });

        if (!response.ok) {
            const errorText = await response.text();
            console.error('Gemini API Error in Evaluation:', errorText);
            res.status(500).json({ error: 'Failed to process audio with AI provider' });
            return;
        }

        const data = await response.json();
        const aiResponse = data.candidates?.[0]?.content?.parts?.[0]?.text?.trim() || '{}';

        let parsedEvaluation = {
            transcript: 'Could not transcribe audio.',
            feedback: 'Evaluation failed to generate standard format.',
            score: 0,
            confidenceScore: 0,
            structureScore: 0,
            fillerWordsDetected: 0,
            speakingSpeedWPM: 0,
            followUpQuestion: null
        };

        try {
            parsedEvaluation = JSON.parse(aiResponse);
        } catch (e) {
            console.error("Failed to parse evaluation JSON", aiResponse);
            parsedEvaluation.transcript = aiResponse;
        }

        question.userAnswerTranscript = parsedEvaluation.transcript;
        question.aiFeedbackText = parsedEvaluation.feedback;
        question.score = parsedEvaluation.score;
        question.confidenceScore = parsedEvaluation.confidenceScore;
        question.structureScore = parsedEvaluation.structureScore;
        question.fillerWordsDetected = parsedEvaluation.fillerWordsDetected;
        question.speakingSpeedWPM = parsedEvaluation.speakingSpeedWPM;

        await question.save();

        // Handle Dynamic Follow-up logic
        let newFollowUpQuestion = null;
        if (parsedEvaluation.followUpQuestion && typeof parsedEvaluation.followUpQuestion === 'string' && parsedEvaluation.followUpQuestion.trim().length > 10) {

            const currentIndex = interview.questions.findIndex(q => q.toString() === question._id.toString());
            const isLastQuestion = currentIndex === interview.questions.length - 1;

            // Only add a follow-up if it's not the very last question of a 5-question limit, or if we strictly have fewer than 5 currently.
            if (!isLastQuestion || interview.questions.length < 5) {
                const newQuestion = new Question({
                    interviewId: interview._id,
                    category: 'Follow-up',
                    parentQuestionId: question._id,
                    questionText: parsedEvaluation.followUpQuestion.trim()
                });
                await newQuestion.save();

                // If interview already has 5 questions, remove the very last UNASKED question to make room
                if (interview.questions.length >= 5) {
                    const removedId = interview.questions.pop();
                    await Question.findByIdAndDelete(removedId);
                }

                // Insert the new follow-up right AFTER the current question contextually
                interview.questions.splice(currentIndex + 1, 0, newQuestion._id);
                await interview.save();
                newFollowUpQuestion = newQuestion;
            }
        }

        if (file.path) {
            fs.unlinkSync(file.path);
        }

        res.json({
            message: 'Answer processed',
            transcript: parsedEvaluation.transcript,
            feedback: parsedEvaluation.feedback,
            score: parsedEvaluation.score,
            analytics: {
                confidenceScore: parsedEvaluation.confidenceScore,
                structureScore: parsedEvaluation.structureScore,
                fillerWordsDetected: parsedEvaluation.fillerWordsDetected,
                speakingSpeedWPM: parsedEvaluation.speakingSpeedWPM
            },
            newFollowUpQuestion // Pass back to frontend
        });
    } catch (error) {
        console.error('Error processing answer:', error);
        res.status(500).json({ error: 'Server error processing answer' });
    }
};

module.exports = { submitAnswer };
