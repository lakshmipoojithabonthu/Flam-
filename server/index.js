import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';

dotenv.config();

const app = express();
const port = process.env.PORT || 3001;

app.use(cors());
app.use(express.json({ limit: '1mb' }));

function buildFallbackRecipe(ingredientsText) {
  const ingredients = ingredientsText
    .split(',')
    .map((item) => item.trim())
    .filter(Boolean)
    .slice(0, 5);

  return {
    title: 'Quick pantry skillet',
    description: 'A flexible one-pan meal built from the ingredients you listed.',
    servings: 2,
    ingredients: ingredients.length
      ? ingredients.map((ingredient, index) => ({
          name: ingredient,
          amount: `${index + 1}`,
          unit: 'item',
          notes: 'Use what you have on hand.'
        }))
      : [
          { name: 'olive oil', amount: '1', unit: 'tbsp', notes: 'For the pan' },
          { name: 'garlic', amount: '2', unit: 'cloves', notes: 'Minced' }
        ],
    steps: [
      { title: 'Warm the pan', detail: 'Heat a splash of oil over medium heat.' },
      { title: 'Add the base', detail: 'Cook aromatic ingredients until fragrant.' },
      { title: 'Finish and serve', detail: 'Combine everything and season to taste.' }
    ],
    swaps: [
      { ingredient: 'garlic', replacement: 'shallot', reason: 'Milder flavor' },
      { ingredient: 'olive oil', replacement: 'butter', reason: 'Richer finish' }
    ]
  };
}

async function callModel(ingredientsText) {
  const apiKey = process.env.OPENROUTER_API_KEY;
  if (!apiKey) {
    return { payload: buildFallbackRecipe(ingredientsText), source: 'fallback' };
  }

  const response = await fetch('https://openrouter.ai/api/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${apiKey}`
    },
    body: JSON.stringify({
      model: process.env.OPENROUTER_MODEL || 'openai/gpt-4o-mini',
      temperature: 0.4,
      messages: [
        {
          role: 'system',
          content:
            'You create compact recipe plans as strict JSON. Return only valid JSON with keys: title, description, servings, ingredients (array of {name, amount, unit, notes}), steps (array of {title, detail}), swaps (array of {ingredient, replacement, reason}).'
        },
        {
          role: 'user',
          content: `Create a practical recipe from these ingredients: ${ingredientsText}`
        }
      ]
    })
  });

  if (!response.ok) {
    throw new Error(`Model request failed with status ${response.status}`);
  }

  const data = await response.json();
  const content = data?.choices?.[0]?.message?.content;
  if (!content) {
    throw new Error('Model returned an empty response.');
  }

  let payload;
  try {
    payload = JSON.parse(content);
  } catch {
    const cleaned = content.match(/\{[\s\S]*\}/);
    if (!cleaned) {
      throw new Error('Model returned malformed JSON.');
    }
    payload = JSON.parse(cleaned[0]);
  }

  return { payload, source: 'model' };
}

function buildFallbackStudy(topicText) {
  const topic = (topicText || 'General topic').trim();
  const cards = [
    { q: `What is ${topic}?`, a: `${topic} is a topic worth studying.` },
    { q: `Why does ${topic} matter?`, a: `Because it helps with practical understanding of related concepts.` }
  ];
  const quiz = cards.map((c, i) => ({
    id: i + 1,
    question: c.q,
    options: [c.a, 'A wrong answer', 'Another wrong answer'],
    answer: 0
  }));
  return { title: `Study: ${topic}`, topic, cards, quiz };
}

function buildFallbackTrip(promptText) {
  const title = (promptText || 'Trip').trim()
  const days = [
    {
      title: 'Day 1',
      summary: `Arrive and settle in ${title}`,
      stops: [
        { name: 'Arrival', time: 'Morning', notes: `Check into accommodations in ${title}` },
        { name: 'Local Cafe', time: 'Afternoon', notes: 'Grab coffee and light lunch' },
        { name: 'Walk in Old Town', time: 'Evening', notes: 'Explore historic center' }
      ]
    },
    {
      title: 'Day 2',
      summary: 'Main sightseeing day',
      stops: [
        { name: 'Museum or Landmark', time: 'Morning', notes: 'Buy tickets early' },
        { name: 'Lunch at market', time: 'Noon', notes: 'Try local specialties' },
        { name: 'Scenic viewpoint', time: 'Afternoon', notes: 'Great for photos' }
      ]
    }
  ]

  return { title: `Trip: ${title}`, prompt: promptText, days };
}

app.post('/api/trip', async (req, res) => {
  const prompt = (req.body?.prompt || '').trim();
  if (!prompt) return res.status(400).json({ error: 'Please provide a trip prompt or destination.' });

  if (!process.env.OPENROUTER_API_KEY) {
    const fallback = buildFallbackTrip(prompt);
    return res.json({ trip: fallback, source: 'fallback' });
  }

  try {
    const response = await fetch('https://openrouter.ai/api/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${process.env.OPENROUTER_API_KEY}`
      },
      body: JSON.stringify({
        model: process.env.OPENROUTER_MODEL || 'openai/gpt-4o-mini',
        temperature: 0.4,
        messages: [
          { role: 'system', content: 'Return only JSON. Create a day-by-day trip itinerary given the user prompt. JSON keys: title, prompt, days (array of {title, summary?, stops: [{name,time,notes}]})' },
          { role: 'user', content: `Create a concise day-by-day itinerary for: ${prompt}` }
        ]
      })
    });

    if (!response.ok) throw new Error(`Model request failed with status ${response.status}`);
    const data = await response.json();
    const content = data?.choices?.[0]?.message?.content;
    if (!content) throw new Error('Model returned an empty trip response.');

    let payload;
    try {
      payload = JSON.parse(content);
    } catch {
      const cleaned = content.match(/\{[\s\S]*\}/);
      if (!cleaned) throw new Error('Model returned malformed JSON for trip.');
      payload = JSON.parse(cleaned[0]);
    }

    return res.json({ trip: payload, source: 'model' });
  } catch (err) {
    return res.status(502).json({ error: err.message || 'Trip generation failed.' });
  }
});

app.post('/api/study', async (req, res) => {
  const topicText = (req.body?.topic || '').trim();
  if (!topicText) {
    return res.status(400).json({ error: 'Please provide a topic or paste notes.' });
  }

  if (!process.env.OPENROUTER_API_KEY) {
    const fallback = buildFallbackStudy(topicText);
    return res.json({ study: fallback, source: 'fallback' });
  }

  try {
    const response = await fetch('https://openrouter.ai/api/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${process.env.OPENROUTER_API_KEY}`
      },
      body: JSON.stringify({
        model: process.env.OPENROUTER_MODEL || 'openai/gpt-4o-mini',
        temperature: 0.3,
        messages: [
          { role: 'system', content: 'Return only JSON. Build flashcards and a short quiz from the user topic. JSON keys: title, topic, cards (array of {q,a}), quiz (array of {id,question,options,answerIndex}).' },
          { role: 'user', content: `Create study flashcards and a short multiple-choice quiz for: ${topicText}` }
        ]
      })
    });

    if (!response.ok) {
      throw new Error(`Model request failed with status ${response.status}`);
    }

    const data = await response.json();
    const content = data?.choices?.[0]?.message?.content;
    if (!content) {
      throw new Error('Model returned an empty study response.');
    }

    let payload;
    try {
      payload = JSON.parse(content);
    } catch {
      const cleaned = content.match(/\{[\s\S]*\}/);
      if (!cleaned) {
        throw new Error('Model returned malformed JSON for study.');
      }
      payload = JSON.parse(cleaned[0]);
    }

    return res.json({ study: payload, source: 'model' });
  } catch (err) {
    return res.status(502).json({ error: err.message || 'Study generation failed.' });
  }
});

// simple health endpoint for frontend status
app.get('/api/health', (req, res) => {
  res.json({ ok: true, now: Date.now() });
});

app.post('/api/recipe', async (req, res) => {
  const ingredientsText = (req.body?.ingredients || '').trim();
  if (!ingredientsText) {
    return res.status(400).json({ error: 'Please share at least one ingredient.' });
  }

  try {
    const { payload, source } = await callModel(ingredientsText);
    return res.json({ recipe: payload, source });
  } catch (error) {
    return res.status(502).json({
      error: error.message || 'The recipe service is unavailable right now.'
    });
  }
});

app.listen(port, () => {
  console.log(`Recipe server listening on http://localhost:${port}`);
});
