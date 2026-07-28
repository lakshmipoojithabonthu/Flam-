export function normalizeTrip(raw) {
  if (!raw || typeof raw !== 'object') throw new Error('Empty trip response')

  const title = typeof raw.title === 'string' && raw.title.trim() ? raw.title.trim() : `Trip plan`
  const prompt = typeof raw.prompt === 'string' ? raw.prompt : ''

  const days = Array.isArray(raw.days)
    ? raw.days
        .map((d, idx) => {
          if (!d) return null
          const dayTitle = d.title || `Day ${idx + 1}`
          const summary = d.summary || ''
          const stops = Array.isArray(d.stops)
            ? d.stops
                .map((s) => {
                  if (!s) return null
                  return {
                    name: String(s.name || s.title || '').trim() || 'Stop',
                    time: String(s.time || '').trim(),
                    notes: String(s.notes || s.description || '').trim()
                  }
                })
                .filter(Boolean)
            : []
          return { title: dayTitle, summary, stops }
        })
        .filter(Boolean)
    : []

  if (!days.length) throw new Error('Trip data incomplete')

  return { title, prompt, days }
}
