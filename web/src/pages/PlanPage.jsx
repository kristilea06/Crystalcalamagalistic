import { useEffect, useState } from 'react';
import { api } from '../api.js';
import { Link } from '../router.jsx';
import FieldNotes from '../components/FieldNotes.jsx';

function SectionHead({ eyebrow, heading, accent, lead }) {
  return (
    <div className="plan-head">
      <div>
        <p className="eyebrow">{eyebrow}</p>
        <h2 className="display plan-h2">
          {heading}
          {accent ? (
            <>
              <br />
              <em>{accent}</em>
            </>
          ) : null}
        </h2>
      </div>
      {lead ? <p className="plan-lead">{lead}</p> : null}
    </div>
  );
}

export default function PlanPage({ owner }) {
  const [state, setState] = useState({ status: 'loading', plan: null, notes: [], error: '' });

  useEffect(() => {
    let alive = true;
    api
      .getPlan()
      .then((data) => {
        if (alive) setState({ status: 'ready', plan: data.plan, notes: data.notes || [], error: '' });
      })
      .catch((error) => {
        if (alive) setState({ status: 'error', plan: null, notes: [], error: error.message });
      });
    return () => {
      alive = false;
    };
  }, []);

  if (state.status === 'loading') {
    return (
      <div className="page">
        <p className="mono-label">Loading the field book…</p>
      </div>
    );
  }

  if (state.status === 'error') {
    return (
      <div className="page page--narrow">
        <div className="empty">
          <h2>The field book could not be opened</h2>
          <p>{state.error}</p>
          <Link to="/" className="btn btn--primary">
            Back to the journal
          </Link>
        </div>
      </div>
    );
  }

  const plan = state.plan;
  const { why, itinerary, shopping, prep, gear, safety, epilogue } = plan;

  return (
    <div className="plan">
      {/* ---------- cover ---------- */}
      <section className="plan-cover">
        <img className="plan-cover__photo" src={plan.heroImage} alt="Forest boardwalk at Lake Houston" />
        <div className="plan-cover__scrim" aria-hidden="true" />

        <div className="plan-cover__top">
          <span>{plan.series}</span>
          <span>{plan.issue}</span>
        </div>

        <div className="plan-cover__body">
          <p className="plan-cover__kicker">{plan.kicker}</p>
          {plan.badges.map((badge, index) => (
            <p key={badge} className={`plan-cover__badge${index === 0 ? ' plan-cover__badge--solid' : ''}`}>
              {badge}
            </p>
          ))}
          <h1 className="display plan-cover__title">{plan.title}</h1>

          <div className="plan-cover__meta">
            <p>
              <em>{plan.subtitle}</em>
              <span className="plan-cover__dates">{plan.dates}</span>
            </p>
            <span className="plan-cover__rule" aria-hidden="true" />
            <p className="plan-cover__standfirst">{plan.standfirst}</p>
          </div>

          <ul className="plan-cover__tags">
            {plan.tags.map((tag) => (
              <li key={tag}>{tag}</li>
            ))}
          </ul>
        </div>

        <div className="plan-cover__foot">
          <span>Field book · one owner · many readers</span>
          {owner ? (
            <Link to="/plan/edit" className="plan-cover__edit">
              Edit this plan
            </Link>
          ) : (
            <Link to="/login" className="plan-cover__edit plan-cover__edit--quiet">
              Owner sign in
            </Link>
          )}
        </div>
      </section>

      {/* ---------- why ---------- */}
      <section className="plan-section plan-why">
        <div className="plan-wrap plan-why__grid">
          <div>
            <p className="eyebrow">{why.eyebrow}</p>
            <h2 className="display plan-h2">
              {why.heading}
              <br />
              <em>{why.headingAccent}</em>
            </h2>
            {why.paragraphs.map((paragraph) => (
              <p key={paragraph} className="plan-prose">
                {paragraph}
              </p>
            ))}
            {why.image ? (
              <figure className="plan-figure plan-figure--inline">
                <img src={why.image} alt={why.caption} loading="lazy" />
                <figcaption>{why.caption}</figcaption>
              </figure>
            ) : null}
          </div>

          <div className="plan-why__aside">
            {why.asideTitle || why.aside ? (
              <div className="plan-note">
                <p className="plan-note__title">{why.asideTitle}</p>
                <p>{why.aside}</p>
              </div>
            ) : null}
          </div>
        </div>
      </section>

      {/* ---------- itinerary ---------- */}
      <section className="plan-section plan-itinerary">
        <div className="plan-wrap">
          <SectionHead
            eyebrow={itinerary.eyebrow}
            heading={itinerary.heading}
            accent={itinerary.headingAccent}
            lead={itinerary.lead}
          />

          <div className="plan-sheet">
            <p className="mono-label mono-label--brass">Food from your sheet</p>
            <p className="plan-sheet__note">{itinerary.planNote}</p>
            <ul className="plan-tags">
              {itinerary.planTags.map((tag) => (
                <li key={tag}>{tag}</li>
              ))}
            </ul>
          </div>

          {itinerary.days.map((day) => (
            <article key={day.no} className={`plan-day${day.image ? '' : ' plan-day--text'}`}>
              <div className="plan-day__rail">
                <span className="plan-day__no">{day.no}</span>
                <span className="plan-day__date">{day.date}</span>
              </div>

              {day.image ? (
                <figure className="plan-day__figure">
                  <img src={day.image} alt={day.imageAlt} loading="lazy" />
                </figure>
              ) : null}

              <div className="plan-day__body">
                <h3 className="plan-day__title">{day.title}</h3>
                <p className="plan-day__miles">{day.miles}</p>
                <p className="plan-prose">{day.body}</p>

                {day.meals.length > 0 ? (
                  <dl className="plan-meals">
                    {day.meals.map((meal) => (
                      <div key={`${day.no}-${meal.label}`}>
                        <dt>{meal.label}</dt>
                        <dd>{meal.value}</dd>
                      </div>
                    ))}
                  </dl>
                ) : null}

                {day.note ? <p className="plan-day__note">{day.note}</p> : null}
                {day.stove ? <p className="plan-day__stove">{day.stove}</p> : null}
              </div>
            </article>
          ))}
        </div>
      </section>

      {/* ---------- shopping ---------- */}
      <section className="plan-section plan-shop">
        <div className="plan-wrap plan-shop__grid">
          <div>
            <p className="eyebrow">{shopping.eyebrow}</p>
            <h2 className="display plan-h2">{shopping.heading}</h2>
            <p className="plan-prose">{shopping.lead}</p>
            {shopping.note ? <p className="plan-prose plan-prose--italic">{shopping.note}</p> : null}

            <dl className="plan-totals">
              {shopping.totals.map((total) => (
                <div key={total.label}>
                  <dt>{total.label}</dt>
                  <dd>{total.value}</dd>
                </div>
              ))}
            </dl>

            {shopping.extras.length > 0 ? (
              <dl className="plan-totals plan-totals--quiet">
                {shopping.extras.map((extra) => (
                  <div key={extra.label}>
                    <dt>{extra.label}</dt>
                    <dd>{extra.value}</dd>
                  </div>
                ))}
              </dl>
            ) : null}

            {shopping.footnote ? <p className="plan-fineprint">{shopping.footnote}</p> : null}
          </div>

          <div className="plan-groups">
            {shopping.groups.map((group) => (
              <section key={group.title} className="plan-group">
                <h3 className="plan-group__title">{group.title}</h3>
                <ul>
                  {group.items.map((item) => (
                    <li key={`${group.title}-${item.name}`}>
                      <span>{item.name}</span>
                      <span className="plan-group__value">{item.value}</span>
                    </li>
                  ))}
                </ul>
              </section>
            ))}
          </div>
        </div>
      </section>

      {/* ---------- prep ---------- */}
      <section className="plan-section plan-prep">
        <div className="plan-wrap">
          <SectionHead eyebrow={prep.eyebrow} heading={prep.heading} />
          <div className="plan-prep__grid">
            <div className="plan-prep__kitchen">
              <p className="mono-label mono-label--brass">Kitchen prep</p>
              <dl>
                {prep.kitchen.map((item) => (
                  <div key={item.name}>
                    <dt>{item.name}</dt>
                    <dd>{item.note}</dd>
                  </div>
                ))}
              </dl>
            </div>

            <div className="plan-prep__stove">
              <p className="mono-label">Wood stove</p>
              <ul>
                {prep.stove.map((rule) => (
                  <li key={rule}>{rule}</li>
                ))}
              </ul>
              <div className="plan-prep__trace">
                <p className="mono-label mono-label--brass">Leave No Trace</p>
                <p>{prep.leaveNoTrace}</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ---------- gear ---------- */}
      <section className="plan-section plan-gear">
        <div className="plan-wrap plan-gear__grid">
          <div>
            <p className="eyebrow">{gear.eyebrow}</p>
            <h2 className="display plan-h2">
              {gear.heading}
              <br />
              <em>{gear.headingAccent}</em>
            </h2>

            {gear.image ? (
              <figure className="plan-figure plan-figure--tight">
                <img src={gear.image} alt={gear.caption} loading="lazy" />
                <figcaption>{gear.caption}</figcaption>
              </figure>
            ) : null}

            <div className="plan-weights">
              <p className="mono-label mono-label--brass">Loaded weight</p>
              <dl>
                {gear.weights.map((weight) => (
                  <div key={weight.label}>
                    <dt>{weight.label}</dt>
                    <dd>{weight.value}</dd>
                  </div>
                ))}
              </dl>
            </div>
          </div>

          <div>
            <p className="plan-count">{gear.count}</p>
            <ol className="plan-gear__list">
              {gear.items.map((item, index) => (
                <li key={item.name}>
                  <span className="plan-gear__num">{String(index + 1).padStart(2, '0')}</span>
                  <span className="plan-gear__name">{item.name}</span>
                  <span className="plan-gear__value">{item.value}</span>
                </li>
              ))}
            </ol>
            {gear.footnote ? <p className="plan-fineprint">{gear.footnote}</p> : null}

            {gear.notes.length > 0 ? (
              <div className="plan-gear-notes">
                <p className="mono-label mono-label--brass">Gear notes</p>
                <ul>
                  {gear.notes.map((note) => (
                    <li key={note}>{note}</li>
                  ))}
                </ul>
              </div>
            ) : null}
          </div>
        </div>
      </section>

      {/* ---------- safety ---------- */}
      <section className="plan-section plan-safety">
        <div className="plan-wrap plan-safety__grid">
          <article>
            <p className="eyebrow">{safety.eyebrow}</p>
            <h3 className="plan-safety__title">
              {safety.heading}
              <br />
              <em>{safety.headingAccent}</em>
            </h3>
            <ul className="plan-safety__list">
              {safety.items.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          </article>

          <article className="plan-skin">
            <p className="mono-label mono-label--brass">{safety.skin.title}</p>
            <p className="plan-skin__body">{safety.skin.body}</p>
            <ul className="plan-tags">
              {safety.skin.tags.map((tag) => (
                <li key={tag}>{tag}</li>
              ))}
            </ul>
            <p className="plan-skin__footer">{safety.skin.footer}</p>
          </article>
        </div>
      </section>

      {/* ---------- field notes ---------- */}
      <FieldNotes
        notes={state.notes}
        owner={owner}
        onAdded={(note) => setState((current) => ({ ...current, notes: [note, ...current.notes] }))}
        onDeleted={(id) =>
          setState((current) => ({ ...current, notes: current.notes.filter((note) => note.id !== id) }))
        }
      />

      {/* ---------- epilogue ---------- */}
      <footer className="plan-epilogue">
        {epilogue.image ? (
          <img className="plan-epilogue__photo" src={epilogue.image} alt="" aria-hidden="true" />
        ) : null}
        <div className="plan-epilogue__scrim" aria-hidden="true" />
        <div className="plan-epilogue__inner">
          <p className="mono-label mono-label--brass">{epilogue.eyebrow}</p>
          <blockquote className="display plan-epilogue__quote">{epilogue.quote}</blockquote>
          <p className="plan-epilogue__body">{epilogue.body}</p>
          <div className="plan-epilogue__foot">
            <span>{epilogue.footerLeft}</span>
            <span>{epilogue.footerRight}</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
