import "./discovery.css";
import { HandHeart, HeartHandshake, FolderKanban, Compass, MapPin } from "lucide-react";
import { useEffect, useState } from "react";

type Kind = "request" | "offer" | "project";
type Entry = { id: string; kind: Kind; title: string; description: string; category?: string; location?: string; user_id?: string; status?: string };
const labels: Record<Kind, string> = { request: "Cerere", offer: "Ofertă", project: "Proiect" };

export function PublicDiscovery() {
  const [entries, setEntries] = useState<Entry[]>([]);
  const [filter, setFilter] = useState<"all" | Kind>("all");
  const [error, setError] = useState(false);
  const [loading, setLoading] = useState(true);
  const [retry, setRetry] = useState(0);
  useEffect(() => {
    let active = true;
    setLoading(true);
    setError(false);
    fetch("/api/discovery", { cache: "no-store" }).then(r => { if (!r.ok) throw Error(); return r.json(); })
      .then(data => { if (active) setEntries(data.entries || []); })
      .catch(() => { if (active) setError(true); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [retry]);
  return <section className="concept-container discovery" id="descopera">
    <div className="discovery-heading"><span className="discovery-icon"><Compass size={23}/></span><div><span className="discovery-eyebrow">COMUNITATEA ÎN ACȚIUNE</span><h2>Descoperă comunitatea</h2></div></div>
    <p>Inițiative publicate voluntar de membri. Pentru a răspunde, autentifică-te.</p>
    <div style={{display:"flex", gap:8, flexWrap:"wrap"}}>
      {(["all","request","offer","project"] as const).map(k => <button key={k} type="button" className="c-btn c-btn-ghost discovery-filter" aria-pressed={filter===k} onClick={() => setFilter(k)}>{k==="all"?"Toate":labels[k]}</button>)}
    </div>
    {error ? <div className="discovery-state discovery-state-error" role="alert"><strong>Nu am putut încărca inițiativele.</strong><span>Verifică conexiunea și încearcă din nou.</span><button type="button" className="c-btn c-btn-ghost discovery-filter" onClick={() => setRetry(value => value + 1)}>Reîncearcă</button></div> :
      loading ? <div className="discovery-state" role="status" aria-live="polite"><span className="discovery-loader" aria-hidden="true"/><strong>Descoperim inițiativele comunității…</strong><span>Pregătim cele mai recente cereri, oferte și proiecte.</span></div> :
      entries.filter(e => filter==="all" || e.kind===filter).length===0 ? <div className="discovery-state"><strong>{entries.length===0 ? "Comunitatea abia începe." : "Nu sunt inițiative în această categorie."}</strong><span>{entries.length===0 ? "Revino în curând pentru a descoperi primele inițiative." : "Alege alt filtru pentru a explora ce se întâmplă în comunitate."}</span></div> : null}
    <div className="discovery-grid" aria-busy={loading}>
      {!loading && !error && entries.filter(e => filter==="all" || e.kind===filter).map(e => <article key={e.kind+e.id} className={"discovery-card discovery-"+e.kind}><div className="discovery-art">{e.kind==="request"?<HandHeart size={38}/>:e.kind==="offer"?<HeartHandshake size={38}/>:<FolderKanban size={38}/>}</div><div className="discovery-content"><small className="discovery-tag">{labels[e.kind]}{e.category ? " · "+e.category : ""}</small><h3>{e.title}</h3>{e.location && <small className="discovery-location"><MapPin size={14}/> {e.location}</small>}<p style={{whiteSpace:"pre-wrap"}}>{e.description}</p></div></article>)}
    </div>
  </section>;
}

export function DiscoveryManager({userId}: {userId:string}) {
  const [items,setItems] = useState<Entry[]>([]);
  const [published,setPublished] = useState<string[]>([]);
  const [message,setMessage] = useState("");
  const [busy,setBusy] = useState(false);
  const [loading,setLoading] = useState(true);
  useEffect(() => {
    let live=true;
    Promise.all(["requests","offers","projects"].map(p => fetch("/api/"+p,{cache:"no-store"}).then(r => {if(!r.ok) throw Error(); return r.json();})))
      .then(data => {if(live) setItems(data.flatMap((d,i) => (d[["requests","offers","projects"][i]] || []).filter((e:Entry) => e.user_id===userId).map((e:Entry) => ({...e,kind:(["request","offer","project"] as Kind[])[i]}))));})
      .catch(() => {if(live) setMessage("Nu am putut încărca inițiativele.");})
      .finally(() => {if(live) setLoading(false);});
    fetch("/api/discovery",{cache:"no-store"}).then(r=>r.json()).then(d=>{if(live) setPublished((d.entries||[]).map((e:Entry)=>e.kind+e.id));}).catch(()=>{});
    return ()=>{live=false;};
  },[userId]);
  async function toggle(e:Entry) {
    const key=e.kind+e.id, publish=!published.includes(key);
    if(publish && !window.confirm("Textul și localitatea vor fi vizibile public. Confirmi publicarea?")) return;
    setBusy(true); setMessage("");
    try {
      const r=await fetch("/api/discovery",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({kind:e.kind,id:e.id,publish})});
      if(!r.ok) throw Error();
      setPublished(old=>publish?[...old,key]:old.filter(k=>k!==key));
      setMessage(publish?"Publicat în comunitate.":"Retras din panoul public.");
    } catch {setMessage("Nu am putut actualiza publicarea.");} finally {setBusy(false);}
  }
  return <section className="dashboard-card discovery-manager"><h2>Publicare în comunitate</h2><p>Alege ce inițiative proprii vrei să fie vizibile fără autentificare.</p>
    {message && <p role="status">{message}</p>}
    {loading ? <div className="discovery-manager-state" role="status">Se încarcă inițiativele tale…</div> :
      items.length===0 ? <div className="discovery-manager-state">Nu ai încă inițiative eligibile pentru publicare. Creează o cerere, o ofertă sau un proiect pentru a le putea prezenta comunității.</div> : null}
    {items.map(e=><div key={e.kind+e.id} style={{display:"flex",gap:12,alignItems:"center",flexWrap:"wrap",marginBlock:8}}>
      <span>{labels[e.kind]}: {e.title}</span><button type="button" className="button button-outline" disabled={busy || (!published.includes(e.kind+e.id) && e.status!=="open" && e.status!=="active")} onClick={()=>void toggle(e)}>{published.includes(e.kind+e.id)?"Retrage din public":"Publică în comunitate"}</button>
    </div>)}
  </section>;
}
