import { PublicDiscovery } from "./Discovery";
import { useEffect, useRef, useState, type FormEvent } from 'react';
import Dashboard from './Dashboard';
import {
  ArrowRight,
  CheckCircle2,
  FolderKanban,
  HandHeart,
  HeartHandshake,
  Info,
  LoaderCircle,
  Lock,
  MapPin,
  Menu,
  MessageCircle,
  ShieldCheck,
  Sparkles,
  Star,
  UserCheck,
  Users,
  X
} from 'lucide-react';

type User = {
  id: string;
  email: string;
  displayName: string;
  role: string;
};

type AuthMode = 'login' | 'register' | 'forgot';
type BoardKind = 'request' | 'offer' | 'project';

type SampleEntry = {
  id: string;
  kind: BoardKind;
  category: string;
  location: string;
  title: string;
  summary: string;
  authorLabel: string;
};

const KIND_META: Record<BoardKind, { label: string; shortLabel: string; chipClass: string; cta: string }> = {
  request: {
    label: 'Cerere de ajutor',
    shortLabel: 'Cereri',
    chipClass: 'c-cat-request',
    cta: 'Oferă un răspuns'
  },
  offer: {
    label: 'Ofertă de ajutor',
    shortLabel: 'Oferte',
    chipClass: 'c-cat-offer',
    cta: 'Contactează membrul'
  },
  project: {
    label: 'Proiect comunitar',
    shortLabel: 'Proiecte',
    chipClass: 'c-cat-project',
    cta: 'Alătură-te proiectului'
  }
};

// Previzualizare ilustrativă — conținutul real al comunității se încarcă după autentificare.
const SAMPLE_ENTRIES: SampleEntry[] = [
  {
    id: 'req-1',
    kind: 'request',
    category: 'Educație',
    location: 'Iași',
    title: 'Meditator voluntar pentru matematică clasa a VIII-a',
    summary: 'Căutăm o persoană răbdătoare pentru 2 ore pe săptămână, online sau la bibliotecă, înainte de Evaluarea Națională.',
    authorLabel: 'Exemplu • Cerere'
  },
  {
    id: 'off-1',
    kind: 'offer',
    category: 'Reparații și servicii',
    location: 'Cluj-Napoca',
    title: 'Ajutor la mici reparații electrice și sanitare',
    summary: 'Pot oferi 3 ore sâmbăta pentru seniori sau familii aflate într-o perioadă dificilă, cu uneltele mele.',
    authorLabel: 'Exemplu • Ofertă'
  },
  {
    id: 'prj-1',
    kind: 'project',
    category: 'Comunitate',
    location: 'Brașov',
    title: 'Bibliotecă de cartier și schimb de cărți pentru copii',
    summary: 'Strângem volume în stare bună și construim împreună un colț de lectură accesibil tuturor familiilor din zonă.',
    authorLabel: 'Exemplu • Proiect'
  },
  {
    id: 'req-2',
    kind: 'request',
    category: 'Transport',
    location: 'Timișoara',
    title: 'Însoțire și transport la un control medical dimineața',
    summary: 'Un vecin senior are nevoie de drum dus-întors marți dimineața până la policlinică.',
    authorLabel: 'Exemplu • Cerere'
  },
  {
    id: 'off-2',
    kind: 'offer',
    category: 'Tehnologie',
    location: 'Online',
    title: 'Configurare telefon, email și aplicații pentru părinți',
    summary: 'Explic pas cu pas cum să folosească serviciile digitale în siguranță, fără grabă și pe înțelesul tuturor.',
    authorLabel: 'Exemplu • Ofertă'
  },
  {
    id: 'prj-2',
    kind: 'project',
    category: 'Alimente și bunuri',
    location: 'Sibiu',
    title: 'Rețea locală de pachete alimentare pentru weekend',
    summary: 'Coordonăm voluntari și donatori pentru sprijin discret și constant către familii recomandate de comunitate.',
    authorLabel: 'Exemplu • Proiect'
  }
];

function BrandMark() {
  return (
    <span className="c-brand-mark" aria-hidden="true">
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
        <path d="M12 3.5a8.5 8.5 0 1 0 7.36 12.75" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" />
        <path d="M8.5 12.5 12 9l3.5 3.5L12 16l-3.5-3.5Z" fill="#f1a884" />
        <circle cx="18.2" cy="7.2" r="2.2" fill="#f1a884" />
      </svg>
    </span>
  );
}

function App() {
  const [authMode, setAuthMode] = useState<AuthMode | null>(null);
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(false);
  const authLock = useRef(false);
  const [checkingSession, setCheckingSession] = useState(true);
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [heroTab, setHeroTab] = useState<BoardKind>('request');
  const [boardFilter, setBoardFilter] = useState<'all' | BoardKind>('all');
  const [selectedEntry, setSelectedEntry] = useState<SampleEntry | null>(null);

  useEffect(() => {
    let active = true;
    fetch('/api/auth/me', { credentials: 'same-origin', cache: 'no-store' })
      .then(async response => response.ok ? response.json() : null)
      .then(data => {
        if (active && data?.authenticated && data.user) setUser(data.user as User);
      })
      .catch(() => {
        // O sesiune indisponibilă nu blochează vizitarea paginii publice.
      })
      .finally(() => {
        if (active) setCheckingSession(false);
      });
    return () => { active = false; };
  }, []);

  // Aplică tema luminoasă doar pe pagina publică, fără să afecteze tema din Dashboard.
  useEffect(() => {
    if (!user) {
      document.body.classList.add('concept-public-body');
    } else {
      document.body.classList.remove('concept-public-body');
    }
    return () => {
      document.body.classList.remove('concept-public-body');
    };
  }, [user]);

  useEffect(() => {
    if (!authMode) return;
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape' && !loading) setAuthMode(null);
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [authMode, loading]);

  function openAuth(mode: AuthMode) {
    setError('');
    setNotice('');
    setMobileMenuOpen(false);
    setAuthMode(mode);
  }

  async function handleAuthSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (authLock.current) return;
    authLock.current = true;
    const form = new FormData(event.currentTarget);
    setLoading(true);
    setError('');
    setNotice('');
    const email = String(form.get('email') || '').trim();
    const password = String(form.get('password') || '');
    const isRegister = authMode === 'register';
    const isForgot = authMode === 'forgot';
    const endpoint = isRegister ? '/api/auth/register' : isForgot ? '/api/auth/forgot-password' : '/api/auth/login';
    const payload = isRegister
      ? {
          displayName: String(form.get('displayName') || '').trim(),
          email,
          password,
          website: String(form.get('website') || ''),
          ageConfirmed: form.get('ageConfirmed') === 'on',
          termsAccepted: form.get('termsAccepted') === 'on',
          privacyAcknowledged: form.get('privacyAcknowledged') === 'on'
        }
      : isForgot
        ? { email }
        : { email, password };

    try {
      const response = await fetch(endpoint, {
        method: 'POST',
        credentials: 'same-origin',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        if (data.code === 'EMAIL_NOT_VERIFIED') {
          throw new Error('Adresa de email nu a fost confirmată. Deschide linkul primit prin email înainte de autentificare.');
        }
        throw new Error(data.error || 'Solicitarea nu a putut fi procesată.');
      }
      if (isRegister) {
        setAuthMode(null);
        setNotice('Contul a fost creat. Verifică inboxul și confirmă adresa de email folosind linkul trimis de COM-Unity.');
      } else if (isForgot) {
        setAuthMode('login');
        setNotice('Dacă există un cont verificat cu această adresă, vei primi un email cu instrucțiunile de resetare.');
      } else {
        setUser(data.user as User);
        setAuthMode(null);
        setNotice('Autentificare reușită. Bine ai revenit!');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'A apărut o eroare. Încearcă din nou.');
    } finally {
      authLock.current = false;
      setLoading(false);
    }
  }

  async function handleLogout() {
    setLoading(true);
    try {
      const response = await fetch('/api/auth/logout', {
        method: 'POST',
        credentials: 'same-origin'
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data.error || 'Nu am putut încheia sesiunea.');
      setUser(null);
      setNotice('Ai ieșit din cont.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Nu am putut încheia sesiunea. Încearcă din nou.');
    } finally {
      setLoading(false);
    }
  }

  const heroEntries = SAMPLE_ENTRIES.filter(entry => entry.kind === heroTab);
  const filteredBoard = boardFilter === 'all'
    ? SAMPLE_ENTRIES
    : SAMPLE_ENTRIES.filter(entry => entry.kind === boardFilter);

  if (user) {
    return (
      <main className="app-shell">
        <Dashboard
          user={user}
          onLogout={handleLogout}
          loading={loading}
          onProfileUpdated={displayName => setUser(current => current ? { ...current, displayName } : current)}
        />
      </main>
    );
  }

  return (
    <div className="concept-shell">
      <header className="c-header">
        <div className="concept-container c-header-inner">
          <a className="c-brand" href="/">
            <BrandMark />
            <span>COM-<em>Unity</em></span>
          </a>

          <nav className="c-nav" aria-label="Navigare principală">
            <a href="#cum-functioneaza">Cum funcționează</a>
            <a href="#descopera">Descoperă comunitatea</a>
            <a href="#panou">Panou ilustrativ</a>
            <a href="#platforma">Platformă</a>
            <a href="#garantii">Garanții</a>
          </nav>

          <div className="c-header-actions">
            <button
              type="button"
              className="c-btn c-btn-ghost"
              onClick={() => openAuth('login')}
              disabled={checkingSession}
            >
              Autentificare
            </button>
            <button
              type="button"
              className="c-btn c-btn-primary"
              onClick={() => openAuth('register')}
            >
              Intră în comunitate <ArrowRight size={16} />
            </button>
          </div>

          <button
            type="button"
            className="c-menu-btn"
            aria-label={mobileMenuOpen ? 'Închide meniul' : 'Deschide meniul'}
            aria-expanded={mobileMenuOpen}
            onClick={() => setMobileMenuOpen(open => !open)}
          >
            {mobileMenuOpen ? <X size={20} /> : <Menu size={20} />}
          </button>
        </div>

        <div className={`c-mobile-drawer ${mobileMenuOpen ? 'is-open' : ''}`}>
          <a href="#cum-functioneaza" onClick={() => setMobileMenuOpen(false)}>Cum funcționează</a>
          <a href="#panou" onClick={() => setMobileMenuOpen(false)}>Panou ilustrativ</a>
          <a href="#platforma" onClick={() => setMobileMenuOpen(false)}>Platformă</a>
          <a href="#garantii" onClick={() => setMobileMenuOpen(false)}>Garanții</a>
          <div className="c-mobile-actions">
            <button type="button" className="c-btn c-btn-ghost" onClick={() => openAuth('login')} disabled={checkingSession}>
              Autentificare
            </button>
            <button type="button" className="c-btn c-btn-primary" onClick={() => openAuth('register')}>
              Intră în comunitate <ArrowRight size={16} />
            </button>
          </div>
        </div>
      </header>

      {(notice || error) && (
        <div className="concept-container">
          <div className={`c-notice ${error ? 'c-notice-err' : 'c-notice-ok'}`} role="status">
            <span>{error || notice}</span>
            <button type="button" aria-label="Închide mesajul" onClick={() => { setError(''); setNotice(''); }}>
              <X size={17} />
            </button>
          </div>
        </div>
      )}

      <main>
        <PublicDiscovery />
        {/* Hero */}
        <section className="concept-container c-hero" id="despre">
          <div>
            <span className="c-pill">
              <HeartHandshake size={14} /> Rețeaua națională de ajutor reciproc
            </span>

            <h1>
              Când un vecin întinde mâna, <em>toată comunitatea</em> respiră.
            </h1>

            <p className="c-hero-lead">
              COM-Unity aduce la un loc oamenii care au nevoie de sprijin, pe cei care pot dărui timp sau pricepere
              și inițiativele locale care schimbă lucrurile în bine — simplu, verificat și cu respect.
            </p>

            <div className="c-hero-actions">
              <button type="button" className="c-btn c-btn-primary c-btn-lg" onClick={() => openAuth('register')}>
                Creează cont gratuit <ArrowRight size={17} />
              </button>
              <a className="c-btn c-btn-ghost c-btn-lg" href="#panou">
                Explorează panoul
              </a>
            </div>

            <div className="c-trust-row">
              <span className="c-trust-item"><UserCheck size={16} /> Conturi confirmate pe email</span>
              <span className="c-trust-item"><ShieldCheck size={16} /> Moderare și raportare</span>
              <span className="c-trust-item"><Lock size={16} /> Mesagerie privată între membri</span>
            </div>
          </div>

          {/* Interactive Preview Widget */}
          <aside className="c-pulse" aria-label="Previzualizare panou comunitate">
            <div className="c-pulse-top">
              <span className="c-pulse-title">
                <span className="c-pulse-dot" /> Panoul comunității
              </span>
              <span className="c-pulse-tag">Exemplu ilustrativ</span>
            </div>

            <div className="c-pulse-tabs" role="tablist" aria-label="Tipuri de anunțuri">
              {(['request', 'offer', 'project'] as BoardKind[]).map(kind => (
                <button
                  key={kind}
                  type="button"
                  role="tab"
                  aria-selected={heroTab === kind}
                  className={`c-pulse-tab ${heroTab === kind ? 'is-active' : ''}`}
                  onClick={() => setHeroTab(kind)}
                >
                  {kind === 'request' ? <HandHeart size={14} /> : kind === 'offer' ? <HeartHandshake size={14} /> : <FolderKanban size={14} />}
                  {KIND_META[kind].shortLabel}
                </button>
              ))}
            </div>

            <div className="c-pulse-body">
              {heroEntries.map(entry => (
                <article className="c-pulse-item" key={entry.id}>
                  <div className="c-pulse-item-head">
                    <span className={`c-cat-chip ${KIND_META[entry.kind].chipClass}`}>
                      {entry.category}
                    </span>
                    <span className="c-meta-loc">
                      <MapPin size={12} /> {entry.location}
                    </span>
                  </div>
                  <h3>{entry.title}</h3>
                  <p>{entry.summary}</p>
                </article>
              ))}
            </div>

            <div className="c-pulse-foot">
              <span>Conținutul real este vizibil membrilor.</span>
              <button type="button" onClick={() => openAuth('register')}>
                Alătură-te <ArrowRight size={13} />
              </button>
            </div>
          </aside>
        </section>

        {/* Pillars Strip */}
        <section className="c-strip" aria-label="Pilonii comunității">
          <div className="concept-container c-strip-grid">
            <div className="c-strip-item">
              <span className="c-strip-icon"><HandHeart size={20} /></span>
              <div>
                <strong>Ajutor direct</strong>
                <span>Publici rapid o nevoie concretă și primești răspunsuri de la membri verificați.</span>
              </div>
            </div>
            <div className="c-strip-item">
              <span className="c-strip-icon"><HeartHandshake size={20} /></span>
              <div>
                <strong>Timp și resurse</strong>
                <span>Oferi experiență, unelte, transport sau ore de voluntariat exact unde contează.</span>
              </div>
            </div>
            <div className="c-strip-item">
              <span className="c-strip-icon"><FolderKanban size={20} /></span>
              <div>
                <strong>Proiecte locale</strong>
                <span>Strângi oameni în jurul unei idei comune și urmărești fiecare etapă până la final.</span>
              </div>
            </div>
          </div>
        </section>

        {/* How It Works */}
        <section className="c-section" id="cum-functioneaza">
          <div className="concept-container">
            <div className="c-section-head">
              <span className="c-pill c-pill-sage">Cum funcționează</span>
              <h2>Trei pași simpli de la <em>intenție</em> la sprijin real.</h2>
              <p>
                Fără fluxuri complicate sau feed-uri zgomotoase. COM-Unity este gândit ca un avizier digital calm,
                în care fiecare anunț își găsește omul potrivit.
              </p>
            </div>

            <div className="c-steps">
              <article className="c-step-card">
                <div className="c-step-num">01</div>
                <h3>Îți confirmi profilul</h3>
                <p>
                  Creezi un cont în câteva secunde și confirmi adresa de email, ca fiecare membru din comunitate
                  să știe că discută cu o persoană reală (18+).
                </p>
              </article>

              <article className="c-step-card">
                <div className="c-step-num">02</div>
                <h3>Publici sau descoperi</h3>
                <p>
                  Deschizi o cerere de ajutor, postezi ce poți oferi sau intri într-un proiect comunitar filtrat pe
                  categorii și localitate.
                </p>
              </article>

              <article className="c-step-card">
                <div className="c-step-num">03</div>
                <h3>Colaborați cu încredere</h3>
                <p>
                  Discutați direct prin mesagerie, primiți notificări la fiecare răspuns și lăsați evaluări după
                  proiectele finalizate împreună.
                </p>
              </article>
            </div>
          </div>
        </section>

        {/* Interactive Board Preview */}
        <section className="c-section c-section-muted" id="panou">
          <div className="concept-container">
            <div className="c-board-head">
              <div className="c-section-head">
                <span className="c-pill">Panou interactiv</span>
                <h2>Cum arată o zi în <em>COM-Unity</em>.</h2>
                <p>Filtrează exemplele și apasă pe un card pentru a vedea cum pornește colaborarea.</p>
              </div>

              <div className="c-filters" role="group" aria-label="Filtrează exemplele">
                <button
                  type="button"
                  className={`c-filter-btn ${boardFilter === 'all' ? 'is-active' : ''}`}
                  onClick={() => setBoardFilter('all')}
                >
                  Toate
                </button>
                {(['request', 'offer', 'project'] as BoardKind[]).map(kind => (
                  <button
                    key={kind}
                    type="button"
                    className={`c-filter-btn ${boardFilter === kind ? 'is-active' : ''}`}
                    onClick={() => setBoardFilter(kind)}
                  >
                    {KIND_META[kind].shortLabel}
                  </button>
                ))}
              </div>
            </div>

            <div className="c-board-grid">
              {filteredBoard.map(entry => {
                const isSelected = selectedEntry?.id === entry.id;
                return (
                  <button
                    key={entry.id}
                    type="button"
                    className={`c-entry-card ${isSelected ? 'is-selected' : ''}`}
                    onClick={() => setSelectedEntry(isSelected ? null : entry)}
                  >
                    <div className="c-entry-meta">
                      <span className={`c-cat-chip ${KIND_META[entry.kind].chipClass}`}>
                        {KIND_META[entry.kind].label}
                      </span>
                      <span className="c-entry-cat">{entry.category}</span>
                    </div>
                    <h3>{entry.title}</h3>
                    <p>{entry.summary}</p>
                    <div className="c-entry-foot">
                      <span className="c-meta-loc"><MapPin size={13} /> {entry.location}</span>
                      <span className="c-entry-action">
                        {KIND_META[entry.kind].cta} <ArrowRight size={13} />
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>

            {selectedEntry && (
              <div className="c-preview-callout" role="status">
                <div>
                  <strong>Vrei să răspunzi la „{selectedEntry.title}”?</strong>
                  <p>Acesta este un exemplu ilustrativ. Autentifică-te sau creează un cont pentru a accesa anunțurile reale din comunitate.</p>
                </div>
                <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
                  <button type="button" className="c-btn c-btn-ghost" onClick={() => openAuth('login')}>
                    Autentificare
                  </button>
                  <button type="button" className="c-btn c-btn-primary" onClick={() => openAuth('register')}>
                    Creează cont <ArrowRight size={15} />
                  </button>
                </div>
              </div>
            )}

            <p className="c-disclaimer">
              <Info size={14} />
              Cardurile de mai sus sunt exemple ilustrative pentru prezentarea conceptului — anunțurile reale sunt accesibile doar membrilor autentificați.
            </p>
          </div>
        </section>

        {/* Feature Bento */}
        <section className="c-section" id="platforma">
          <div className="concept-container">
            <div className="c-section-head">
              <span className="c-pill c-pill-sage">Ce găsești în platformă</span>
              <h2>Tot ce ai nevoie pentru <em>solidaritate</em> bine organizată.</h2>
              <p>
                Fiecare secțiune din panoul membrilor este construită în jurul nevoilor reale ale unei comunități locale.
              </p>
            </div>

            <div className="c-bento">
              <article className="c-bento-card is-wide is-warm">
                <span className="c-bento-icon"><HandHeart size={22} /></span>
                <h3>Cereri și răspunsuri clare</h3>
                <p>
                  Publici o cerere pe categorie și zonă, urmărești statusul ei și primești răspunsuri direct în
                  platformă, cu notificări pentru fiecare mesaj nou.
                </p>
              </article>

              <article className="c-bento-card is-wide is-tint">
                <span className="c-bento-icon"><FolderKanban size={22} /></span>
                <h3>Proiecte comunitare cu echipă</h3>
                <p>
                  Transformi o idee bună în inițiativă concretă: alți membri se pot alătura proiectului, urmări
                  progresul și se pot evalua reciproc la finalizare.
                </p>
              </article>

              <article className="c-bento-card">
                <span className="c-bento-icon"><HeartHandshake size={21} /></span>
                <h3>Oferte de sprijin</h3>
                <p>Împărtășește timpul, cunoștințele sau resursele pe care le poți pune la dispoziție comunității.</p>
              </article>

              <article className="c-bento-card">
                <span className="c-bento-icon"><MessageCircle size={21} /></span>
                <h3>Mesagerie directă</h3>
                <p>Coordonezi detaliile cu ceilalți membri în conversații private, cu indicator pentru mesajele necitite.</p>
              </article>

              <article className="c-bento-card">
                <span className="c-bento-icon"><Star size={21} /></span>
                <h3>Evaluări și clasament</h3>
                <p>Membrii activi și apreciați în proiecte finalizate sunt evidențiați pentru a construi încredere.</p>
              </article>
            </div>
          </div>
        </section>

        {/* Trust & Safety Manifesto */}
        <section className="c-trust-section" id="garantii">
          <div className="concept-container c-trust-layout">
            <div>
              <span className="c-pill">
                <ShieldCheck size={14} /> Siguranță & respect
              </span>
              <h2>O comunitate funcționează doar când te simți <em>în siguranță</em>.</h2>
              <p className="c-trust-lead">
                Construim COM-Unity cu măsuri concrete de protecție a contului și a datelor, fără compromisuri și
                cu reguli clare pentru toți membrii.
              </p>
              <button type="button" className="c-btn c-btn-light c-btn-lg" onClick={() => openAuth('register')}>
                Începe cu un cont verificat <ArrowRight size={16} />
              </button>
            </div>

            <div className="c-trust-grid">
              <article className="c-trust-card">
                <CheckCircle2 size={22} />
                <h3>Confirmare pe email</h3>
                <p>Accesul în comunitate este permis doar după confirmarea adresei de email prin link unic.</p>
              </article>

              <article className="c-trust-card">
                <Users size={22} />
                <h3>Comunitate 18+</h3>
                <p>Înregistrarea cere confirmarea vârstei minime și acceptarea explicită a termenilor și politicii de confidențialitate.</p>
              </article>

              <article className="c-trust-card">
                <ShieldCheck size={22} />
                <h3>Raportare și moderare</h3>
                <p>Orice anunț sau comportament nepotrivit poate fi semnalat echipei de moderare direct din panou.</p>
              </article>

              <article className="c-trust-card">
                <Sparkles size={22} />
                <h3>Control asupra contului</h3>
                <p>Îți poți actualiza profilul, avatarul sau solicita anonimizarea contului și ștergerea mesajelor private.</p>
              </article>
            </div>
          </div>
        </section>

        {/* Final CTA */}
        <section className="c-cta">
          <div className="concept-container">
            <div className="c-cta-box">
              <div>
                <h2>Un gest mic azi poate schimba o săptămână întreagă.</h2>
                <p>
                  Intră în COM-Unity și vezi unde poți ajuta sau cine îți poate fi alături în comunitatea ta.
                </p>
              </div>
              <div className="c-cta-actions">
                <button type="button" className="c-btn c-btn-dark c-btn-lg" onClick={() => openAuth('register')}>
                  Creează cont gratuit <ArrowRight size={17} />
                </button>
                <span>Ai deja cont? Conectează-te din meniul de sus.</span>
              </div>
            </div>
          </div>
        </section>
      </main>

      <footer className="c-footer">
        <div className="concept-container c-footer-inner">
          <a className="c-brand" href="/">
            <BrandMark />
            <span>COM-<em>Unity</em></span>
          </a>
          <span className="c-footer-copy">© 2026 COM-Unity. Împreună putem mai mult.</span>
          <nav className="c-footer-links" aria-label="Documente legale">
            <a href="/confidentialitate.html">Confidențialitate</a>
            <a href="/termeni.html">Termeni și condiții</a>
            <a href="/cookies.html">Cookie-uri</a>
          </nav>
        </div>
      </footer>

      {authMode && (
        <div
          className="concept-modal-backdrop"
          onMouseDown={event => {
            if (event.target === event.currentTarget && !loading) setAuthMode(null);
          }}
        >
          <section className="concept-modal" role="dialog" aria-modal="true" aria-labelledby="auth-title">
            <button
              type="button"
              className="c-modal-close"
              aria-label="Închide"
              onClick={() => setAuthMode(null)}
              disabled={loading}
            >
              <X size={18} />
            </button>

            <div style={{ marginBottom: '14px' }}><BrandMark /></div>
            <span className="c-pill c-pill-sage">COM-Unity • Comunitate</span>
            <h2 id="auth-title">
              {authMode === 'register'
                ? 'Creează un cont'
                : authMode === 'forgot'
                  ? 'Recuperare parolă'
                  : 'Bine ai revenit'}
            </h2>
            <p className="c-modal-sub">
              {authMode === 'register'
                ? 'Alătură-te oamenilor care se sprijină unii pe alții.'
                : authMode === 'forgot'
                  ? 'Introdu adresa de email asociată contului.'
                  : 'Autentifică-te pentru a intra în panoul comunității.'}
            </p>

            <form className="c-modal-form" onSubmit={handleAuthSubmit}>
              {authMode === 'register' && (
                <label>
                  Nume afișat
                  <input name="displayName" type="text" minLength={2} maxLength={80} autoComplete="name" placeholder="Cum te numești?" required />
                </label>
              )}

              <label>
                Adresă de email
                <input name="email" type="email" maxLength={254} autoComplete="email" placeholder="nume@exemplu.ro" required />
              </label>

              {authMode !== 'forgot' && (
                <label>
                  Parolă
                  <input
                    name="password"
                    type="password"
                    minLength={authMode === 'register' ? 12 : 1}
                    maxLength={128}
                    autoComplete={authMode === 'register' ? 'new-password' : 'current-password'}
                    placeholder={authMode === 'register' ? 'Minimum 12 caractere' : 'Parola ta'}
                    required
                  />
                </label>
              )}

              {authMode === 'register' && (
                <fieldset className="c-consents">
                  <legend>Confirmări obligatorii</legend>
                  <label className="c-consent-row">
                    <input type="checkbox" name="ageConfirmed" required />
                    <span>Confirm că am împlinit 18 ani.</span>
                  </label>
                  <label className="c-consent-row">
                    <input type="checkbox" name="termsAccepted" required />
                    <span>Am citit și accept <a href="/termeni.html" target="_blank" rel="noreferrer">Termenii și condițiile</a>.</span>
                  </label>
                  <label className="c-consent-row">
                    <input type="checkbox" name="privacyAcknowledged" required />
                    <span>Confirm că am citit <a href="/confidentialitate.html" target="_blank" rel="noreferrer">Politica de confidențialitate</a>.</span>
                  </label>
                </fieldset>
              )}

              {authMode === 'register' && (
                <div className="honeypot" aria-hidden="true">
                  <label>Website<input name="website" type="text" tabIndex={-1} autoComplete="off" /></label>
                </div>
              )}

              {error && <p className="c-form-err" role="alert">{error}</p>}

              <button className="c-modal-submit" type="submit" disabled={loading}>
                {loading
                  ? <><LoaderCircle className="spin" size={18} /> Se procesează...</>
                  : authMode === 'register'
                    ? 'Creează contul'
                    : authMode === 'forgot'
                      ? 'Trimite instrucțiunile'
                      : 'Autentificare'}
              </button>
            </form>

            <p className="c-modal-switch">
              {authMode === 'login' ? 'Ai uitat parola?' : authMode === 'forgot' ? 'Îți amintești parola?' : 'Ai deja un cont?'}{' '}
              <button
                type="button"
                onClick={() => {
                  setError('');
                  setNotice('');
                  setAuthMode(authMode === 'login' ? 'forgot' : 'login');
                }}
              >
                {authMode === 'login' ? 'Recuperează parola' : authMode === 'forgot' ? 'Revino la autentificare' : 'Autentifică-te'}
              </button>
            </p>
            <p className="c-modal-legal">Prin continuare, folosești COM-Unity în mod responsabil și respecți comunitatea.</p>
          </section>
        </div>
      )}
    </div>
  );
}

export default App;
