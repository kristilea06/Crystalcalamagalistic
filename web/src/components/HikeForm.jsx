import { useState } from 'react';

const DIFFICULTIES = ['Easy', 'Moderate', 'Hard', 'Strenuous'];
const MAX_GPX_BYTES = 6_000_000;

function todayIso() {
  return new Date().toISOString().slice(0, 10);
}

function blankStop() {
  return { time: '', name: '', note: '' };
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
    description: initial?.description ?? '',
    notes: initial?.notes ?? '',
  });
  const [hours, setHours] = useState(initial ? String(Math.floor(totalMinutes / 60)) : '');
  const [minutes, setMinutes] = useState(initial ? String(totalMinutes % 60) : '');
  const [stops, setStops] = useState(() =>
    initial?.itinerary?.length
      ? initial.itinerary.map((stop) => ({ time: stop.time ?? '', name: stop.name ?? '', note: stop.note ?? '' }))
      : [blankStop()],
  );
  const [routeGpx, setRouteGpx] = useState('');
  const [routeFileName, setRouteFileName] = useState('');
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [busy, setBusy] = useState(false);

  function update(field) {
    return (event) => setValues((current) => ({ ...current, [field]: event.target.value }));
  }

  function updateStop(index, field) {
    return (event) =>
      setStops((current) => current.map((stop, i) => (i === index ? { ...stop, [field]: event.target.value } : stop)));
  }

  function addStop() {
    setStops((current) => [...current, blankStop()]);
  }

  function removeStop(index) {
    setStops((current) => (current.length === 1 ? [blankStop()] : current.filter((_, i) => i !== index)));
  }

  async function handleFile(event) {
    const file = event.target.files?.[0];
    if (!file) return;
    if (file.size > MAX_GPX_BYTES) {
      setErrors((current) => ({ ...current, routeGpx: 'That track file is larger than 6 MB.' }));
      return;
    }
    const text = await file.text();
    setRouteGpx(text);
    setRouteFileName(file.name);
    setErrors((current) => {
      const { routeGpx: _ignored, ...rest } = current;
      return rest;
    });
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setFormError('');

    const durationMin = Number(hours || 0) * 60 + Number(minutes || 0);
    if (durationMin <= 0) {
      setErrors({ durationMin: 'Add how long you were out.' });
      return;
    }

    const itinerary = stops
      .map((stop) => ({ time: stop.time.trim(), name: stop.name.trim(), note: stop.note.trim() }))
      .filter((stop) => stop.time || stop.name || stop.note);

    setBusy(true);
    try {
      await onSubmit({ ...values, durationMin, itinerary, ...(routeGpx ? { routeGpx } : {}) });
    } catch (error) {
      setErrors(error.fields || {});
      setFormError(error.message);
    } finally {
      setBusy(false);
    }
  }

  const existingRoute = initial?.route;
  let routeHint = 'Optional. Export the track from your watch or phone and attach the .gpx file.';
  if (routeFileName) {
    routeHint = `${routeFileName} attached (${Math.max(1, Math.round(routeGpx.length / 1024))} KB).`;
  } else if (existingRoute?.points?.length) {
    routeHint = `Track on file: ${existingRoute.points.length} points${
      existingRoute.distanceKm ? ` · ${existingRoute.distanceKm} km` : ''
    }. Choose a file to replace it.`;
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

      <div className="field field--wide">
        <label htmlFor="description">About this hike</label>
        <textarea
          id="description"
          rows={4}
          value={values.description}
          onChange={update('description')}
          placeholder="What the hike is like: the climb, the terrain, the views, when to start."
          aria-invalid={Boolean(errors.description)}
        />
        {errors.description ? <p className="field__error">{errors.description}</p> : null}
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

      <div className="field">
        <label htmlFor="gpx">GPX track</label>
        <div className="gpx-field">
          <input id="gpx" type="file" accept=".gpx,application/gpx+xml,text/xml" onChange={handleFile} aria-invalid={Boolean(errors.routeGpx)} />
        </div>
        <p className="gpx-field__hint">{routeHint}</p>
        {errors.routeGpx ? <p className="field__error">{errors.routeGpx}</p> : null}
      </div>

      <fieldset className="field field--wide itinerary-editor">
        <legend>Itinerary</legend>
        <p className="itinerary-editor__hint">Optional. Add the stops of the day in order — the home page shows them as a timeline.</p>
        {stops.map((stop, index) => (
          <div className="itinerary-editor__row" key={index}>
            <input
              value={stop.time}
              onChange={updateStop(index, 'time')}
              placeholder="7:30 AM"
              aria-label={`Stop ${index + 1} time`}
              className="itinerary-editor__time"
            />
            <input
              value={stop.name}
              onChange={updateStop(index, 'name')}
              placeholder="Trailhead"
              aria-label={`Stop ${index + 1} name`}
              className="itinerary-editor__name"
            />
            <input
              value={stop.note}
              onChange={updateStop(index, 'note')}
              placeholder="Note (optional)"
              aria-label={`Stop ${index + 1} note`}
              className="itinerary-editor__note"
            />
            <button type="button" className="btn btn--ghost btn--small" onClick={() => removeStop(index)}>
              Remove
            </button>
          </div>
        ))}
        <button type="button" className="btn btn--ghost btn--small" onClick={addStop}>
          Add stop
        </button>
        {errors.itinerary ? <p className="field__error">{errors.itinerary}</p> : null}
      </fieldset>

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
