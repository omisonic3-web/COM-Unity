import { useEffect, useState } from "react";
import { ArrowRight, HandHeart, HeartHandshake, FolderKanban, RefreshCw, Compass } from "lucide-react";

type Entry = { label: string; category?: string; created_at: string };
type Feed = { requests: Entry[]; offers: Entry[]; projects: Entry[] };

function PublicDiscovery({ onJoin }: { onJoin: () => void }) {
  const [feed, setFeed] = useState<Feed>({ requests: [], offers: [], projects: [] });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  async function load() {
    setLoading(true); setError("");
    try {
      const response = await fetch("/api/discover", { cache: "no-store" });
      const contentType = response.headers.get("content-type") || "";
      if (!contentType.includes("application/json")) {
        throw new Error("API-ul comunității nu este pornit în serverul local Vite. Interfața se afișează, dar datele publice pot fi testate doar într-un mediu Cloudflare Pages cu funcțiile API active.");
      }
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Nu am putut încărca activitatea publică.");
      setFeed({ requests: data.requests || [], offers: data.offers || [], projects: data.projects || [] });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Eroare la încărcare.");
    } finally { setLoading(false); }
  }

  useEffect(() => { void load(); }, []);

  const groups = [
    { key: "requests", title: "Cereri de ajutor", description: "Oameni care au nevoie de sprijin.", icon: HandHeart, items: feed.requests },
    { key: "offers", title: "Oferte de ajutor", description: "Oameni gata să ofere o mână de ajutor.", icon: HeartHandshake, items: feed.offers },
    { key: "projects", title: "Proiecte comunitare", description: "Inițiative care aduc schimbări.", icon: FolderKanban, items: feed.projects }
  ];

  return <section className="public-discovery" id="descopera">
    <div className="discovery-heading">
      <span className="eyebrow"><Compass size={16}/> Descoperă comunitatea</span>
      <h2>Vezi binele care se întâmplă. <span>Devino parte din el.</span></h2>
      <p>Poți explora platforma fără cont. Pentru a răspunde, a publica sau a lua legătura cu un membru, creează-ți un cont gratuit.</p>
      <div className="discovery-actions">
        <button className="button button-primary" onClick={onJoin}>Alătură-te comunității <ArrowRight size={17}/></button>
        <button className="discovery-refresh" onClick={() => void load()} disabled={loading}><RefreshCw size={15}/> Reîmprospătează</button>
      </div>
    </div>
    {error && <p className="discovery-message">{error}</p>}
    {loading ? <p className="discovery-empty">Se încarcă activitatea comunității…</p> : <div className="discovery-grid">
      {groups.map(group => <article className="discovery-column" key={group.key}>
        <div className="discovery-column-title"><group.icon size={21}/><div><h3>{group.title}</h3><p>{group.description}</p></div></div>
        {group.items.length ? <div className="discovery-list">{group.items.map((item, index) => <div className="discovery-item" key={group.key + index}>
          <strong>{item.label}</strong>
          <button className="discovery-item-action" onClick={onJoin}>Creează cont pentru a te implica <ArrowRight size={13}/></button>
          <div className="discovery-meta">
            {item.category && <span>{item.category}</span>}
            <time dateTime={item.created_at}>{new Date(item.created_at).toLocaleDateString("ro-RO")}</time>
          </div>
        </div>)}</div> : <p className="discovery-empty">Momentan nu sunt elemente publice în această secțiune.</p>}
        <button className="discovery-link" onClick={onJoin}>Implică-te în comunitate <ArrowRight size={15}/></button>
      </article>)}
    </div>}
    <p className="discovery-privacy">Pentru protejarea membrilor, vizitatorii văd doar informații publice de prezentare. Datele de contact și conversațiile rămân private.</p>
  </section>;
}

export default PublicDiscovery;
