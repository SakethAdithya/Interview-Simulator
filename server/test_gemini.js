import fs from 'fs';

const apiKey = process.env.OPENAI_API_KEY;

async function test() {
    const prompt = `You are an expert technical interviewer. Generate 5 interview questions for a Frontend Engineer with Intern / Entry Level level of experience. 
    Provide ONLY a JSON array of strings, where each string is a question. Do not include any markdown formatting, backticks, or extra text. Just the JSON array.`;

    const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${apiKey}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
            contents: [{ parts: [{ text: prompt }] }],
            generationConfig: { responseMimeType: "application/json" }
        })
    });

    const data = await response.json();
    console.log(JSON.stringify(data, null, 2));
}

test();
