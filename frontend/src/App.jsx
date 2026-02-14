import { useState } from 'react'
import './index.css'

function App() {
  const [transcript, setTranscript] = useState('')
  const [result, setResult] = useState(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)

  async function handleAnalyze() {
    setError(null)
    setResult(null)
    setLoading(true)
    try {
      const res = await fetch('/api/analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ transcript }),
      })
      const data = await res.json()
      if (!res.ok) {
        setError(data)
        setResult(null)
      } else {
        setResult(data)
        setError(null)
      }
    } catch (err) {
      setError({ error: 'Request failed', message: err.message })
      setResult(null)
    } finally {
      setLoading(false)
    }
  }

  const output = error ?? result

  return (
    <div className="app">
      <h1>Clinic Phone Assistant</h1>
      <label className="label">Call transcript</label>
      <textarea
        className="textarea"
        value={transcript}
        onChange={(e) => setTranscript(e.target.value)}
        placeholder="Paste call transcript here..."
        rows={8}
      />
      <button
        className="button"
        onClick={handleAnalyze}
        disabled={loading || !transcript.trim()}
      >
        {loading ? 'Analyzing…' : 'Analyze Call'}
      </button>
      {output != null && (
        <div className="output-section">
          <label className="label">Result</label>
          <pre className="output">{JSON.stringify(output, null, 2)}</pre>
        </div>
      )}
    </div>
  )
}

export default App
