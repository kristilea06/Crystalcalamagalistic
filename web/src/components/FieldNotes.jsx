import { useState } from 'react';
import { api } from '../api.js';

function formatWhen(value) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  return date.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' });
}

export default function FieldNotes({ notes, owner, onAdded, onDeleted }) {
  const [name, setName] = useState('');
  const [body, setBody] = useState('');
  const [status, setStatus] = useState({ state: 'idle', error: '' });

  async function handleSubmit(event) {
    event.preventDefault();
    if (!body.trim()) return;
    setStatus({ state: 'saving', error: '' });
    try {
      const data = await api.addPlanNote({ name: name.trim(), body: body.trim() });
      onAdded(data.note);
      setBody('');
      setStatus({ state: 'idle', error: '' });
    } catch (error) {
      setStatus({ state: 'idle', error: error.message });
    }
  }

  async function handleDelete(id) {
    if (!window.confirm('Remove this field note?')) return;
    try {
      await api.deletePlanNote(id);
      onDeleted(id);
    } catch (error) {
      setStatus({ state: 'idle', error: error.message });
    }
  }

  return (
    <section className="plan-section plan-notes-section">
      <div className="plan-wrap plan-notes__grid">
        <div>
          <p className="eyebrow">Field notes · Anyone</p>
          <h2 className="display plan-h2">
            Leave a line
            <br />
            <em>in the margin.</em>
          </h2>
          <p className="plan-prose">
            Notes are open to anyone with the link — a question, a better hang spot, a warning
            worth passing on. The plan itself stays with the owner.
          </p>

          <form className="plan-note-form" onSubmit={handleSubmit}>
            <label className="field">
              <span className="mono-label">Your name — optional</span>
              <input
                type="text"
                value={name}
                maxLength={60}
                placeholder="A visitor"
                onChange={(event) => setName(event.target.value)}
              />
            </label>
            <label className="field field--wide">
              <span className="mono-label">Note</span>
              <textarea
                rows={4}
                value={body}
                maxLength={500}
                placeholder="What should the next reader know?"
                onChange={(event) => setBody(event.target.value)}
              />
            </label>
            <div className="plan-note-form__actions">
              <button type="submit" className="btn btn--primary" disabled={status.state === 'saving' || !body.trim()}>
                {status.state === 'saving' ? 'Adding…' : 'Add note'}
              </button>
              <span className="plan-note-form__count">{body.length}/500</span>
            </div>
            {status.error ? <p className="form-error">{status.error}</p> : null}
          </form>
        </div>

        <div className="plan-notes">
          <p className="mono-label mono-label--brass">
            {notes.length === 0 ? 'No field notes yet' : `${notes.length} ${notes.length === 1 ? 'note' : 'notes'} in the margin`}
          </p>
          {notes.length === 0 ? (
            <p className="plan-notes__empty">Be the first to leave one.</p>
          ) : (
            <ul>
              {notes.map((note) => (
                <li key={note.id} className="plan-fieldnote">
                  <div className="plan-fieldnote__head">
                    <span className="plan-fieldnote__name">{note.name}</span>
                    <span className="plan-fieldnote__when">{formatWhen(note.createdAt)}</span>
                  </div>
                  <p className="plan-fieldnote__body">{note.body}</p>
                  {owner ? (
                    <button
                      type="button"
                      className="plan-fieldnote__delete"
                      onClick={() => handleDelete(note.id)}
                    >
                      Delete
                    </button>
                  ) : null}
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </section>
  );
}
