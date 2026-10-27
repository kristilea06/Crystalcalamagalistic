import { useState } from 'react';

const DIFFICULTIES = ['Easy', 'Moderate', 'Hard', 'Strenuous'];

function todayIso() {
  return new Date().toISOString().slice(0, 10);
}

export default function HikeForm({ initial, onSubmit, submitLabel = 'Save hike' }) {
  const totalMinutes = Number(initial?.durationMin ?? 0);

  const [values, setValues] = useState({
    title: initial?.title ?? '',
    date: initial?.date ?? todayIso(),
    location: initial?.location ?? '',
    distanceKm: initial?.distanceKm ?? '',
    elevationGainM: initial?.elevationGainM ?? '',
    difficulty: initial?.difficulty ?? 'Moderate',
    notes: initial?.notes ?? '',
  });
  const [hours, setHours] = useState(initial ? String(Math.floor(totalMinutes / 60)) : '');
  const [minutes, setMinutes] = useState(initial ? String(totalMinutes % 60) : '');
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [busy, setBusy] = useState(false);

  function update(field) {
    return (event) => setValues((current) => ({ ...current, [field]: event.target.value }));
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setFormError('');

    const durationMin = Number(hours || 0) * 60 + Number(minutes || 0);
    if (durationMin <= 0) {
      setErrors({ durationMin: 'Add how long you were out.' });
      return;
    }

    setBusy(true);
    try {
      await onSubmit({ ...values, durationMin });
    } catch (error) {
      setErrors(error.fields || {});
      setFormError(error.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <form className="hike-form" onSubmit={handleSubmit} noValidate>
      <div className="field field--wide">
        <label htmlFor="title">Hike name</label>
        <input id="title" value={values.title} onChange={update('title')} placeholder="Clouds Rest via Sunrise Lakes" aria-invalid={Boolean(errors.title)} />
        {errors.title ? <p className="field__error">{errors.title}</p> : null}
      </div>

      <div className="field">
        <label htmlFor="date">Date</label>
        <input id="date" type="date" value={values.date} onChange={update('date')} aria-invalid={Boolean(errors.date)} />
        {errors.date ? <p className="field__error">{errors.date}</p> : null}
      </div>

      <div className="field">
        <label htmlFor="difficulty">Difficulty</label>
        <select id="difficulty" value={values.difficulty} onChange={update('difficulty')}>
          {DIFFICULTIES.map((level) => (
            <option key={level} value={level}>
              {level}
            </option>
          ))}
        </select>
        {errors.difficulty ? <p className="field__error">{errors.difficulty}</p> : null}
      </div>

      <div className="field field--wide">
        <label htmlFor="location">Location</label>
        <input id="location" value={values.location} onChange={update('location')} placeholder="Yosemite National Park, CA" />
        {errors.location ? <p className="field__error">{errors.location}</p> : null}
      </div>

      <div className="field">
        <label htmlFor="distanceKm">Distance (km)</label>
        <input id="distanceKm" type="number" min="0" step="0.1" inputMode="decimal" value={values.distanceKm} onChange={update('distanceKm')} aria-invalid={Boolean(errors.distanceKm)} />
        {errors.distanceKm ? <p className="field__error">{errors.distanceKm}</p> : null}
      </div>

      <div className="field">
        <label htmlFor="elevationGainM">Elevation gain (m)</label>
        <input id="elevationGainM" type="number" min="0" step="10" inputMode="numeric" value={values.elevationGainM} onChange={update('elevationGainM')} aria-invalid={Boolean(errors.elevationGainM)} />
        {errors.elevationGainM ? <p className="field__error">{errors.elevationGainM}</p> : null}
      </div>

      <div className="field">
        <label htmlFor="hours">Time on trail</label>
        <div className="duration">
          <input id="hours" type="number" min="0" step="1" inputMode="numeric" value={hours} onChange={(e) => setHours(e.target.value)} placeholder="0" aria-label="Hours" />
          <span>h</span>
          <input id="minutes" type="number" min="0" max="59" step="5" inputMode="numeric" value={minutes} onChange={(e) => setMinutes(e.target.value)} placeholder="00" aria-label="Minutes" />
          <span>m</span>
        </div>
        {errors.durationMin ? <p className="field__error">{errors.durationMin}</p> : null}
      </div>

      <div className="field field--wide">
        <label htmlFor="notes">Field notes</label>
        <textarea id="notes" rows={5} value={values.notes} onChange={update('notes')} placeholder="Trail conditions, weather, wildlife, what you would change next time…" />
        {errors.notes ? <p className="field__error">{errors.notes}</p> : null}
      </div>

      {formError ? <p className="form-error">{formError}</p> : null}

      <div className="hike-form__actions">
        <button type="submit" className="btn btn--primary" disabled={busy}>
          {busy ? 'Saving…' : submitLabel}
        </button>
      </div>
    </form>
  );
}
