import { useRef, useState } from 'react';
import { api } from '../api.js';

const MAX_BYTES = 50 * 1024 * 1024;

function today() {
  return new Date().toISOString().slice(0, 10);
}

export default function BroadcastForm({ onCreated }) {
  const [mode, setMode] = useState('audio');
  const [title, setTitle] = useState('');
  const [date, setDate] = useState(today);
  const [note, setNote] = useState('');
  const [file, setFile] = useState(null);
  const [url, setUrl] = useState('');
  const [status, setStatus] = useState({ state: 'idle', error: '' });
  const fileRef = useRef(null);

  const ready = title.trim() && (mode === 'link' ? url.trim() : file);

  async function handleSubmit(event) {
    event.preventDefault();

    if (mode === 'link') {
      if (!url.trim()) {
        setStatus({ state: 'idle', error: 'Paste the video link first.' });
        return;
      }
    } else {
      if (!file) {
        setStatus({ state: 'idle', error: 'Pick a recording first.' });
        return;
      }
      if (file.size > MAX_BYTES) {
        setStatus({ state: 'idle', error: 'That recording is larger than 50 MB.' });
        return;
      }
    }

    setStatus({ state: 'saving', error: '' });
    try {
      const data =
        mode === 'link'
          ? await api.createLinkBroadcast({
              title: title.trim(),
              date,
              note: note.trim(),
              url: url.trim(),
            })
          : await api.createBroadcast({ title: title.trim(), date, note: note.trim(), file });

      onCreated(data.broadcast);
      setTitle('');
      setDate(today());
      setNote('');
      setUrl('');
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
            Pick an audio file you recorded, or paste the link of a Loom or YouTube video you
            already made. Either way it appears here for anyone with the link.
          </p>
        </div>

        <form className="broadcast-form" onSubmit={handleSubmit}>
          <div className="broadcast-mode" role="group" aria-label="Broadcast source">
            <button
              type="button"
              className={mode === 'audio' ? 'is-active' : ''}
              onClick={() => setMode('audio')}
            >
              Upload audio
            </button>
            <button
              type="button"
              className={mode === 'link' ? 'is-active' : ''}
              onClick={() => setMode('link')}
            >
              Video link
            </button>
          </div>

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
            <span className="mono-label">Note</span>
            <textarea
              rows={3}
              value={note}
              maxLength={600}
              placeholder="Where you were, what it was like."
              onChange={(event) => setNote(event.target.value)}
            />
          </label>

          {mode === 'link' ? (
            <label className="field field--wide" key="link">
              <span className="mono-label">Loom or YouTube link</span>
              <input
                type="url"
                value={url}
                placeholder="https://www.loom.com/share/… or https://youtu.be/…"
                onChange={(event) => setUrl(event.target.value)}
              />
            </label>
          ) : (
            <label className="field field--wide" key="file">
              <span className="mono-label">Recording — m4a, mp3, webm, ogg or wav</span>
              <input
                ref={fileRef}
                type="file"
                accept="audio/*"
                onChange={(event) => setFile(event.target.files?.[0] ?? null)}
              />
            </label>
          )}

          <div className="broadcast-form__actions">
            <button
              type="submit"
              className="btn btn--primary"
              disabled={status.state === 'saving' || !ready}
            >
              {status.state === 'saving' ? 'Posting…' : 'Post broadcast'}
            </button>
            <span className="broadcast-form__hint">
              {mode === 'link' ? 'Anyone with the link can watch' : 'Up to 50 MB · anyone can listen'}
            </span>
          </div>

          {status.error ? <p className="form-error">{status.error}</p> : null}
        </form>
      </div>
    </section>
  );
}
