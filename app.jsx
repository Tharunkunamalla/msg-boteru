import React, { useEffect, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { paint } from './sea';

async function api(action, data) {
  const response = await fetch('/api/' + action, data && {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  }).catch(() => { throw Error('We couldn’t reach Bottlepost. Check your connection and try again.'); });
  const busyMessage = 'Bottlepost is taking a breather. Please try again in a moment. We’re improving the ocean as it grows. Thanks for sticking around and giving this idea a chance.';
  if (response.status === 429 || response.status >= 500) throw Error(busyMessage);
  const result = await response.json().catch(() => { throw Error(busyMessage); });
  if (!response.ok) throw Error(result?.error || 'Please try again.');
  return result;
}

function OceanArt() {
  const canvas = useRef(null);
  const [count, setCount] = useState(null);
  useEffect(() => {
    let active = true;
    let pending = false;
    async function refresh() {
      if (document.hidden || pending) return;
      pending = true;
      try {
        const total = await api('count');
        if (active && Number.isSafeInteger(total?.count)) setCount(total.count);
      } catch {
        if (active) setCount(null);
      } finally {
        pending = false;
      }
    }
    refresh();
    const timer = setInterval(refresh, 60000);
    document.addEventListener('visibilitychange', refresh);
    return () => {
      active = false;
      clearInterval(timer);
      document.removeEventListener('visibilitychange', refresh);
    };
  }, []);
  useEffect(() => {
    const observer = new ResizeObserver(() => paint(canvas.current));
    observer.observe(canvas.current);
    return () => observer.disconnect();
  }, []);
  return <article className="art">
    <canvas ref={canvas} role="img" aria-label="A glass bottle floating on navy waves beneath a golden sun" />
    <div className="caption">{count === null ? 'Adrift in the open ocean' : `${count.toLocaleString()} ${count === 1 ? 'bottle' : 'bottles'} in the ocean`}</div>
  </article>;
}

const headings = {
  write: ['Write a bottle', 'Leave a thought, a story, or a question for a stranger.'],
  discover: ['Discover a bottle', 'Reach into the ocean for a message from someone new.'],
  empty: ['Quiet waters', 'There are no bottles for you just yet. Check back soon.'],
  letter: ['A letter from a stranger', 'Reply privately or pass. Others can still find this bottle.'],
  sent: ['Your bottle is adrift.', 'Strangers can discover your message for 48 hours.'],
  replied: ['Reply delivered.', 'Your words are waiting for the sender.'],
};

const countries = new Intl.DisplayNames('en', { type: 'region' });

function BottlePanel() {
  const [view, setView] = useState('write');
  const [draft, setDraft] = useState('');
  const [bottle, setBottle] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const writing = view === 'write' || view === 'sent';
  const replying = view === 'letter';
  const [title, note] = headings[view];

  function navigate(next) {
    setView(next);
    setDraft('');
    setError('');
  }
  async function perform(action) {
    setBusy(true);
    setError('');
    try { await action(); }
    catch (err) { setError(err.message); }
    finally { setBusy(false); }
  }
  async function find() {
    const item = await api('find', {});
    setBottle(item);
    navigate(item ? 'letter' : 'empty');
  }
  async function submit(event) {
    event.preventDefault();
    if (!draft.trim()) return;
    await perform(async () => {
      await api(replying ? 'reply' : 'cast', { body: draft.trim(), id: bottle?.id });
      navigate(replying ? 'replied' : 'sent');
    });
  }
  return <article className="panel">
    <div className="tabs">
      <button aria-pressed={writing} disabled={busy} className={writing ? 'selected' : ''} onClick={() => navigate('write')}>✎ &nbsp; Write a bottle</button>
      <button aria-pressed={!writing} disabled={busy} className={writing ? '' : 'selected'} onClick={() => navigate('discover')}>≈ &nbsp; Discover</button>
    </div>
    <h2>{title}</h2><p className="note">{note}</p>
    {replying && <blockquote>
      {bottle.country && <strong className="origin">From {countries.of(bottle.country)}</strong>}
      {bottle.body}
    </blockquote>}
    {(view === 'write' || replying) && <form onSubmit={submit}>
      <label className="field" htmlFor="message">{replying ? 'YOUR REPLY' : 'YOUR MESSAGE'}<span>{draft.length} / 1000</span></label>
      <textarea id="message" maxLength={1000} required disabled={busy} placeholder="Dear stranger," value={draft} onChange={e => setDraft(e.target.value)} />
      <button className="cta" disabled={busy}>{replying ? 'Send reply ↗' : 'Throw into the ocean ↗'}</button>
    </form>}
    {(view === 'write' || replying) && <p className="privacy">Your {replying ? 'reply' : 'bottle'} shows your country when detected.</p>}
    {replying && <button className="secondary" disabled={busy} onClick={() => perform(async () => {
      await api('release', { id: bottle.id });
      navigate('discover');
    })}>Pass this bottle</button>}
    {(view === 'discover' || view === 'empty') && <button className="cta" disabled={busy} onClick={() => perform(find)}>{view === 'empty' ? 'Look again' : 'Look for a bottle'}</button>}
    {view === 'replied' && <button className="cta" disabled={busy} onClick={() => perform(find)}>Look for another bottle</button>}
    {view === 'sent' && <button className="cta" onClick={() => navigate('write')}>Write another bottle</button>}
    {error && <p role="alert">{error}</p>}
  </article>;
}

function useInbox(home) {
  const [items, setItems] = useState(null);
  const [error, setError] = useState('');
  const [attempt, setAttempt] = useState(0);
  const seen = useRef(new Set());
  const [fresh, setFresh] = useState(new Set());
  useEffect(() => {
    let active = true;
    let pending = false;
    const storageKey = 'bottlepost.seen';
    setItems(null);
    setError('');
    setFresh(new Set());
    async function refresh() {
      if (pending || document.hidden) return;
      pending = true;
      try {
        const data = await api('me');
        if (!active || document.hidden) return;
        const keys = data.flatMap(item => item.replies.map(reply => reply.key));
        try {
          const saved = localStorage.getItem(storageKey);
          if (saved) seen.current = new Set(JSON.parse(saved));
        } catch {}
        const alreadySeen = seen.current;
        setFresh(previous => new Set(keys.filter(key =>
          !alreadySeen.has(key) || (!home && previous.has(key)))));
        if (!home) {
          seen.current = new Set(keys);
          try { localStorage.setItem(storageKey, JSON.stringify(keys)); } catch {}
        }
        setItems(data);
        setError('');
      } catch (err) {
        if (active) setError(err.message);
      } finally {
        pending = false;
      }
    }
    refresh();
    const timer = setInterval(refresh, 30000);
    document.addEventListener('visibilitychange', refresh);
    return () => {
      active = false;
      clearInterval(timer);
      document.removeEventListener('visibilitychange', refresh);
    };
  }, [home, attempt]);
  return { items, fresh, error: items ? '' : error, retry: () => setAttempt(n => n + 1) };
}

function Collection({ onWrite, items, fresh, error, retry }) {
  return <section id="collection"><h2 id="collection-title">My bottles</h2>
    <div className="bottle-list" role="region" aria-labelledby="collection-title" tabIndex={0}>
    {error ? <><p role="alert">{error}</p><button className="secondary" onClick={retry}>Try again</button></> : !items ? <p>Loading bottles…</p> :
      items.length === 0 ? <div className="empty-collection"><span aria-hidden="true">≈</span><h3>Your first bottle starts here.</h3><p>Once you send a message, you can read it and its replies here.</p><button className="cta" onClick={onWrite}>Write a bottle ↗</button></div> :
      items.map((item, index) => <blockquote key={index}>{item.body}
        {item.replies.length ? item.replies.map(reply => <p key={reply.key}>
          {fresh.has(reply.key) && <span className="reply-badge">New</span>}
          <strong className="origin">{reply.country ? 'Reply from ' + countries.of(reply.country) : 'Reply'}</strong>
          {reply.body}
        </p>) : <p>Adrift · Awaiting a reply</p>}
        <small>Expires {new Date(item.expires_at).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' })}</small>
      </blockquote>)}
    </div>
  </section>;
}

function SupportLink({ compact = false }) {
  return <a className={compact ? 'support-link compact' : 'support-link'} href="https://buymeacoffee.com/tharun_0509" target="_blank" rel="noopener noreferrer" aria-label="Buy me a coffee">
    <span aria-hidden="true">☕</span><span className="support-label">Buy me a coffee</span>
  </a>;
}
function App() {
  const [home, setHome] = useState(true);
  const inbox = useInbox(home);
  const count = inbox.fresh.size;
  useEffect(() => {
    const title = document.title;
    if (home && count) document.title = '(' + count + ') ' + title;
    return () => { document.title = title; };
  }, [home, count]);
  const [composerKey, setComposerKey] = useState(0);
  return <>
    <header><a href="/" className="brand"><span>≈</span> Bottlepost</a><nav>
      <button aria-pressed={home} className={home ? 'active' : ''} onClick={() => setHome(true)}>The ocean</button>
      <button aria-pressed={!home} className={home ? '' : 'active'} onClick={() => setHome(false)}>My bottles
        <span aria-live="polite">{home && count > 0 && <span className="reply-badge" aria-label={count + ' new replies'}>{count}</span>}</span>
      </button>
      <SupportLink compact />
    </nav></header>
    <main><section hidden={!home}>
      <div className="intro"><div className="label"><i /> ANONYMOUS OCEAN POST</div>
        <h1>Message in a <em>bottle.</em></h1>
        <p>A few words from you, a little ocean, and a stranger somewhere.</p>
      </div>
      <div className="grid"><OceanArt /><BottlePanel key={composerKey} /></div>
    </section>{!home && <Collection {...inbox} onWrite={() => { setComposerKey(key => key + 1); setHome(true); }} />}</main>
    <footer>
      <span>≈ &nbsp; BOTTLEPOST</span>

      <span>Ocean correspondence club</span>
      <div className="footer-support"><em>Enjoyed finding a bottle? Help cover hosting as Bottlepost grows.</em><SupportLink /></div>
    </footer>
  </>;
}

createRoot(document.getElementById('root')).render(<App />);
