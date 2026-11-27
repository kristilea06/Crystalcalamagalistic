import { useEffect, useState } from 'react';
import { api } from '../api.js';
import { Link, navigate } from '../router.jsx';

// --- small form primitives ---------------------------------------------------

function Text({ label, value, onChange, wide = false }) {
  return (
    <label className={`field${wide ? ' field--wide' : ''}`}>
      <span className="mono-label">{label}</span>
      <input type="text" value={value ?? ''} onChange={(event) => onChange(event.target.value)} />
    </label>
  );
}

function Area({ label, value, onChange, rows = 3, wide = true }) {
  return (
    <label className={`field${wide ? ' field--wide' : ''}`}>
      <span className="mono-label">{label}</span>
      <textarea rows={rows} value={value ?? ''} onChange={(event) => onChange(event.target.value)} />
    </label>
  );
}

function Lines({ label, value, onChange, hint, rows = 4 }) {
  return (
    <label className="field field--wide">
      <span className="mono-label">{label}</span>
      <textarea
        rows={rows}
        value={(value || []).join('\n')}
        onChange={(event) => onChange(event.target.value.split('\n').map((line) => line.trim()).filter(Boolean))}
      />
      {hint ? <span className="plan-edit__hint">{hint}</span> : null}
    </label>
  );
}

function Pairs({ label, value, onChange, hint, rows = 5, nameKey = 'name', valueKey = 'value' }) {
  const lines = (value || []).map((item) => `${item[nameKey]} | ${item[valueKey]}`);
  return (
    <label className="field field--wide">
      <span className="mono-label">{label}</span>
      <textarea
        rows={rows}
        value={lines.join('\n')}
        onChange={(event) =>
          onChange(
            event.target.value
              .split('\n')
              .map((line) => line.split('|'))
              .filter((parts) => parts[0]?.trim())
              .map((parts) => ({
                [nameKey]: parts[0].trim(),
                [valueKey]: (parts[1] || '').trim(),
              })),
          )
        }
      />
      {hint ? <span className="plan-edit__hint">{hint}</span> : null}
    </label>
  );
}

function Block({ title, children }) {
  return (
    <section className="plan-edit__block">
      <h2 className="plan-edit__title">{title}</h2>
      <div className="plan-edit__fields">{children}</div>
    </section>
  );
}

// --- page -------------------------------------------------------------------

export default function PlanEditorPage({ owner }) {
  const [plan, setPlan] = useState(null);
  const [state, setState] = useState({ status: 'loading', error: '', saving: false });

  useEffect(() => {
    let alive = true;
    api
      .getPlan()
      .then((data) => {
        if (alive) setPlan(data.plan);
      })
      .catch((error) => {
        if (alive) setState({ status: 'error', error: error.message, saving: false });
      });
    return () => {
      alive = false;
    };
  }, []);

  function set(path, value) {
    const parts = Array.isArray(path) ? path : String(path).split('.');
    setPlan((current) => {
      const next = structuredClone(current);
      let node = next;
      for (let i = 0; i < parts.length - 1; i += 1) node = node[parts[i]];
      node[parts[parts.length - 1]] = value;
      return next;
    });
  }

  async function handleSave(event) {
    event.preventDefault();
    setState((current) => ({ ...current, saving: true, error: '' }));
    try {
      await api.updatePlan(plan);
      navigate('/plan');
    } catch (error) {
      setState({ status: 'ready', error: error.message, saving: false });
    }
  }

  if (owner === false) {
    return (
      <div className="page page--narrow">
        <div className="gate">
          <p className="eyebrow">Owner only</p>
          <h1 className="display">This page is written by one person.</h1>
          <p>The plan can be read by anyone, but only the owner can change it.</p>
          <Link to="/login" className="btn btn--primary">
            Owner sign in
          </Link>
        </div>
      </div>
    );
  }

  if (!plan) {
    return (
      <div className="page">
        {state.status === 'error' ? (
          <p className="form-error">Could not load the plan: {state.error}</p>
        ) : (
          <p className="mono-label">Loading the plan…</p>
        )}
      </div>
    );
  }

  return (
    <div className="page page--narrow">
      <Link to="/plan" className="back-link">
        ← Back to the field book
      </Link>

      <header className="page__intro">
        <p className="eyebrow">Owner edit</p>
        <h1 className="display page__title">Rewrite the plan.</h1>
        <p className="muted">
          Only you can save these changes. Visitors still see the plan read-only, and anyone can
          leave field notes.
        </p>
      </header>

      <form className="plan-edit" onSubmit={handleSave}>
        <Block title="Cover">
          <Text label="Series line" value={plan.series} onChange={(v) => set('series', v)} />
          <Text label="Issue" value={plan.issue} onChange={(v) => set('issue', v)} />
          <Text label="Kicker" value={plan.kicker} onChange={(v) => set('kicker', v)} wide />
          <Text label="Title" value={plan.title} onChange={(v) => set('title', v)} />
          <Text label="Subtitle" value={plan.subtitle} onChange={(v) => set('subtitle', v)} />
          <Text label="Dates" value={plan.dates} onChange={(v) => set('dates', v)} />
          <Area label="Standfirst" value={plan.standfirst} onChange={(v) => set('standfirst', v)} rows={2} />
          <Lines label="Badges — one per line" value={plan.badges} onChange={(v) => set('badges', v)} rows={2} />
          <Lines label="Facts — one per line" value={plan.tags} onChange={(v) => set('tags', v)} rows={3} />
        </Block>

        <Block title="Why start here">
          <Text label="Eyebrow" value={plan.why.eyebrow} onChange={(v) => set('why', { ...plan.why, eyebrow: v })} />
          <Text label="Heading" value={plan.why.heading} onChange={(v) => set('why', { ...plan.why, heading: v })} />
          <Text
            label="Heading accent"
            value={plan.why.headingAccent}
            onChange={(v) => set('why', { ...plan.why, headingAccent: v })}
          />
          <Area
            label="Paragraphs — leave a blank line between them"
            value={plan.why.paragraphs.join('\n\n')}
            rows={6}
            onChange={(v) => set('why', { ...plan.why, paragraphs: v.split(/\n{2,}/).map((p) => p.trim()).filter(Boolean) })}
          />
          <Text
            label="Aside title"
            value={plan.why.asideTitle}
            onChange={(v) => set('why', { ...plan.why, asideTitle: v })}
            wide
          />
          <Area label="Aside" value={plan.why.aside} onChange={(v) => set('why', { ...plan.why, aside: v })} rows={2} />
          <Text label="Photo caption" value={plan.why.caption} onChange={(v) => set('why', { ...plan.why, caption: v })} wide />
        </Block>

        <Block title="Itinerary">
          <Text label="Eyebrow" value={plan.itinerary.eyebrow} onChange={(v) => set('itinerary', { ...plan.itinerary, eyebrow: v })} />
          <Text label="Heading" value={plan.itinerary.heading} onChange={(v) => set('itinerary', { ...plan.itinerary, heading: v })} />
          <Text
            label="Heading accent"
            value={plan.itinerary.headingAccent}
            onChange={(v) => set('itinerary', { ...plan.itinerary, headingAccent: v })}
          />
          <Area label="Lead" value={plan.itinerary.lead} onChange={(v) => set('itinerary', { ...plan.itinerary, lead: v })} rows={2} />
          <Area
            label="Food sheet note"
            value={plan.itinerary.planNote}
            onChange={(v) => set('itinerary', { ...plan.itinerary, planNote: v })}
            rows={2}
          />
          <Lines
            label="Food sheet tags — one per line"
            value={plan.itinerary.planTags}
            onChange={(v) => set('itinerary', { ...plan.itinerary, planTags: v })}
            rows={3}
          />

          {plan.itinerary.days.map((day, index) => (
            <fieldset key={index} className="plan-edit__day">
              <legend>Day {day.no}</legend>
              <Text label="Date" value={day.date} onChange={(v) => set(`itinerary.days.${index}.date`, v)} />
              <Text label="Day number" value={day.no} onChange={(v) => set(`itinerary.days.${index}.no`, v)} />
              <Text label="Title" value={day.title} onChange={(v) => set(`itinerary.days.${index}.title`, v)} wide />
              <Text label="Miles" value={day.miles} onChange={(v) => set(`itinerary.days.${index}.miles`, v)} wide />
              <Area label="Body" value={day.body} onChange={(v) => set(`itinerary.days.${index}.body`, v)} rows={5} />
              <Pairs
                label="Meals — Meal | Dish"
                value={day.meals}
                onChange={(v) => set(`itinerary.days.${index}.meals`, v)}
                rows={4}
                nameKey="label"
                hint="One meal per line, split with a pipe: Breakfast | Eggs and cheddar"
              />
              <Area label="Day note" value={day.note} onChange={(v) => set(`itinerary.days.${index}.note`, v)} rows={2} />
              <Text label="Stove note" value={day.stove} onChange={(v) => set(`itinerary.days.${index}.stove`, v)} wide />
            </fieldset>
          ))}
        </Block>

        <Block title="Grocery list">
          <Text label="Eyebrow" value={plan.shopping.eyebrow} onChange={(v) => set('shopping', { ...plan.shopping, eyebrow: v })} />
          <Text label="Heading" value={plan.shopping.heading} onChange={(v) => set('shopping', { ...plan.shopping, heading: v })} />
          <Area label="Lead" value={plan.shopping.lead} onChange={(v) => set('shopping', { ...plan.shopping, lead: v })} rows={2} />
          <Area label="Italic note" value={plan.shopping.note} onChange={(v) => set('shopping', { ...plan.shopping, note: v })} rows={2} />
          <Area
            label="Footnote"
            value={plan.shopping.footnote}
            onChange={(v) => set('shopping', { ...plan.shopping, footnote: v })}
            rows={2}
          />
          <Pairs
            label="Totals — Label | Amount"
            nameKey="label"
            value={plan.shopping.totals}
            onChange={(v) => set('shopping', { ...plan.shopping, totals: v })}
            rows={4}
          />
          <Pairs
            label="Extras — Label | Amount"
            nameKey="label"
            value={plan.shopping.extras}
            onChange={(v) => set('shopping', { ...plan.shopping, extras: v })}
            rows={3}
          />

          {plan.shopping.groups.map((group, index) => (
            <fieldset key={index} className="plan-edit__day">
              <legend>{group.title || `Group ${index + 1}`}</legend>
              <Text
                label="Group title"
                value={group.title}
                onChange={(v) => set(`shopping.groups.${index}.title`, v)}
                wide
              />
              <Pairs
                label="Items — Item | Price"
                value={group.items}
                onChange={(v) => set(`shopping.groups.${index}.items`, v)}
                rows={5}
              />
            </fieldset>
          ))}
        </Block>

        <Block title="Kitchen prep & wood stove">
          <Text label="Eyebrow" value={plan.prep.eyebrow} onChange={(v) => set('prep', { ...plan.prep, eyebrow: v })} />
          <Text label="Heading" value={plan.prep.heading} onChange={(v) => set('prep', { ...plan.prep, heading: v })} />
          <Pairs
            label="Kitchen prep — Ingredient | Note"
            value={plan.prep.kitchen}
            onChange={(v) => set('prep', { ...plan.prep, kitchen: v })}
            rows={7}
          />
          <Lines
            label="Wood stove rules — one per line"
            value={plan.prep.stove}
            onChange={(v) => set('prep', { ...plan.prep, stove: v })}
            rows={7}
          />
          <Area
            label="Leave No Trace"
            value={plan.prep.leaveNoTrace}
            onChange={(v) => set('prep', { ...plan.prep, leaveNoTrace: v })}
            rows={2}
          />
        </Block>

        <Block title="Gear">
          <Text label="Eyebrow" value={plan.gear.eyebrow} onChange={(v) => set('gear', { ...plan.gear, eyebrow: v })} />
          <Text label="Heading" value={plan.gear.heading} onChange={(v) => set('gear', { ...plan.gear, heading: v })} />
          <Text
            label="Heading accent"
            value={plan.gear.headingAccent}
            onChange={(v) => set('gear', { ...plan.gear, headingAccent: v })}
          />
          <Text label="Photo caption" value={plan.gear.caption} onChange={(v) => set('gear', { ...plan.gear, caption: v })} wide />
          <Text label="Count line" value={plan.gear.count} onChange={(v) => set('gear', { ...plan.gear, count: v })} wide />
          <Pairs
            label="Loaded weights — Label | Amount"
            nameKey="label"
            value={plan.gear.weights}
            onChange={(v) => set('gear', { ...plan.gear, weights: v })}
            rows={4}
          />
          <Pairs
            label="Gear items — Item | Weight"
            value={plan.gear.items}
            onChange={(v) => set('gear', { ...plan.gear, items: v })}
            rows={10}
          />
          <Area label="Footnote" value={plan.gear.footnote} onChange={(v) => set('gear', { ...plan.gear, footnote: v })} rows={2} />
          <Lines
            label="Gear notes — one per line"
            value={plan.gear.notes}
            onChange={(v) => set('gear', { ...plan.gear, notes: v })}
            rows={4}
          />
        </Block>

        <Block title="Solo safety">
          <Text label="Eyebrow" value={plan.safety.eyebrow} onChange={(v) => set('safety', { ...plan.safety, eyebrow: v })} />
          <Text label="Heading" value={plan.safety.heading} onChange={(v) => set('safety', { ...plan.safety, heading: v })} />
          <Text
            label="Heading accent"
            value={plan.safety.headingAccent}
            onChange={(v) => set('safety', { ...plan.safety, headingAccent: v })}
          />
          <Lines
            label="Safety rules — one per line"
            value={plan.safety.items}
            onChange={(v) => set('safety', { ...plan.safety, items: v })}
            rows={5}
          />
          <Text
            label="Skin note title"
            value={plan.safety.skin.title}
            onChange={(v) => set('safety', { ...plan.safety, skin: { ...plan.safety.skin, title: v } })}
          />
          <Area
            label="Skin note body"
            value={plan.safety.skin.body}
            onChange={(v) => set('safety', { ...plan.safety, skin: { ...plan.safety.skin, body: v } })}
            rows={3}
          />
          <Lines
            label="Skin note tags — one per line"
            value={plan.safety.skin.tags}
            onChange={(v) => set('safety', { ...plan.safety, skin: { ...plan.safety.skin, tags: v } })}
            rows={3}
          />
          <Text
            label="Skin note footer"
            value={plan.safety.skin.footer}
            onChange={(v) => set('safety', { ...plan.safety, skin: { ...plan.safety.skin, footer: v } })}
            wide
          />
        </Block>

        <Block title="Epilogue">
          <Text label="Eyebrow" value={plan.epilogue.eyebrow} onChange={(v) => set('epilogue', { ...plan.epilogue, eyebrow: v })} />
          <Area label="Quote" value={plan.epilogue.quote} onChange={(v) => set('epilogue', { ...plan.epilogue, quote: v })} rows={2} />
          <Area label="Body" value={plan.epilogue.body} onChange={(v) => set('epilogue', { ...plan.epilogue, body: v })} rows={3} />
          <Text
            label="Footer left"
            value={plan.epilogue.footerLeft}
            onChange={(v) => set('epilogue', { ...plan.epilogue, footerLeft: v })}
          />
          <Text
            label="Footer right"
            value={plan.epilogue.footerRight}
            onChange={(v) => set('epilogue', { ...plan.epilogue, footerRight: v })}
          />
        </Block>

        {state.error ? <p className="form-error">{state.error}</p> : null}

        <div className="plan-edit__actions">
          <button type="submit" className="btn btn--primary" disabled={state.saving}>
            {state.saving ? 'Saving…' : 'Save the plan'}
          </button>
          <Link to="/plan" className="btn btn--ghost">
            Cancel
          </Link>
        </div>
      </form>
    </div>
  );
}
