import { useState } from 'react';
import './App.css';

const SealIcon = () => (
  <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
    <path
      d="M5 12.5L9.5 17L19 7"
      stroke="#FAF7F1"
      strokeWidth="2.4"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

function App() {
  const [name, setName] = useState('');
  const [offerLetter, setOfferLetter] = useState('');
  const [employeeName, setEmployeeName] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [showOfferLetter, setShowOfferLetter] = useState(false);

  const [summary, setSummary] = useState('');
  const [summarizing, setSummarizing] = useState(false);
  const [summaryError, setSummaryError] = useState('');

  const fetchOfferLetter = async () => {
    if (!name.trim()) {
      setError('Enter an employee name to continue.');
      return;
    }
    setLoading(true);
    setError('');
    setOfferLetter('');
    setSummary('');
    setSummaryError('');
    try {
      const response = await fetch(`/api/generate-offer/?name=${encodeURIComponent(name)}`);
      if (!response.ok) {
        const body = await response.json().catch(() => ({}));
        throw new Error(body.error || body.detail || `Request failed (${response.status}).`);
      }
      const data = await response.json();
      setOfferLetter(data.offer_letter || 'No offer letter was generated.');
      setEmployeeName(data.employee_details?.name || name);
      setShowOfferLetter(true);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const fetchSummary = async () => {
    setSummarizing(true);
    setSummaryError('');
    try {
      const response = await fetch('/api/summarize-offer/', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ offer_letter: offerLetter }),
      });
      if (!response.ok) {
        const body = await response.json().catch(() => ({}));
        throw new Error(body.error || body.detail || `Summary request failed (${response.status}).`);
      }
      const data = await response.json();
      setSummary(data.summary || 'No summary was returned.');
    } catch (err) {
      setSummaryError(err.message);
    } finally {
      setSummarizing(false);
    }
  };

  const downloadLetter = () => {
    const blob = new Blob([offerLetter], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    const safeName = (employeeName || 'offer-letter').trim().replace(/\s+/g, '_');
    link.href = url;
    link.download = `${safeName}_Offer_Letter.txt`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const goBack = () => {
    setShowOfferLetter(false);
    setOfferLetter('');
    setError('');
    setSummary('');
    setSummaryError('');
  };

  return (
    <div className="min-h-screen bg-paper text-ink font-sans flex items-center justify-center px-4 py-12">
      {!showOfferLetter ? (
        // ---------- Intake: letterhead-style card ----------
        <div className="w-full max-w-md">
          <div className="text-center mb-6">
            <p className="font-mono text-xs tracking-[0.25em] text-brass uppercase mb-3">
              Offer Letter Generator
            </p>
            <div className="w-10 h-px bg-brass mx-auto mb-5" />
            <h1 className="font-display text-3xl font-medium">Draft a new offer</h1>
            <p className="text-ink-soft text-sm mt-2">
              Enter a candidate's name to generate their letter.
            </p>
          </div>

          <div className="space-y-4">
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && fetchOfferLetter()}
              placeholder="Employee name"
              className="w-full bg-transparent border-b border-ink/20 focus:border-brass outline-none py-2 text-ink placeholder:text-ink-soft/60 transition-colors"
            />
            <button
              onClick={fetchOfferLetter}
              disabled={loading}
              className="w-full bg-ink text-paper py-2.5 rounded-sm hover:bg-brass-dark disabled:bg-ink/40 transition-colors text-sm tracking-wide"
            >
              {loading ? 'Generating…' : 'Generate Offer Letter'}
            </button>
          </div>

          {error && (
            <p className="text-seal text-sm mt-4 text-center">{error}</p>
          )}
        </div>
      ) : (
        // ---------- Result: two-column document view ----------
        <div className="w-full max-w-3xl grid md:grid-cols-[minmax(0,220px)_1fr] gap-8">
          {/* Left rail: candidate + actions */}
          <div className="space-y-6">
            <div>
              <p className="font-mono text-xs tracking-[0.2em] text-brass uppercase mb-1">
                Candidate
              </p>
              <p className="font-display text-xl">{employeeName}</p>
            </div>

            <div className="flex md:flex-col gap-2">
              <button
                onClick={fetchSummary}
                disabled={summarizing}
                className="flex-1 md:flex-none text-left text-sm border border-ink/15 rounded-sm px-3 py-2 hover:border-brass hover:text-brass-dark transition-colors disabled:opacity-50"
              >
                {summarizing ? 'Summarizing…' : summary ? 'Re-summarize' : 'Summarize'}
              </button>
              <button
                onClick={downloadLetter}
                className="flex-1 md:flex-none text-left text-sm border border-ink/15 rounded-sm px-3 py-2 hover:border-brass hover:text-brass-dark transition-colors"
              >
                Download .txt
              </button>
              <button
                onClick={goBack}
                className="flex-1 md:flex-none text-left text-sm text-ink-soft px-3 py-2 hover:text-ink transition-colors"
              >
                ← Back
              </button>
            </div>

            {summaryError && (
              <p className="text-seal text-xs">{summaryError}</p>
            )}

            {summary && (
              <div className="border-t border-ink/10 pt-4">
                <div className="flex items-center gap-2 mb-2">
                  <div className="seal shrink-0">
                    <SealIcon />
                  </div>
                  <p className="font-mono text-xs tracking-[0.2em] text-brass uppercase">
                    Summary
                  </p>
                </div>
                <p className="text-sm text-ink-soft leading-relaxed">{summary}</p>
              </div>
            )}
          </div>

          {/* Right: the letter itself, styled as paper */}
          <div className="deckle-edge bg-paper rounded-sm shadow-[0_8px_24px_rgba(28,35,43,0.12)] border border-ink/5 p-6 md:p-8">
            <pre className="whitespace-pre-wrap font-mono text-[13px] leading-relaxed text-ink">
              {offerLetter}
            </pre>
          </div>
        </div>
      )}
    </div>
  );
}

export default App;
