import { useEffect, useState } from 'react';
import { api } from '../api.js';

// What the OAuth callback appends to /broadcasts?youtube=…
const LINK_NOTICES = {
  connected: 'Channel linked. Pick a video below to post it.',
  denied: 'Google sign-in was cancelled — nothing was linked.',
  nochannel: 'That Google account has no YouTube channel to link.',
  error: 'Linking the channel did not work. Try again.',
};

function formatDate(value) {
  if (!value) return '';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  return date.toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    timeZone: 'UTC',
  });
}

export default function YouTubePanel({ onPosted }) {
  const [status, setStatus] = useState({ state: 'loading', configured: false, connected: false, channel: null });
  const [videos, setVideos] = useState([]);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState('');
  const [notice, setNotice] = useState(() => {
    const result = new URLSearchParams(window.location.search).get('youtube');
    return LINK_NOTICES[result] || '';
  });

  useEffect(() => {
    let alive = true;
    api
      .youtubeStatus()
      .then((data) => {
        if (alive) setStatus({ state: 'ready', ...data });
      })
      .catch((loadError) => {
        if (alive) {
          setStatus({ state: 'error', configured: false, connected: false, channel: null });
          setError(loadError.message);
        }
      });
    return () => {
      alive = false;
    };
  }, []);

  useEffect(() => {
    if (status.state !== 'ready' || !status.connected) return undefined;
    let alive = true;
    api
      .youtubeVideos()
      .then((data) => {
        if (alive) setVideos(data.videos);
      })
      .catch((loadError) => {
        if (alive) setError(loadError.message);
      });
    return () => {
      alive = false;
    };
  }, [status.state, status.connected]);

  async function handlePost(video) {
    setBusy(video.id);
    setError('');
    try {
      const data = await api.addYouTubeBroadcast({ videoId: video.id, note: '' });
      onPosted(data.broadcast);
      setVideos((current) => current.filter((item) => item.id !== video.id));
      setNotice(`Posted “${data.broadcast.title}”.`);
    } catch (postError) {
      setError(postError.message);
    } finally {
      setBusy('');
    }
  }

  async function handleDisconnect() {
    if (!window.confirm('Unlink the YouTube channel? Posted broadcasts stay in the archive.')) return;
    setBusy('disconnect');
    setError('');
    try {
      await api.disconnectYouTube();
      setStatus({ state: 'ready', configured: true, connected: false, channel: null });
      setVideos([]);
      setNotice('Channel unlinked.');
    } catch (disconnectError) {
      setError(disconnectError.message);
    } finally {
      setBusy('');
    }
  }

  if (status.state === 'error') return null;

  const connected = status.state === 'ready' && status.connected;

  return (
    <section className="plan-section youtube-panel">
      <div className="broadcasts-wrap">
        <div className="youtube-panel__head">
          <div>
            <p className="eyebrow">YouTube channel · Owner</p>
            {status.state === 'loading' ? <p className="youtube-panel__prose">Checking the channel…</p> : null}

            {status.state === 'ready' && !status.configured ? (
              <p className="youtube-panel__prose">
                Linking a channel needs a Google OAuth client. Add <code>GOOGLE_CLIENT_ID</code> and{' '}
                <code>GOOGLE_CLIENT_SECRET</code> in the dashboard secrets, then reload this page.
              </p>
            ) : null}

            {status.state === 'ready' && status.configured && !status.connected ? (
              <>
                <p className="youtube-panel__prose">
                  Connect the channel once and its latest uploads appear here, ready to post to the
                  archive without pasting links.
                </p>
                {status.redirectUri ? (
                  <p className="youtube-panel__prose">
                    Add this exact redirect URI to the OAuth client in the Google Cloud console:{' '}
                    <code>{status.redirectUri}</code>
                  </p>
                ) : null}
              </>
            ) : null}

            {connected ? (
              <p className="youtube-panel__prose">
                Linked to <strong>{status.channel?.title || 'your channel'}</strong>.
              </p>
            ) : null}
          </div>

          {status.state === 'ready' && status.configured && !status.connected ? (
            <a className="btn" href="/api/auth/google">
              Connect YouTube channel
            </a>
          ) : null}

          {connected ? (
            <button
              type="button"
              className="broadcast__link"
              onClick={handleDisconnect}
              disabled={busy === 'disconnect'}
            >
              Unlink channel
            </button>
          ) : null}
        </div>

        {notice ? <p className="youtube-panel__notice">{notice}</p> : null}
        {error ? <p className="form-error">{error}</p> : null}

        {connected && videos.length > 0 ? (
          <ul className="youtube-videos">
            {videos.map((video) => (
              <li key={video.id} className="youtube-video">
                <div>
                  <p className="youtube-video__title">{video.title}</p>
                  <p className="youtube-video__date">{formatDate(video.publishedAt)}</p>
                </div>
                <button
                  type="button"
                  className="broadcast__link"
                  onClick={() => handlePost(video)}
                  disabled={busy === video.id}
                >
                  {busy === video.id ? 'Posting…' : 'Post as broadcast'}
                </button>
              </li>
            ))}
          </ul>
        ) : null}

        {connected && videos.length === 0 && !error ? (
          <p className="youtube-panel__prose">No uploads found on this channel yet.</p>
        ) : null}
      </div>
    </section>
  );
}
