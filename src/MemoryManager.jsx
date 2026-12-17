import { useEffect, useState } from 'react';
import { getMemories, saveMemory, deleteMemory, clearMemories, isMemoryEnabled, setMemoryEnabled } from './memoryEngine';
import './MemoryManager.css';

export default function MemoryManager({ onClose }) {
  const [memories, setMemories] = useState([]);
  const [enabled, setEnabled] = useState(isMemoryEnabled);
  const [search, setSearch] = useState('');
  const [key, setKey] = useState('');
  const [value, setValue] = useState('');
  const [editing, setEditing] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    getMemories().then(items => { if (active) setMemories(items); }).catch(err => { if (active) setError(err.message); });
    return () => { active = false; };
  }, []);

  async function perform(action) {
    setBusy(true);
    setError('');
    try {
      await action();
      setMemories(await getMemories());
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  function reset() {
    setKey(''); setValue(''); setEditing(null);
  }

  function submit(event) {
    event.preventDefault();
    const normalized = key.trim().toLowerCase();
    if (!normalized || !value.trim()) return;
    if (!editing && memories.some(item => item.key === normalized) && !window.confirm('Replace this existing memory?')) return;
    perform(async () => {
      await saveMemory(normalized, value, editing?.category || 'personal');
      reset();
    });
  }

  function toggle() {
    try { setMemoryEnabled(!enabled); setEnabled(!enabled); setError(''); }
    catch (err) { setError(err.message); }
  }

  const visible = memories.filter(item => `${item.key} ${item.value}`.toLowerCase().includes(search.toLowerCase()));

  return (
    <section className="nm-panel" aria-label="NEXUS Memory Manager">
      <header className="nm-header"><div><span className="nm-eyebrow">LOCAL INTELLIGENCE</span><h2>✦ NEXUS Memory</h2><p>Your AI. Your memories. Your control.</p></div>{onClose && <button type="button" onClick={onClose} aria-label="Close memory manager">×</button>}</header>
      <div className="nm-status"><div><strong>Personal memory</strong><p>{memories.length} saved memories · Stored locally</p></div><button type="button" role="switch" aria-checked={enabled} aria-label="Personal memory" className={`nm-switch ${enabled ? 'on' : ''}`} onClick={toggle} disabled={busy}><span /></button></div>
      {!enabled && <p className="nm-note">Memory is off. Saved facts remain stored but will not be supplied by the memory engine. Chat history is separate.</p>}
      {error && <p role="alert" className="nm-error">{error}</p>}
      <input className="nm-search" aria-label="Search memories" placeholder="Search memories..." value={search} onChange={e => setSearch(e.target.value)} />
      <div className="nm-list">{visible.length === 0 && <p className="nm-note">No matching memories.</p>}{visible.map(item => <article className="nm-item" key={item.id}><div><span>{item.key}</span><strong>{item.value}</strong></div><button type="button" disabled={busy || !enabled} onClick={() => { setEditing(item); setKey(item.key); setValue(item.value); }} aria-label={`Edit ${item.key}`}>✎</button><button type="button" disabled={busy} className="nm-danger" aria-label={`Delete ${item.key}`} onClick={() => { if (window.confirm(`Delete memory: ${item.key}?`)) perform(async () => { await deleteMemory(item.key); if (editing?.id === item.id) reset(); }); }}>×</button></article>)}</div>
      <form className="nm-form" onSubmit={submit}><h3>{editing ? 'Edit memory' : 'Add new memory'}</h3><input aria-label="Memory name" placeholder="e.g. name" value={key} onChange={e => setKey(e.target.value)} disabled={!!editing || !enabled || busy} maxLength={100} required/><textarea aria-label="Memory value" placeholder="Enter a fact you want AI NEXUS to remember" value={value} onChange={e => setValue(e.target.value)} disabled={!enabled || busy} maxLength={300} required/><div className="nm-actions"><button className="nm-primary" disabled={!enabled || busy || !key.trim() || !value.trim()} type="submit">{editing ? 'Save changes' : '+ Save memory'}</button>{editing && <button type="button" onClick={reset}>Cancel</button>}</div></form>
      <footer className="nm-footer"><p>Local device · IndexedDB · Offline<br/>Deleting memories does not delete old chats.</p><button type="button" className="nm-danger" disabled={busy || !memories.length} onClick={() => { if (window.confirm('Delete all saved memories?')) perform(async () => { await clearMemories(); reset(); }); }}>Clear all</button></footer>
    </section>
  );
}
