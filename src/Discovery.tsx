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
  useEffect(() => {
    fetch("/api/discovery", { cache: "no-store" }).then(r => { if (!r.ok) throw Error(); return r.json(); })
      .then(d => setEntries(d.entries || [])).catch(() => setError(true));
  }, []);
  return <section className="concept-container discovery" id="descopera">
    <div className="discovery-heading"><span className="discovery-icon"><Compass size={23}/></span><div><span className="discovery-eyebrow">COMUNITATEA ÎN ACȚIUNE</span><h2>Descoperă comunitatea</h2></div></div>
    <p>Inițiative publicate voluntar de membri. Pentru a răspunde, autentifică-te.</p>
    <div style={{display:"flex", gap:8, flexWrap:"wrap"}}>
      {(["all","request","offer","project"] as const).map(k => <button key={k} type="button" className="c-btn c-btn-ghost discovery-filter" aria-pressed={filter===k} onClick={() => setFilter(k)}>{k==="all"?"Toate":labels[k]}</button>)}
    </div>
    {error ? <p>Panoul public nu este disponibil momentan.</p> : entries.length===0 ? <p>Nu există încă inițiative publice.</p> : null}
    <div className="discovery-grid">
      {entries.filter(e => filter==="all" || e.kind===filter).map(e => <article key={e.kind+e.id} className={"discovery-card discovery-"+e.kind}><div className="discovery-art">{e.kind==="request"?<HandHeart size={38}/>:e.kind==="offer"?<HeartHandshake size={38}/>:<FolderKanban size={38}/>}</div><div className="discovery-content"><small className="discovery-tag">{labels[e.kind]}{e.category ? " · "+e.category : ""}</small><h3>{e.title}</h3>{e.location && <small className="discovery-location"><MapPin size={14}/> {e.location}</small>}<p style={{whiteSpace:"pre-wrap"}}>{e.description}</p></div></article>)}
    </div>
  </section>;
}

export function DiscoveryManager({userId}: {userId:string}) {
  const [items,setItems] = useState<Entry[]>([]);
  const [published,setPublished] = useState<string[]>([]);
  const [message,setMessage] = useState("");
  const [busy,setBusy] = useState(false);
  useEffect(() => {
    let live=true;
    Promise.all(["requests","offers","projects"].map(p => fetch("/api/"+p,{cache:"no-store"}).then(r => {if(!r.ok) throw Error(); return r.json();})))
      .then(data => {if(live) setItems(data.flatMap((d,i) => (d[["requests","offers","projects"][i]] || []).filter((e:Entry) => e.user_id===userId).map((e:Entry) => ({...e,kind:(["request","offer","project"] as Kind[])[i]}))));})
      .catch(() => {if(live) setMessage("Nu am putut încărca inițiativele.");});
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
    {items.map(e=><div key={e.kind+e.id} style={{display:"flex",gap:12,alignItems:"center",flexWrap:"wrap",marginBlock:8}}>
      <span>{labels[e.kind]}: {e.title}</span><button type="button" className="button button-outline" disabled={busy || (!published.includes(e.kind+e.id) && e.status!=="open" && e.status!=="active")} onClick={()=>void toggle(e)}>{published.includes(e.kind+e.id)?"Retrage din public":"Publică în comunitate"}</button>
    </div>)}
  </section>;
}
