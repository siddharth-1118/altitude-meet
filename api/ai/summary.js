import { GoogleGenAI } from '@google/genai';

export default async function handler(req, res) {
  // CORS
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  
  if (req.method === 'OPTIONS') return res.status(200).end();
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });

  const { topic, transcript, duration } = req.body;
  const apiKey = process.env.GEMINI_API_KEY;

  if (!apiKey) {
    return res.status(500).json({ error: 'GEMINI_API_KEY not configured' });
  }

  try {
    const ai = new GoogleGenAI({ apiKey });
    const response = await ai.models.generateContent({
      model: 'gemini-2.0-flash',
      contents: `You are altitude AI Memory, an executive AI assistant for video meetings.
Summarize the following meeting transcript into clean JSON output or formatted markdown.

Meeting Topic: ${topic || 'Design Sync'}
Duration: ${duration || '45 mins'}
Transcript:
${transcript || 'Alex: Reviewing VOYNX live call system.'}

Return:
- Executive Summary (2-3 concise sentences)
- Key Decisions Made (3 bullet points)
- Action Items (3 assigned tasks with owners and estimated effort)
- Sentiment & Engagement level`,
    });

    return res.json({ success: true, text: response.text });
  } catch (error) {
    console.error('API Error:', error);
    return res.status(500).json({ error: error.message || 'Failed to generate AI summary' });
  }
}
