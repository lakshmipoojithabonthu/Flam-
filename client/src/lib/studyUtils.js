export function normalizeStudy(raw) {
  if (!raw || typeof raw !== 'object') {
    throw new Error('Empty study response');
  }

  const title = typeof raw.title === 'string' && raw.title.trim() ? raw.title.trim() : `Study: ${raw.topic || 'Topic'}`;
  const topic = typeof raw.topic === 'string' && raw.topic.trim() ? raw.topic.trim() : 'Topic';

  const cards = Array.isArray(raw.cards)
    ? raw.cards
        .map((c) => {
          if (typeof c === 'string') {
            const parts = c.split('::');
            return { q: parts[0].trim(), a: (parts[1] || '').trim() };
          }
          if (c && typeof c === 'object') {
            return { q: String(c.q || c.question || '').trim() || 'Q', a: String(c.a || c.answer || '').trim() || 'A' };
          }
          return null;
        })
        .filter(Boolean)
    : [];

  const quiz = Array.isArray(raw.quiz)
    ? raw.quiz
        .map((q) => {
          if (typeof q === 'string') {
            return { id: undefined, question: q, options: [], answerIndex: undefined };
          }
          if (q && typeof q === 'object') {
            return {
              id: q.id ?? undefined,
              question: String(q.question || q.q || '').trim() || 'Question',
              options: Array.isArray(q.options) ? q.options.map(String) : [],
              answerIndex: Number.isFinite(Number(q.answer)) ? Number(q.answer) : (Number.isFinite(Number(q.answerIndex)) ? Number(q.answerIndex) : undefined)
            };
          }
          return null;
        })
        .filter(Boolean)
    : [];

  if (!cards.length && !quiz.length) {
    throw new Error('Study content incomplete');
  }

  return { title, topic, cards, quiz };
}
