const fs = require('fs');
const { PDFParse } = require('pdf-parse');
const Interview = require('../models/Interview');
const Question = require('../models/Question');

const createInterview = async (req, res) => {
    try {
        const { role, experienceLevel, resumeProfileId, mode, stressSimulation } = req.body;

        if (!role || !experienceLevel) {
            res.status(400).json({ error: 'Role and experience level are required' });
            return;
        }

        const apiKey = process.env.OPENAI_API_KEY;
        if (!apiKey) {
            throw new Error('API key is missing from environment variables');
        }

        let promptContext = `You are an expert ${mode === 'HR' ? 'Human Resources' : 'Technical'} interviewer. `;
        if (resumeProfileId) {
            promptContext += `The candidate has an uploaded parsed resume profile driving this session. `;
        }

        const prompt = `${promptContext}Generate 5 interview questions for a ${role} with ${experienceLevel} level of experience.
        If this is an HR round, focus heavily on behavioral, culture fit, and teamwork scenarios where the STAR method applies.
        If this is a Technical round, focus strictly on the tech stack and system design tradeoffs.
        Provide ONLY a JSON array of strings, where each string is a question. Do not include any markdown formatting, backticks, or extra text. Just the JSON array.`;

        const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${apiKey}`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                contents: [{ parts: [{ text: prompt }] }],
                generationConfig: { responseMimeType: "application/json" } // Force JSON return
            })
        });

        if (!response.ok) {
            const errorText = await response.text();
            console.error('Gemini API Error:', errorText);
            res.status(500).json({ error: 'Failed to communicate with AI provider' });
            return;
        }

        const data = await response.json();
        const responseContent = data.candidates?.[0]?.content?.parts?.[0]?.text?.trim() || '[]';

        let questionsList = [];
        try {
            questionsList = JSON.parse(responseContent);
        } catch (parseError) {
            console.error('Failed to parse Gemini response:', responseContent);
            res.status(500).json({ error: 'Failed to generate valid questions' });
            return;
        }

        const interview = new Interview({
            userId: req.user?.id,
            role,
            experienceLevel,
            resumeProfileId: resumeProfileId || null,
            mode: mode || 'Technical',
            stressSimulation: stressSimulation || false,
            questions: []
        });

        await interview.save();

        const questionDocs = questionsList.map(q => ({
            interviewId: interview._id,
            questionText: q
        }));

        const insertedQuestions = await Question.insertMany(questionDocs);
        const questionIds = insertedQuestions.map(q => q._id);

        interview.questions = questionIds;
        await interview.save();

        res.status(201).json({ interview, questions: insertedQuestions });
    } catch (error) {
        console.error('Error creating interview:', error);
        res.status(500).json({ error: 'Server error creating interview' });
    }
};

const getInterview = async (req, res) => {
    try {
        const { id } = req.params;
        const interview = await Interview.findById(id).populate('questions');

        if (!interview) {
            res.status(404).json({ error: 'Interview not found' });
            return;
        }

        if (interview.userId.toString() !== req.user?.id) {
            res.status(403).json({ error: 'Not authorized' });
            return;
        }

        res.json(interview);
    } catch (error) {
        res.status(500).json({ error: 'Server error fetching interview' });
    }
};

const getUserInterviews = async (req, res) => {
    try {
        const interviews = await Interview.find({ userId: req.user.id })
            .populate('questions')
            .sort({ createdAt: -1 });
        res.json(interviews);
    } catch (error) {
        console.error('Error fetching user interviews:', error);
        res.status(500).json({ error: 'Server error fetching interviews' });
    }
};

const setupWithResume = async (req, res) => {
    try {
        const { role, experienceLevel } = req.body;
        const file = req.file;

        if (!role || !experienceLevel || !file) {
            res.status(400).json({ error: 'Role, experience level, and resume file are required' });
            return;
        }

        const apiKey = process.env.OPENAI_API_KEY;
        if (!apiKey) {
            throw new Error('API key is missing from environment variables');
        }

        // Parse PDF
        const dataBuffer = file.buffer || fs.readFileSync(file.path);
        const parser = new PDFParse({ data: dataBuffer });
        const pdfData = await parser.getText();
        await parser.destroy();
        const resumeText = pdfData.text.substring(0, 4000); // Limit to avoid massive token usage

        // Clean up temp file if present
        if (file.path) {
            fs.unlinkSync(file.path);
        }

        const prompt = `You are an expert technical interviewer. Based on the candidate's resume excerpt below, generate 5 personalized technical interview questions for a ${role} with ${experienceLevel} level of experience.
    Resume Excerpt:
    ${resumeText}
    
    Provide ONLY a JSON array of strings, where each string is a question. Do not include any markdown formatting, backticks, or extra text. Just the JSON array.`;

        const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${apiKey}`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                contents: [{ parts: [{ text: prompt }] }],
                generationConfig: { responseMimeType: "application/json" }
            })
        });

        if (!response.ok) {
            const errorText = await response.text();
            console.error('Gemini API Error:', errorText);
            res.status(500).json({ error: 'Failed to communicate with AI provider' });
            return;
        }

        const data = await response.json();
        const responseContent = data.candidates?.[0]?.content?.parts?.[0]?.text?.trim() || '[]';

        let questionsList = [];
        try {
            questionsList = JSON.parse(responseContent);
        } catch (parseError) {
            console.error('Failed to parse Gemini response:', responseContent);
            res.status(500).json({ error: 'Failed to generate valid questions' });
            return;
        }

        const interview = new Interview({
            userId: req.user?.id,
            role,
            experienceLevel,
            questions: []
        });

        await interview.save();

        const questionDocs = questionsList.map(q => ({
            interviewId: interview._id,
            questionText: q
        }));

        const insertedQuestions = await Question.insertMany(questionDocs);
        const questionIds = insertedQuestions.map(q => q._id);

        interview.questions = questionIds;
        await interview.save();

        res.status(201).json({ interview, questions: insertedQuestions });
    } catch (error) {
        console.error('Error creating interview with resume:', error);
        res.status(500).json({ error: 'Server error creating interview' });
    }
};

module.exports = { createInterview, getInterview, getUserInterviews, setupWithResume };

