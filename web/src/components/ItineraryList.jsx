export default function ItineraryList({ stops, heading = 'Itinerary' }) {
  if (!Array.isArray(stops) || stops.length === 0) return null;

  return (
    <section className="itinerary">
      <p className="mono-label mono-label--brass">{heading}</p>
      <ol className="itinerary__list">
        {stops.map((stop, index) => (
          <li className="itinerary__stop" key={`${stop.name}-${index}`}>
            <span className="itinerary__marker" aria-hidden="true" />
            <div className="itinerary__body">
              <p className="itinerary__head">
                {stop.time ? <span className="itinerary__time">{stop.time}</span> : null}
                <span className="itinerary__name">{stop.name}</span>
              </p>
              {stop.note ? <p className="itinerary__note">{stop.note}</p> : null}
            </div>
          </li>
        ))}
      </ol>
    </section>
  );
}
