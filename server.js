require('dotenv').config();
const express = require('express');
const cors = require('cors');
const path = require('path');
const OpenAI = require('openai');

const app = express();
const port = process.env.PORT || 3000;

app.use(cors());
app.use(express.json({ limit: '20mb' }));
app.use(express.static(path.join(__dirname, 'public')));

let openai = null;

if (process.env.OPENAI_API_KEY) {
  openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });
} else {
  console.warn('OPENAI_API_KEY is not set. Sam will return a helpful message until it is configured.');
}

app.get('/health', (_req, res) => {
  res.json({ ok: true, name: 'Sam' });
});

app.post('/api/ask', async (req, res) => {
  try {
    const { text, image } = req.body;

    if (!openai) {
      return res.status(503).json({
        answer: 'Sam is ready, but the AI key is not configured yet. Add your OpenAI key to the environment and restart the app.'
      });
    }

    const userText = (text || '').trim();

    let content;
    if (image) {
      content = [
        {
          type: 'text',
          text: `You are Sam, a friendly homework helper. Look at the student's photo and explain what it shows. If it is homework, help solve it step by step. Keep the answer clear, encouraging, and short. User message: ${userText || 'Please help me with this homework.'}`
        },
        {
          type: 'image_url',
          image_url: {
            url: image
          }
        }
      ];
    } else {
      content = `You are Sam, a friendly homework helper. Help the student understand the question clearly and kindly. Keep your answer short and useful. User message: ${userText || 'Hello'}`;
    }

    const completion = await openai.chat.completions.create({
      model: 'gpt-4o-mini',
      messages: [
        { role: 'system', content: 'You are Sam, a calm and encouraging AI study assistant. Answer clearly, break down homework problems, and speak like a helpful tutor.' },
        { role: 'user', content }
      ],
      temperature: 0.7
    });

    const answer = completion.choices[0]?.message?.content || 'I could not generate an answer.';
    res.json({ answer });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: error.message || 'Something went wrong.' });
  }
});

app.get('*', (_req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

app.listen(port, () => {
  console.log(`Sam is running at http://localhost:${port}`);
});
