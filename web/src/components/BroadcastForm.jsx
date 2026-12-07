import { useRef, useState } from 'react';
import { api } from '../api.js';

const MAX_BYTES = 50 * 1024 * 1024;

function today() {
  return new Date().toISOString().slice(0, 10);
}

export default function BroadcastForm({ onCreated }) {
  const [title, setTitle] = useState('');
  const [date, setDate] = useState(today);
  const [note, setNote] = useState('');
  const [file, setFile] = useState(null);
  const [status, setStatus] = useState({ state: 'idle', error: '' });
  const fileRef = useRef(null);

  async function handleSubmit(event) {
    event.preventDefault();
    if (!file) {
      setStatus({ state: 'idle', error: 'Pick a recording first.' });
      return;
    }
    if (file.size > MAX_BYTES) {
      setStatus({ state: 'idle', error: 'That recording is larger than 50 MB.' });
      return;
    }

    setStatus({ state: 'saving', error: '' });
    try {
      const data = await api.createBroadcast({ title: title.trim(), date, note: note.trim(), file });
      onCreated(data.broadcast);
      setTitle('');
      setDate(today());
      setNote('');
      setFile(null);
      if (fileRef.current) fileRef.current.value = '';
      setStatus({ state: 'idle', error: '' });
    } catch (error) {
      setStatus({ state: 'idle', error: error.message });
    }
  }

  return (
    <section className="plan-section broadcast-post">
      <div className="broadcasts-wrap broadcast-post__grid">
        <div>
          <p className="eyebrow">Post a broadcast · Owner</p>
          <h2 className="display plan-h2">
            Recorded,
            <br />
            <em>then posted.</em>
          </h2>
          <p className="plan-prose">
            Pick an audio file you recorded — a voice note from the trail, a longer dispatch — and
            give it a name. It appears here for anyone with the link.
          </p>
        </div>

        <form className="broadcast-form" onSubmit={handleSubmit}>
          <label className="field">
            <span className="mono-label">Title</span>
            <input
              type="text"
              value={title}
              maxLength={120}
              placeholder="Night one, Peach Creek"
              onChange={(event) => setTitle(event.target.value)}
            />
          </label>

          <label className="field">
            <span className="mono-label">Date recorded</span>
            <input type="date" value={date} onChange={(event) => setDate(event.target.value)} />
          </label>

          <label className="field field--wide">
            <span className="mono-label">Note — optional</span>
            <textarea
              rows={3}
              value={note}
              maxLength={600}
              placeholder="Where you were, what it was like."
              onChange={(event) => setNote(event.target.value)}
            />
          </label>

          <label className="field field--wide">
            <span className="mono-label">Recording — m4a, mp3, webm, ogg or wav</span>
            <input
              ref={fileRef}
              type="file"
              accept="audio/*"
              onChange={(event) => setFile(event.target.files?.[0] ?? null)}
            />
          </label>

          <div className="broadcast-form__actions">
            <button
              type="submit"
              className="btn btn--primary"
              disabled={status.state === 'saving' || !title.trim() || !file}
            >
              {status.state === 'saving' ? 'Posting…' : 'Post broadcast'}
            </button>
            <span className="broadcast-form__hint">Up to 50 MB · anyone can listen</span>
          </div>

          {status.error ? <p className="form-error">{status.error}</p> : null}
        </form>
      </div>
    </section>
  );
}
