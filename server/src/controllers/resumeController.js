const fs = require('fs');
const { PDFParse } = require('pdf-parse');
const ResumeProfile = require('../models/ResumeProfile');

const parseResume = async (req, res) => {
    try {
        const file = req.file;

        if (!file) {
            return res.status(400).json({ error: 'Resume PDF is required' });
        }

        const apiKey = process.env.OPENAI_API_KEY; // Reusing the same expected env var for Google Gemini config here.
        if (!apiKey) {
            throw new Error('API key is missing from environment variables');
        }

        const dataBuffer = file.buffer || fs.readFileSync(file.path);
        const parser = new PDFParse({ data: dataBuffer });
        const pdfData = await parser.getText();
        await parser.destroy();
        const resumeText = pdfData.text.substring(0, 15000);

        if (file.path) {
            fs.unlinkSync(file.path);
        }

        const prompt = `You are an expert technical recruiter and resume analyzer. Your task is to extract highly structured data from the following resume excerpt.

Resume Text:
${resumeText}

You must return ONLY a raw JSON object (do not include markdown \`\`\`json wrappers) matching exactly this schema:
{
  "skills": {
    "frontend": ["React", "HTML", ...],
    "backend": ["Node.js", "Python", ...],
    "database": ["MongoDB", "SQL", ...],
    "devops": ["Docker", "AWS", ...],
    "other": ["Agile", "Jira", ...]
  },
  "skillScores": [
    { "skillName": "React", "score": 85 } // Calculate 0-100 score based on depth/frequency in the resume
  ],
  "projects": [
    { "name": "Project X", "techStack": ["React", "Node"], "descriptionDepth": "High" } // High/Medium/Low
  ],
  "experience": [
    { "role": "Software Engineer", "company": "Tech Corp", "durationMonths": 24 }
  ],
  "education": [
    { "degree": "BS Computer Science", "institution": "University Y" }
  ],
  "risks": [
    { "type": "Buzzword", "message": "Overused phrase 'synergy'", "suggestion": "Use concrete metrics instead" },
    { "type": "Weak Impact", "message": "Project Y has no metrics", "suggestion": "Add quantified results (e.g. improved speed by X%)" }
  ]
}`;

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
            return res.status(500).json({ error: 'Failed to communicate with AI provider' });
        }

        const data = await response.json();
        let responseContent = data.candidates?.[0]?.content?.parts?.[0]?.text?.trim();

        let parsedData = {};
        try {
            parsedData = JSON.parse(responseContent);
        } catch (parseError) {
            console.error('Failed to parse Gemini response:', responseContent);
            return res.status(500).json({ error: 'Failed to generate valid JSON structure' });
        }

        const profile = new ResumeProfile({
            userId: req.user.id,
            skills: parsedData.skills || {},
            skillScores: parsedData.skillScores || [],
            projects: parsedData.projects || [],
            experience: parsedData.experience || [],
            education: parsedData.education || [],
            risks: parsedData.risks || []
        });

        await profile.save();

        res.status(201).json({ profile });
    } catch (error) {
        console.error('Error parsing resume:', error);
        res.status(500).json({ error: 'Server error parsing resume: ' + error.message, stack: error.stack });
    }
};

const matchJD = async (req, res) => {
    try {
        const { profileId, jobDescription } = req.body;

        if (!profileId || !jobDescription) {
            return res.status(400).json({ error: 'Profile ID and Job Description are required' });
        }

        const profile = await ResumeProfile.findById(profileId);
        if (!profile) {
            return res.status(404).json({ error: 'Resume Profile not found' });
        }

        const apiKey = process.env.OPENAI_API_KEY;
        if (!apiKey) {
            throw new Error('API key is missing from environment variables');
        }

        const prompt = `You are an expert ATS (Applicant Tracking System). Compare the candidate's Resume Profile data against the provided Job Description.

Resume Profile JSON:
${JSON.stringify(profile)}

Job Description:
${jobDescription}

You must return ONLY a raw JSON object matching exactly this schema:
{
  "matchPercentage": 75,
  "missingSkills": ["React Native", "GraphQL"],
  "weakSections": ["Backend experience is too brief", "No cloud deployment listed"],
  "suggestions": ["Highlight your AWS project more", "Mention specifically if you used GraphQL"]
}`;

        const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${apiKey}`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                contents: [{ parts: [{ text: prompt }] }],
                generationConfig: { responseMimeType: "application/json" }
            })
        });

        if (!response.ok) {
            return res.status(500).json({ error: 'Failed to communicate with AI provider' });
        }

        const data = await response.json();
        const responseContent = data.candidates?.[0]?.content?.parts?.[0]?.text?.trim() || '{}';
        const parsedData = JSON.parse(responseContent);

        res.status(200).json(parsedData);
    } catch (error) {
        console.error('Error matching JD:', error);
        res.status(500).json({ error: 'Server error matching JD' });
    }
};

const predictQuestions = async (req, res) => {
    try {
        const { profileId } = req.params;
        const { role, jobDescription } = req.query;

        if (!profileId || !role) {
            return res.status(400).json({ error: 'Profile ID and Role are required' });
        }

        const profile = await ResumeProfile.findById(profileId);
        if (!profile) return res.status(404).json({ error: 'Profile not found' });

        const apiKey = process.env.OPENAI_API_KEY;
        if (!apiKey) throw new Error('API key is missing');

        let prompt = `You are an expert technical interviewer. Based on the candidate's structured Resume Profile, predict the Top 20 most likely interview questions they will be asked for a "${role}" position.
        
Resume Profile:
${JSON.stringify(profile)}
`;
        if (jobDescription) {
            prompt += `\nThey are interviewing for this exact Job Description:\n${jobDescription}\n`;
        }

        prompt += `\nYou must return ONLY a raw JSON object matching exactly this schema:
{
    "questions": [
        { "category": "Technical", "question": "...", "reasoning": "Because you listed X on project Y" }
    ]
}`;

        const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${apiKey}`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                contents: [{ parts: [{ text: prompt }] }],
                generationConfig: { responseMimeType: "application/json" }
            })
        });

        if (!response.ok) return res.status(500).json({ error: 'Failed to communicate with AI' });

        const data = await response.json();
        const responseContent = data.candidates?.[0]?.content?.parts?.[0]?.text?.trim() || '{}';
        const parsedData = JSON.parse(responseContent);

        res.status(200).json(parsedData);
    } catch (error) {
        console.error('Error predicting questions:', error);
        res.status(500).json({ error: 'Server error predicting questions' });
    }
};

const getResumeProfile = async (req, res) => {
    try {
        const { profileId } = req.params;
        const profile = await ResumeProfile.findById(profileId);
        if (!profile) return res.status(404).json({ error: 'Profile not found' });

        // Ensure user owns this profile
        if (profile.userId.toString() !== req.user.id) {
            return res.status(403).json({ error: 'Unauthorized' });
        }
        res.status(200).json(profile);
    } catch (error) {
        console.error('Error fetching resume profile:', error);
        res.status(500).json({ error: 'Server error fetching profile' });
    }
};

module.exports = { parseResume, matchJD, predictQuestions, getResumeProfile };
