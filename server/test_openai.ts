import OpenAI from 'openai';
import dotenv from 'dotenv';
dotenv.config();

const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

async function test() {
    try {
        console.log('Testing with key:', process.env.OPENAI_API_KEY?.substring(0, 15) + '...');
        const completion = await openai.chat.completions.create({
            messages: [{ role: 'user', content: 'Say hello' }],
            model: 'gpt-3.5-turbo',
        });
        console.log('Success:', completion.choices[0].message.content);
    } catch (e: any) {
        console.error('Error:', e.message);
    }
}
test();
