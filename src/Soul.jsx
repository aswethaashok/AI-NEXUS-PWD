import { useState } from "react";
import "./Soul.css";
import { personalities } from "./soulConfig";
const order = ["nova", "alta", "nexus", "axiom", "luna"];
const hints = {nova:"Friendly",alta:"Professional",nexus:"Adaptive",axiom:"Analytical",luna:"Supportive"};
export default function Soul({user}) {
  const key = "nexus_soul_" + user.uid;
  const [selected,setSelected] = useState(() => {try {const value=localStorage.getItem(key);return personalities.some(p=>p.id===value)?value:"nexus";} catch {return "nexus";}});
  const [notice,setNotice] = useState("");
  const active = personalities.find(p=>p.id===selected);
  function choose(id) {try {localStorage.setItem(key,id);setSelected(id);setNotice("Personality preference saved.");} catch {setNotice("Unable to save preference.");}}
  return <section className="nsoul" style={{"--active-soul":active.color}}>
    <header className="nsoul-head"><span>SOUL / PERSONALIZE</span><h1>Intelligence, your way.</h1><p>Five souls. One connection.</p></header>
    <svg className="nsoul-wave" viewBox="0 0 600 48" aria-hidden="true"><path d="M0 24 Q30 -8 60 24 T120 24 T180 24 T240 24 T300 24 T360 24 T420 24 T480 24 T540 24 T600 24"/><path className="nsoul-wave-pulse" d="M0 24 Q30 -8 60 24 T120 24 T180 24 T240 24 T300 24 T360 24 T420 24 T480 24 T540 24 T600 24"/></svg>
    <div className="nsoul-grid">{order.map(id=>{const p=personalities.find(item=>item.id===id);return <button type="button" key={id} aria-pressed={selected===id} className={'nsoul-card '+(selected===id?'nsoul-selected ':'')+(id==='nexus'?'nsoul-centre':'')} style={{'--soul-color':p.color}} onClick={()=>choose(id)}><span className="nsoul-orb" aria-hidden="true">{id==='nexus'?'✧':p.icon}</span><span className="nsoul-name">{p.name}</span><span className="nsoul-role">{hints[id]}</span></button>;})}</div>
    <div className="nsoul-details"><strong>{active.name}</strong><p>{active.description}</p><span>✓ Active personality</span></div><p role="status" className="nsoul-notice">{notice}</p><p className="nsoul-note">Your AI. Your personality. Your privacy.</p>
  </section>;
}
