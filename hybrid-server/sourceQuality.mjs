export function canonicalUrl(value) {
 try { const u=new URL(value); if(!['http:','https:'].includes(u.protocol))return ''; u.hash=''; for(const k of [...u.searchParams.keys()])if(/^(utm_.*|fbclid|gclid|ref|mc_cid|mc_eid)$/i.test(k))u.searchParams.delete(k);u.searchParams.sort();return u.hostname.toLowerCase().replace(/^www\./,'')+u.pathname.replace(/\/+$/,'')+u.search; }catch{return ''}
}
export function isDirectPage(value){try{const u=new URL(value);const p=u.pathname.replace(/\/+$/,'');return !!p && !/\/(?:news|blog|blogs|articles|announcements|updates|category|topics|search|home|index\.html)$/i.test(p)&&! /\/category\//i.test(p)}catch{return false}}
export function uniqueNew(results,excluded=[]){const seen=new Set(excluded.map(canonicalUrl).filter(Boolean));return results.filter(x=>{const k=canonicalUrl(x.url);if(!k||seen.has(k))return false;seen.add(k);return true})}
