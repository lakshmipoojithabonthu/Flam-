import { useEffect, useRef, useState } from 'react'
import './App.css'
import { normalizeTrip } from './lib/tripUtils'

const defaultPrompt = 'Barcelona, 3 days, mix of museums and beaches'

function App() {
  const [prompt, setPrompt] = useState(defaultPrompt)
  const [trip, setTrip] = useState(null)
  const [status, setStatus] = useState('idle')
  const [error, setError] = useState('')
  const latestRequestRef = useRef(0)
  const abortRef = useRef(null)
  

  async function handleGenerate(eOrPrompt) {
    if (typeof eOrPrompt === 'object' && eOrPrompt?.preventDefault) eOrPrompt.preventDefault()
    const trimmed = (typeof eOrPrompt === 'string' ? eOrPrompt : prompt || '').trim()
    if (!trimmed) {
      setStatus('empty')
      setError('Please enter a trip prompt or destination.')
      return
    }

    if (abortRef.current) abortRef.current.abort()
    const reqId = latestRequestRef.current + 1
    latestRequestRef.current = reqId
    setStatus('loading')
    setError('')

    const controller = new AbortController()
    abortRef.current = controller

    try {
      const res = await fetch('/api/trip', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ prompt: trimmed }),
        signal: controller.signal
      })
      const contentType = res.headers.get('content-type') || ''
      let payload
      if (contentType.includes('application/json')) {
        payload = await res.json()
      } else {
        const text = await res.text()
        const snippet = text.slice(0, 300)
        throw new Error(`Server returned non-JSON response. First bytes: ${snippet}`)
      }
      if (!res.ok) throw new Error(payload.error || 'Trip service failed')

      const normalized = normalizeTrip(payload.trip)
      if (reqId !== latestRequestRef.current) return
      setTrip(normalized)
      setStatus('ready')
      try { localStorage.setItem('lastTrip', JSON.stringify(normalized)) } catch {}
    } catch (err) {
      if (controller.signal.aborted) return
      setStatus('error')
      setError(err.message || 'Could not generate trip')
    }
  }

  

  useEffect(() => {
    try {
      const saved = localStorage.getItem('lastTrip')
      if (saved) {
        setTrip(JSON.parse(saved))
        setStatus('ready')
        return
      }
    } catch {}
    // generate default on mount
    handleGenerate()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  function saveTrip(next) {
    setTrip(next)
    try { localStorage.setItem('lastTrip', JSON.stringify(next)) } catch {}
  }

  function addDay() {
    const next = { ...(trip || { title: 'New Trip', prompt }), days: (trip?.days || []).concat([{ title: `Day ${(trip?.days?.length || 0) + 1}`, summary: '', stops: [] }]) }
    saveTrip(next)
    setStatus('ready')
  }

  function removeDay(dayIdx) {
    const next = { ...trip, days: trip.days.filter((_, i) => i !== dayIdx) }
    saveTrip(next)
  }

  function moveDay(dayIdx, dir) {
    const days = trip.days.slice()
    const to = dayIdx + dir
    if (to < 0 || to >= days.length) return
    const item = days.splice(dayIdx, 1)[0]
    days.splice(to, 0, item)
    saveTrip({ ...trip, days })
  }

  function addStop(dayIdx, stop) {
    const days = trip.days.map((d, i) => i === dayIdx ? { ...d, stops: d.stops.concat([stop]) } : d)
    saveTrip({ ...trip, days })
  }

  function removeStop(dayIdx, stopIdx) {
    const days = trip.days.map((d, i) => i === dayIdx ? { ...d, stops: d.stops.filter((_, j) => j !== stopIdx) } : d)
    saveTrip({ ...trip, days })
  }

  function moveStop(dayIdx, stopIdx, dir) {
    const days = trip.days.map((d) => ({ ...d, stops: d.stops.slice() }))
    const stops = days[dayIdx].stops
    const to = stopIdx + dir
    if (to < 0 || to >= stops.length) return
    const item = stops.splice(stopIdx, 1)[0]
    stops.splice(to, 0, item)
    saveTrip({ ...trip, days })
  }

  function moveStopToDay(dayIdx, stopIdx, targetDayIdx) {
    if (targetDayIdx < 0 || targetDayIdx >= trip.days.length) return
    const days = trip.days.map((d) => ({ ...d, stops: d.stops.slice() }))
    const [item] = days[dayIdx].stops.splice(stopIdx, 1)
    days[targetDayIdx].stops.push(item)
    saveTrip({ ...trip, days })
  }

  return (
    <main className="app-shell">
      <section className="hero-card">
        <div className="hero-copy">
          <p className="eyebrow">Trip planner</p>
          <h1>Describe a trip — get a day-by-day itinerary.</h1>
          <p className="subtext">The AI returns structured JSON; edit stops, reorder days, and save locally.</p>
        </div>

        <form onSubmit={handleGenerate} className="input-card">
          <label htmlFor="prompt" className="input-label">Trip prompt</label>
          <textarea id="prompt" value={prompt} onChange={(e) => setPrompt(e.target.value)} rows={3} />
          <div style={{ display: 'flex', gap: 8 }}>
            <button type="submit">Generate itinerary</button>
            <button type="button" className="secondary-button" onClick={() => { setPrompt(defaultPrompt); handleGenerate(defaultPrompt) }}>Use example</button>
          </div>
        </form>
      </section>

      <section className="content-card">
        {status === 'loading' && <div className="state-panel loading"><h2>Generating itinerary…</h2></div>}
        {status === 'empty' && <div className="state-panel empty"><h2>Enter a trip prompt</h2><p>{error}</p></div>}
        {status === 'error' && <div className="state-panel error"><h2>Failed</h2><p>{error}</p><button className="secondary-button" onClick={handleGenerate}>Retry</button></div>}

        {status === 'ready' && trip && (
          <div>
            <h2>{trip.title}</h2>
            

            <div style={{ marginTop: 12 }}>
              <button onClick={addDay}>+ Add day</button>
              <button className="secondary-button" onClick={() => { localStorage.removeItem('lastTrip'); setTrip(null); setStatus('idle') }} style={{ marginLeft: 8 }}>Clear saved</button>
            </div>

            <div style={{ marginTop: 12, display: 'grid', gap: 12 }}>
              {trip.days.map((day, di) => (
                <div key={di} className="recipe-section">
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <h3 style={{ margin: 0 }}>{day.title}</h3>
                    <div style={{ marginLeft: 'auto', display: 'flex', gap: 8 }}>
                      <button onClick={() => moveDay(di, -1)} disabled={di === 0}>↑</button>
                      <button onClick={() => moveDay(di, 1)} disabled={di === trip.days.length - 1}>↓</button>
                      <button className="secondary-button" onClick={() => removeDay(di)}>Remove day</button>
                    </div>
                  </div>
                  {day.summary && <p>{day.summary}</p>}

                  <div style={{ display: 'grid', gap: 8 }}>
                    {day.stops.map((stop, si) => (
                      <div key={si} style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                        <div style={{ flex: 1 }}>
                          <strong>{stop.name}</strong> <small style={{ color: '#666' }}>{stop.time}</small>
                          {stop.notes && <div style={{ color: '#444' }}>{stop.notes}</div>}
                        </div>
                        <div style={{ display: 'flex', gap: 6 }}>
                          <button onClick={() => moveStop(di, si, -1)} disabled={si === 0}>↑</button>
                          <button onClick={() => moveStop(di, si, 1)} disabled={si === day.stops.length - 1}>↓</button>
                          <button onClick={() => moveStopToDay(di, si, di - 1)} disabled={di === 0}>← Day</button>
                          <button onClick={() => moveStopToDay(di, si, di + 1)} disabled={di === trip.days.length - 1}>Day →</button>
                          <button className="secondary-button" onClick={() => removeStop(di, si)}>Remove</button>
                        </div>
                      </div>
                    ))}
                  </div>

                  <AddStopForm onAdd={(s) => addStop(di, s)} />
                </div>
              ))}
            </div>
          </div>
        )}
      </section>
    </main>
  )
}

function AddStopForm({ onAdd }) {
  const [name, setName] = useState('')
  const [time, setTime] = useState('')
  const [notes, setNotes] = useState('')

  function submit(e) {
    e.preventDefault()
    if (!name.trim()) return
    onAdd({ name: name.trim(), time: time.trim(), notes: notes.trim() })
    setName(''); setTime(''); setNotes('')
  }

  return (
    <form onSubmit={submit} style={{ marginTop: 8, display: 'flex', gap: 8 }}>
      <input placeholder="Stop name" value={name} onChange={(e) => setName(e.target.value)} />
      <input placeholder="Time (e.g. Morning)" value={time} onChange={(e) => setTime(e.target.value)} />
      <input placeholder="Notes" value={notes} onChange={(e) => setNotes(e.target.value)} />
      <button type="submit">Add</button>
    </form>
  )
}

export default App
