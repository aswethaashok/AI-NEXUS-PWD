import { vaultItems, clearVault } from "./webIntelligence";
import MemoryManager from "./MemoryManager";
import { bindWorkspace } from "./workspaceScope";
import Soul from "./Soul";
import Awakening from "./Awakening";
import { useState, useEffect, useRef } from "react";
import { onAuthStateChanged, signOut } from "firebase/auth";
import { auth } from "./firebase";
import Auth from "./Auth";
import "./App.css";
import Chatbot from "./Chatbot";
import Translator from "./Translator";
import OCR from "./OCR";
import "./Refinement.css";
import "./LightTheme.css";
import "./Settings.css";
import "./NanoCursor.css";

const OWNER_KEY = "nexus_workspace_owner";

function Workspace({ user, onLock }) {
  const [collapsed, setCollapsed] = useState(() => localStorage.getItem("nexus_sidebar_" + user.uid) === "1");
  const [theme, setTheme] = useState(() => localStorage.getItem("nexus_theme_" + user.uid) || "dark");
  useEffect(() => { document.documentElement.dataset.nexusTheme = theme; localStorage.setItem("nexus_theme_" + user.uid, theme); return () => { delete document.documentElement.dataset.nexusTheme; }; }, [theme, user.uid]);
  const [online, setOnline] = useState(navigator.onLine);
  const pageKey = "nexus_active_page_" + user.uid;
  const [active, setActive] = useState(() => {
    try { const page = localStorage.getItem(pageKey); return ["Dashboard", "AI Chatbot", "Translator", "OCR", "NEXUS Soul", "Settings"].includes(page) ? page : "Dashboard"; } catch { return "Dashboard"; }
  });
  useEffect(() => { try { localStorage.setItem(pageKey, active); } catch {} }, [pageKey, active]);
  const [logoutError, setLogoutError] = useState("");
  const [pinSetup, setPinSetup] = useState(false);
  const cursorDot = useRef(null);
  const cursorRing = useRef(null);

  useEffect(() => {
    const updateStatus = () => setOnline(navigator.onLine);
    window.addEventListener("online", updateStatus);
    window.addEventListener("offline", updateStatus);
    return () => {
      window.removeEventListener("online", updateStatus);
      window.removeEventListener("offline", updateStatus);
    };
  }, []);

  useEffect(() => {
    const moveCursor = (event) => {
      if (cursorDot.current && cursorRing.current) {
        const { clientX, clientY } = event;
        cursorDot.current.style.transform = `translate3d(${clientX}px, ${clientY}px, 0)`;
        cursorRing.current.style.transform = `translate3d(${clientX}px, ${clientY}px, 0)`;
      }
    };
    const handleHover = (event) => {
      if (!cursorRing.current) return;
      cursorRing.current.classList.toggle("cursor-hover", Boolean(event.target.closest?.("button, a, input, textarea, select")));
    };
    window.addEventListener("pointermove", moveCursor);
    document.addEventListener("pointerover", handleHover);
    return () => {
      window.removeEventListener("pointermove", moveCursor);
      document.removeEventListener("pointerover", handleHover);
    };
  }, []);

  async function logout() {
    try { await signOut(auth); }
    catch { setLogoutError("Unable to sign out. Please try again."); }
  }

  const modules = [
    { icon: "💬", name: "Offline AI Chatbot", description: "Chat with AI offline.", status: "Available", page: "AI Chatbot" },
    { icon: "🌐", name: "Offline Translator", description: "Translate English ↔ Tamil.", status: "Available", page: "Translator" },
    { icon: "📄", name: "Offline OCR", description: "Extract text from images.", status: "Available", page: "OCR" },
  ];
  const navigation = [
    { name: "Dashboard", icon: "▦" }, { name: "AI Chatbot", icon: "◉" },
    { name: "Translator", icon: "🌐" }, { name: "OCR", icon: "▤" },
    { name: "NEXUS Soul", icon: "✦" }, {name:"Settings",icon:"⚙"},
  ];
  const renderPage = () => {
    if (active === "Settings") return <Settings user={user} onPin={()=>setPinSetup(true)} onLock={onLock} theme={theme} setTheme={setTheme}/>;
    if (active === "NEXUS Soul") return <Soul user={user} />;
    if (active === "AI Chatbot") return <Chatbot />;
    if (active === "Translator") return <Translator />;
    if (active === "OCR") return <OCR />;
    return (
      <>
        <section className="welcome">
          <div className="welcome-content">
            <h1>Welcome, <span>{user.displayName || "Explorer"}.</span></h1>
            <p>Your offline-first AI workspace.</p>
          </div>
          <div className="orbit">
            <div className="orbit-core">AI</div>
            <div className="orbit-ring ring-one"></div>
            <div className="orbit-ring ring-two"></div>
            <span className="orbit-star star-one">✦</span>
            <span className="orbit-star star-two">✧</span>
          </div>
        </section>
        <section className="section">
          <div className="section-heading"><h2>AI Workspace</h2></div>
          <div className="module-grid">
            {modules.map((module) => (
              <article className="module-card" key={module.name}>
                <div className="module-top"><div className="module-icon">{module.icon}</div><span className="coming">{module.status}</span></div>
                <h3>{module.name}</h3><p>{module.description}</p>
                <button type="button" className="launch-button" onClick={() => setActive(module.page)}>Explore Module <span>→</span></button>
              </article>
            ))}
          </div>
        </section>
        <section className="privacy-banner"><div className="privacy-icon">◈</div><div><h3>Local AI. More privacy.</h3></div></section>
        <footer>© 2026 AI NEXUS PWD</footer>
      </>
    );
  };
  return (
    <div className={`app ${collapsed ? "sidebar-collapsed" : ""}`}>
      <div className="custom-cursor-dot" ref={cursorDot}></div>
      <div className="custom-cursor-ring" ref={cursorRing}></div>
      <aside className="sidebar">
        <div className="brand"><div className="brand-icon">N</div><div><h2>AI NEXUS</h2><span>POWERED BY PWD</span></div></div>
        <button type="button" className="sidebar-toggle" aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"} aria-expanded={!collapsed} onClick={() => { localStorage.setItem("nexus_sidebar_" + user.uid, collapsed ? "0" : "1"); setCollapsed(!collapsed); }}>{collapsed ? "»" : "«"}</button><p className="menu-label">WORKSPACE</p>
        {navigation.map((item) => (
          <button type="button" className={`nav-item ${active === item.name ? "selected" : ""}`} key={item.name} title={item.name} aria-label={item.name} onClick={() => { setPinSetup(false); setActive(item.name); }}><span className="nav-icon">{item.icon}</span><span>{item.name}</span></button>
        ))}
        <div className="sidebar-bottom">
          <p style={{overflowWrap: "anywhere", fontSize: 12}}>{user.displayName || user.email}</p>
          <button type="button" className="nav-item" onClick={logout} title="Logout" aria-label="Logout"><span className="nav-icon">↪</span><span>Logout</span></button>
          {logoutError && <p role="alert">{logoutError}</p>}
          <div className="offline-card"><span className={online ? "status-dot online" : "status-dot"}></span><div><strong>{online ? "Online" : "Offline"}</strong><p>Network status</p></div></div>
          <p className="version">AI NEXUS PWD · v1.0</p>
        </div>
      </aside>
      <main className="main">
        <header className="topbar"><div><p className="breadcrumb">WORKSPACE / {active.toUpperCase()}</p><h2>{active === "OCR" ? "Offline OCR" : active === "AI Chatbot" ? "Offline AI Chatbot" : active}</h2></div><div className="network"><span className={online ? "status-dot online" : "status-dot"}></span>{online ? "Internet Connected" : "Offline Mode"}</div></header>
        {pinSetup ? <PinSetup user={user} onClose={() => setPinSetup(false)} /> : renderPage()}
      </main>
    </div>
  );
}

function Settings({user,onPin,onLock,theme,setTheme}) {
 const [items,setItems]=useState(vaultItems); const [memory,setMemory]=useState(false);
 const name=user.displayName || "NEXUS user";
 return <section className="nx-settings" aria-label="Workspace settings">
   <p className="nx-settings-intro">Personalize your NEXUS experience.</p>
   <div className="nx-setting-card nx-profile"><span className="nx-avatar">{name.charAt(0).toUpperCase()}</span><div><h3>{name}</h3><p>{user.email}</p><small>Personal workspace</small></div></div>
   <div className="nx-setting-card"><h3><span aria-hidden="true">◇</span> Security</h3>
     <div className="nx-setting-row"><div><h4>Offline PIN</h4><p>Manage your workspace access.</p></div><button type="button" onClick={onPin}>Set / change PIN</button></div>
     <div className="nx-setting-row"><div><h4>Workspace lock</h4><p>Secure your current session.</p></div><button type="button" onClick={onLock}>Lock NEXUS</button></div>
     <p className="nx-note">PIN protects the local interface, not encrypted storage. Setting a PIN requires internet.</p>
   </div>
   <div className="nx-setting-card"><h3><span aria-hidden="true">◐</span> Appearance</h3><div className="nx-setting-row"><div><h4>Interface theme</h4><p>{theme === "light" ? "Light mode" : "Dark mode"}</p></div><div className="nx-theme-switch"><span aria-hidden="true">☾</span><button type="button" className="nx-switch" role="switch" aria-label="Light mode" aria-checked={theme==='light'} onClick={()=>setTheme(theme==='dark'?'light':'dark')}><span className="nx-switch-thumb"/></button><span aria-hidden="true">☀</span></div></div></div>
   <div className="nx-setting-card"><h3><span aria-hidden="true">✧</span> Memory &amp; privacy</h3><div className="nx-setting-row"><div><h4>Personal memory</h4><p>Control what NEXUS remembers.</p></div><button type="button" onClick={()=>setMemory(true)}>Manage memory ›</button></div></div>
   {memory&&<MemoryManager onClose={()=>setMemory(false)}/>}
   <div className="nx-setting-card"><h3><span aria-hidden="true">▤</span> Knowledge Vault</h3><div className="nx-setting-row"><div><h4>Saved web searches</h4><p>{items.length} saved snapshots on this workspace.</p></div><button type="button" className="nx-danger" disabled={!items.length} onClick={()=>{if(confirm('Clear saved searches for this account?')){clearVault();setItems([])}}}>Clear saved searches</button></div><p className="nx-note">Saved web searches are snapshots, not live information. Web mode sends the current question to the search provider.</p>
   {items.map(x=><details key={x.query}><summary>{x.query} · {x.date.slice(0,10)}</summary>{x.sources.map((y,i)=><p key={i}><a href={y.url} target="_blank" rel="noreferrer">{y.title}</a> — {y.description}</p>)}</details>)}
   </div><p className="nx-settings-footer">AI NEXUS PWD · Your intelligence. Your device.</p>
 </section>;
}
function PinSetup({ user, onClose }) {
  const [pin, setPin] = useState("");
  const [confirm, setConfirm] = useState("");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  async function save(event) {
    event.preventDefault();
    if (busy) return;
    if (!/^[0-9]{6}$/.test(pin) || pin !== confirm) {
      setMessage("Enter matching six-digit PINs."); return;
    }
    if (!navigator.onLine || auth.currentUser?.uid !== user.uid || !user.emailVerified) {
      setMessage("Connect to the internet and sign in first."); return;
    }
    setBusy(true);
    try {
      await auth.currentUser.getIdToken(true);
      const salt = crypto.getRandomValues(new Uint8Array(16));
      const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(pin), "PBKDF2", false, ["deriveBits"]);
      const bits = await crypto.subtle.deriveBits({name:"PBKDF2", salt, iterations:600000, hash:"SHA-256"}, key, 256);
      if (auth.currentUser?.uid !== user.uid) throw new Error("Session changed");
      localStorage.setItem("nexus_offline_pin_" + user.uid, JSON.stringify({version:1, salt:Array.from(salt), verifier:Array.from(new Uint8Array(bits)), iterations:600000}));
      setPin(""); setConfirm(""); setMessage("Offline PIN saved. You can now lock NEXUS.");
    } catch { setMessage("Unable to save PIN. Check your connection and browser storage."); }
    finally { setBusy(false); }
  }
  return <section className="welcome" style={{display:"block"}}>
    <h2>🔐 NEXUS Offline PIN</h2>
    <p>Create a separate six-digit PIN for this device. Do not reuse your account password.</p>
    <form onSubmit={save} style={{display:"grid",gap:12,maxWidth:340,marginTop:20}}>
      <label>New PIN<input aria-label="New PIN" type="password" inputMode="numeric" autoComplete="new-password" maxLength={6} value={pin} onChange={e=>setPin(e.target.value.replace(/[^0-9]/g,""))} required style={{display:"block",width:"100%",padding:12,background:"#17132a",color:"white",border:"1px solid #8064c7",borderRadius:8}} /></label>
      <label>Confirm PIN<input aria-label="Confirm PIN" type="password" inputMode="numeric" autoComplete="new-password" maxLength={6} value={confirm} onChange={e=>setConfirm(e.target.value.replace(/[^0-9]/g,""))} required style={{display:"block",width:"100%",padding:12,background:"#17132a",color:"white",border:"1px solid #8064c7",borderRadius:8}} /></label>
      <button className="launch-button" disabled={busy} type="submit">{busy ? "Saving…" : "Save Offline PIN"}</button>
      <button className="nav-item" type="button" onClick={onClose}>Back to workspace</button>
      <p role="status">{message}</p>
    </form>
  </section>;
}

function AuthCursor({ children }) {
  const cursorDot = useRef(null);
  const cursorRing = useRef(null);

  useEffect(() => {
    const moveCursor = (event) => {
      if (!cursorDot.current || !cursorRing.current) return;
      const transform = `translate3d(${event.clientX}px, ${event.clientY}px, 0)`;
      cursorDot.current.style.transform = transform;
      cursorRing.current.style.transform = transform;
    };
    const handleHover = (event) => {
      cursorRing.current?.classList.toggle("cursor-hover", Boolean(event.target.closest?.("button, a, input, textarea, select")));
    };
    window.addEventListener("pointermove", moveCursor);
    document.addEventListener("pointerover", handleHover);
    return () => {
      window.removeEventListener("pointermove", moveCursor);
      document.removeEventListener("pointerover", handleHover);
    };
  }, []);

  return (
    <div className="nexus-auth-cursor">
      <style>{`
        .nexus-auth-cursor, .nexus-auth-cursor * { cursor: none !important; }
        .nexus-auth-cursor .custom-cursor-dot,
        .nexus-auth-cursor .custom-cursor-ring {
          position: fixed; top: 0; left: 0; pointer-events: none;
          z-index: 2147483647;
        }
        @media (pointer: coarse) {
          .nexus-auth-cursor .custom-cursor-dot,
          .nexus-auth-cursor .custom-cursor-ring { display: none; }
        }
      `}</style>
      <div className="custom-cursor-dot" ref={cursorDot} aria-hidden="true" />
      <div className="custom-cursor-ring" ref={cursorRing} aria-hidden="true" />
      {children}
    </div>
  );
}

function PinUnlock({ user, onUnlock, onLogout }) {
  const [pin, setPin] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const attempts = useRef(0);
  const retryAfter = useRef(0);
  async function verify(event) {
    event.preventDefault();
    if (busy) return;
    if (Date.now() < retryAfter.current) { setError("Too many attempts. Wait 30 seconds."); return; }
    if (!/^[0-9]{6}$/.test(pin)) { setError("Enter your six-digit PIN."); return; }
    setBusy(true);
    try {
      const record = JSON.parse(localStorage.getItem("nexus_offline_pin_" + user.uid));
      if (!record || record.version !== 1 || record.iterations !== 600000 || record.salt?.length !== 16 || record.verifier?.length !== 32) throw new Error("Invalid PIN record");
      const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(pin), "PBKDF2", false, ["deriveBits"]);
      const bits = new Uint8Array(await crypto.subtle.deriveBits({name:"PBKDF2", salt:new Uint8Array(record.salt), iterations:600000, hash:"SHA-256"}, key, 256));
      let difference = 0;
      for (let i = 0; i < 32; i++) difference |= bits[i] ^ record.verifier[i];
      if (difference !== 0) {
        attempts.current++;
        if (attempts.current >= 5) { retryAfter.current = Date.now() + 30000; attempts.current = 0; }
        setError("Incorrect PIN. Try again."); return;
      }
      if (auth.currentUser?.uid !== user.uid) throw new Error("Session changed");
      onUnlock();
    } catch { setError("Unable to unlock. Sign out and sign in online to recover access."); }
    finally { setBusy(false); setPin(""); }
  }
  return <AuthCursor><main className="nxa-page"><section className="nxa-card">
    <h1>🔒 NEXUS Locked</h1><p>Welcome back, {user.displayName || "Explorer"}. Enter your offline PIN.</p>
    <form onSubmit={verify} style={{display:"grid",gap:16}}>
      <input aria-label="Offline PIN" type="password" inputMode="numeric" maxLength={6} autoComplete="off" value={pin} onChange={e=>setPin(e.target.value.replace(/[^0-9]/g,""))} required style={{width:"100%",padding:14,background:"#17132a",color:"white",border:"1px solid #8064c7",borderRadius:8}} />
      <button className="nxa-submit" disabled={busy}>{busy ? "Verifying…" : "Unlock NEXUS"}</button>
    </form>
    <button className="nxa-link" disabled={busy} onClick={onLogout}>Sign out instead</button>
    {error && <p role="alert">{error}</p>}
  </section></main></AuthCursor>;
}

function App() {
  const [session, setSession] = useState({ ready: false, user: null, owner: null, error: "" });
  const [gateError, setGateError] = useState("");
  const [awakened, setAwakened] = useState(null);
  const [locked, setLocked] = useState(null);
  useEffect(() => onAuthStateChanged(auth, (user) => {
    try {
      const owner = localStorage.getItem(OWNER_KEY);
      if (user?.emailVerified && owner && !bindWorkspace(user.uid, owner)) { setSession({ready:false,user:null,owner:null,error:""}); window.location.reload(); return; }
      if (user?.emailVerified) {
        const key = "nexus_locked_" + user.uid;
        if (localStorage.getItem("nexus_locked_owner") === user.uid) { localStorage.setItem(key, "1"); localStorage.removeItem("nexus_locked_owner"); }
        setLocked(localStorage.getItem(key) === "1" ? user.uid : null);
      } else setLocked(null);
      setSession({ ready: true, user, owner, error: "" });
    } catch {
      setSession({ ready: true, user: null, owner: null, error: "Local storage is unavailable." });
    }
  }, () => setSession({ ready: true, user: null, owner: null, error: "Unable to restore authentication." })), []);

  function claimWorkspace() {
    if (!session.user?.emailVerified || auth.currentUser?.uid !== session.user.uid) return;
    try {
      const owner = localStorage.getItem(OWNER_KEY);
      if (owner && owner !== session.user.uid) throw new Error("Workspace already assigned.");
      localStorage.setItem(OWNER_KEY, session.user.uid);
      if (!bindWorkspace(session.user.uid, session.user.uid)) { window.location.reload(); return; }
      setSession(previous => ({ ...previous, owner: session.user.uid }));
    } catch { setGateError("Unable to assign this workspace."); }
  }
  async function leaveGate() {
    try { await signOut(auth); setGateError(""); }
    catch { setGateError("Unable to sign out. Please try again."); }
  }
  if (!session.ready || session.error) return <AuthCursor><div style={{padding: 32}}>{session.error || "Initializing NEXUS…"}</div></AuthCursor>;
  if (!session.user?.emailVerified) return <AuthCursor><Auth /></AuthCursor>;
  if (!session.owner) return (
    <AuthCursor><main className="nxa-page">
      <section className="nxa-card">
        <h1>{session.owner ? "Workspace locked" : "Connect your local workspace"}</h1>
        <p>{session.owner ? "This browser workspace belongs to another account. Sign in with its original account." : "Existing chats and memories in this browser will remain here. Continue only if this is your own workspace."}</p>
        {!session.owner && <button className="nxa-submit" onClick={claimWorkspace}>Connect my workspace</button>}
        <button className="nxa-link" onClick={leaveGate}>Sign out</button>
        {gateError && <p role="alert">{gateError}</p>}
      </section>
    </main></AuthCursor>
  );
  if (locked === session.user.uid) return <PinUnlock user={session.user} onUnlock={() => {
    localStorage.removeItem("nexus_locked_" + session.user.uid); setLocked(null);
  }} onLogout={async () => {
    try { await signOut(auth); setLocked(null); }
    catch { setGateError("Unable to sign out."); }
  }} />;
  if (awakened !== session.user.uid && !localStorage.getItem("nexus_awakened_" + session.user.uid)) return <AuthCursor><Awakening user={session.user} onComplete={() => {
    localStorage.setItem("nexus_awakened_" + session.user.uid, "1");
    setAwakened(session.user.uid);
  }} /></AuthCursor>;
  return <Workspace key={session.user.uid} user={session.user} onLock={() => {
    if (!localStorage.getItem("nexus_offline_pin_" + session.user.uid)) { window.alert("Set your offline PIN first."); return; }
    localStorage.setItem("nexus_locked_" + session.user.uid, "1"); setLocked(session.user.uid);
  }} />;
}
export default App;
