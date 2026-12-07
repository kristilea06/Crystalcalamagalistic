import { useEffect, useState } from 'react';
import { api } from './api.js';
import { Link, usePath } from './router.jsx';
import Header from './components/Header.jsx';
import JournalPage from './pages/JournalPage.jsx';
import HikeDetailPage from './pages/HikeDetailPage.jsx';
import HikeEditorPage from './pages/HikeEditorPage.jsx';
import LoginPage from './pages/LoginPage.jsx';
import PlanPage from './pages/PlanPage.jsx';
import PlanEditorPage from './pages/PlanEditorPage.jsx';
import BroadcastsPage from './pages/BroadcastsPage.jsx';

function NotFound() {
  return (
    <div className="page page--narrow">
      <div className="gate">
        <p className="eyebrow">404</p>
        <h1 className="display">That page is off the trail.</h1>
        <p>The link may be mistyped, or the hike was removed from the journal.</p>
        <Link to="/" className="btn btn--primary">
          Back to the journal
        </Link>
      </div>
    </div>
  );
}

export default function App() {
  const path = usePath();
  const [owner, setOwner] = useState(null);

  useEffect(() => {
    let alive = true;
    api
      .session()
      .then((data) => {
        if (alive) setOwner(Boolean(data?.owner));
      })
      .catch(() => {
        if (alive) setOwner(false);
      });
    return () => {
      alive = false;
    };
  }, []);

  const detailMatch = path.match(/^\/hike\/([^/]+)$/);
  const editMatch = path.match(/^\/hike\/([^/]+)\/edit$/);

  let page;
  if (path === '/') page = <JournalPage owner={owner} />;
  else if (path === '/login') page = <LoginPage onSignedIn={() => setOwner(true)} alreadyOwner={owner === true} />;
  else if (path === '/plan') page = <PlanPage owner={owner} />;
  else if (path === '/plan/edit') page = <PlanEditorPage owner={owner} />;
  else if (path === '/broadcasts') page = <BroadcastsPage owner={owner} />;
  else if (path === '/hikes/new') page = <HikeEditorPage mode="create" owner={owner} />;
  else if (editMatch) page = <HikeEditorPage mode="edit" hikeId={editMatch[1]} owner={owner} />;
  else if (detailMatch) page = <HikeDetailPage hikeId={detailMatch[1]} owner={owner} />;
  else page = <NotFound />;

  return (
    <div className="app-shell">
      <Header owner={owner} onOwnerChange={setOwner} />
      <main className="app-main">{page}</main>
      <footer className="site-footer">
        <span className="site-footer__brand">Trail Journal</span>
        <div className="site-footer__meta">
          <span>{owner ? 'Signed in as owner' : 'Read-only for visitors'}</span>
          <span>Kept by one · read by anyone</span>
        </div>
      </footer>
    </div>
  );
}
