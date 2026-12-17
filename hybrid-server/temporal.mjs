export function dateWindow(q, now=new Date()) {
 const today=new Date(Date.UTC(now.getFullYear(),now.getMonth(),now.getDate()));
 const shift=(d,n)=>new Date(d.getTime()+n*86400000);
 const iso=d=>d.toISOString().slice(0,10);
 let start,end=today; const s=q.toLowerCase();
 if (/\byesterday\b/.test(s)) start=end=shift(today,-1);
 else if (/\btoday\b/.test(s)) start=today;
 else if (/\bthis week\b/.test(s)) start=shift(today,-((today.getUTCDay()+6)%7));
 else if (/\blast week\b/.test(s)){end=shift(today,-((today.getUTCDay()+6)%7)-1);start=shift(end,-6);}
 else if (/\bthis month\b/.test(s)) start=new Date(Date.UTC(today.getUTCFullYear(),today.getUTCMonth(),1));
 else if (/\blast month\b/.test(s)){start=new Date(Date.UTC(today.getUTCFullYear(),today.getUTCMonth()-1,1));end=new Date(Date.UTC(today.getUTCFullYear(),today.getUTCMonth(),0));}
 else {const m=s.match(/\b(?:past|last) (\d{1,3}) days\b/);if(m&&+m[1]>0)start=shift(today,1-+m[1]);else if(/\bpast week\b/.test(s))start=shift(today,-6);}
 return start?{start:iso(start),end:iso(end)}:null;
}
export function publicationDate(x){const raw=x.published_date||x.publishedDate; if(!raw)return null;const d=new Date(raw);return Number.isFinite(d.getTime())?d.toISOString().slice(0,10):null;}
export function withinWindow(x,w){if(!w)return true;const d=publicationDate(x);return !!d&&d>=w.start&&d<=w.end;}
