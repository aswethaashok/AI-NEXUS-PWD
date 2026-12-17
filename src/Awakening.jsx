import { useState } from "react";
import "./Awakening.css";
export default function Awakening({user,onComplete}) {
 const [error,setError]=useState("");
 function begin(){try{onComplete();}catch{setError("Unable to save onboarding. Please try again.");}}
 return <main className="nx-awake"><div className="nx-awake-content">
 <div className="nx-awake-kicker">N E X U S  /  A W A K E N I N G</div>
 <div className="nx-awake-orb" aria-hidden="true"><div className="nx-awake-core"/><div className="nx-awake-ring"/><div className="nx-awake-ring second"/><div className="nx-awake-ring third"/>{Array.from({length:24},(_,i)=><i key={i} style={{"--angle":`${i*15}deg`,"--distance":`${85+(i%4)*12}px`,"--delay":`${i*.12}s`}}/>)}</div>
 <div className="nx-awake-copy"><p className="nx-awake-kicker">YOUR PERSONAL INTELLIGENCE</p><h1>Hello, {user.displayName || "Explorer"}.</h1><p>I am NEXUS. Your intelligence, beyond connectivity.</p><p className="nx-awake-status">Workspace connected · Offline-first by design</p><button onClick={begin}>Begin Your Journey <span aria-hidden="true">→</span></button>{error&&<p role="alert">{error}</p>}</div>
 </div></main>;
}
