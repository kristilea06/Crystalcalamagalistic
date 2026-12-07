import { Link } from '../router.jsx';

export default function BroadcastBand() {
  return (
    <section className="broadcast-band">
      <div className="broadcast-band__inner">
        <div>
          <p className="mono-label mono-label--brass">Broadcasts</p>
          <p className="broadcast-band__line">
            Recorded from the trail — voice notes and dispatches, posted as they happen.
          </p>
        </div>
        <Link to="/broadcasts" className="btn btn--ghost">
          Listen to broadcasts
        </Link>
      </div>
    </section>
  );
}
