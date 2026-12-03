import { useState } from 'react';
import { ArrowRight, HeartHandshake, HandHeart, ShieldCheck, Users, BookOpen, Utensils, HeartPulse, Home, Menu, X, Sparkles } from 'lucide-react';
import PublicDiscovery from './PublicDiscovery';
import './public-home.css';

type InterfaceTheme = 'ocean' | 'emerald' | 'violet' | 'rose' | 'amber' | 'light';
type Props = { onLogin: () => void; onRegister: () => void; isAuthenticated?: boolean; onDashboard?: () => void; theme: InterfaceTheme; onThemeChange: (theme: InterfaceTheme) => void };

function PublicLanding({ onLogin, onRegister, isAuthenticated = false, onDashboard, theme, onThemeChange }: Props) {
  const [menuOpen, setMenuOpen] = useState(false);

  function closeMenu() { setMenuOpen(false); }
  function primaryAction() { if (isAuthenticated) onDashboard?.(); else onRegister(); }

  return <div className={`new-home ${theme === "light" ? "" : "new-home-dark"}`} data-theme={theme}>
    <header className="nh-header">
      <a className="nh-brand" href="#acasa" aria-label="COM-Unity - Acasă">
        <span className="nh-brand-mark"><HeartHandshake size={23}/></span>
        <span>COM-<strong>Unity</strong></span>
      </a>
      <button className="nh-mobile-menu" onClick={() => setMenuOpen(v => !v)} aria-label={menuOpen ? 'Închide meniul' : 'Deschide meniul'} aria-expanded={menuOpen}>
        {menuOpen ? <X/> : <Menu/>}
      </button>
      <nav className={menuOpen ? 'nh-nav nh-nav-open' : 'nh-nav'} aria-label="Navigare principală">
        <a href="#cum-functioneaza" onClick={closeMenu}>Cum funcționează</a>
        <a href="#descopera" onClick={closeMenu}>Comunitate</a>
        <a href="#initiative" onClick={closeMenu}>Inițiative</a>
        <a href="#impact" onClick={closeMenu}>Impact</a>
        <a href="#contact" onClick={closeMenu}>Contact</a>
      </nav>
      <div className="nh-actions">
        <label className="nh-theme-control"><span className="sr-only">Tema platformei</span><select className="nh-theme-select" value={theme} onChange={event => onThemeChange(event.target.value as InterfaceTheme)} aria-label="Alege tema platformei"><option value="ocean">Ocean</option><option value="emerald">Emerald</option><option value="violet">Violet</option><option value="rose">Rose</option><option value="amber">Amber</option><option value="light">Light</option></select></label>
        {isAuthenticated ? (
          <button className="nh-login" onClick={onDashboard}>Panoul meu</button>
        ) : (
          <>
            <button className="nh-login" onClick={onLogin}>Autentificare</button>
            <button className="nh-join" onClick={onRegister}>Creează cont <ArrowRight size={16}/></button>
          </>
        )}
      </div>
    </header>

    <div className="nh-main" id="acasa">
      <section className="nh-hero">
        <div className="nh-hero-copy">
          <span className="nh-eyebrow"><Sparkles size={15}/> Comunitate • Unitate • Sprijin</span>
          <h1>Împreună construim o comunitate în care <em>nimeni nu rămâne singur la greu.</em></h1>
          <p>COM-Unity aduce împreună oameni care au nevoie de sprijin și oameni care pot oferi ajutor. Cu respect, demnitate și solidaritate, transformăm gesturile mici în schimbări reale.</p>
          <div className="nh-hero-actions">
            <button className="nh-join nh-join-large" onClick={primaryAction}>{isAuthenticated ? 'Panoul meu' : 'Vreau să mă implic'} <ArrowRight size={18}/></button>
            <a className="nh-outline" href="#descopera">Descoperă comunitatea</a>
          </div>
          <div className="nh-trust"><ShieldCheck size={18}/> Anunțurile și inițiativele sunt moderate pentru siguranța comunității.</div>
        </div>
        <div className="nh-hero-art" aria-hidden="true">
          <div className="nh-art-orbit nh-orbit-one"></div><div className="nh-art-orbit nh-orbit-two"></div>
          <div className="nh-art-card nh-photo-card">
            <img className="nh-hero-photo" src="https://images.unsplash.com/photo-1764006145420-df3006edf060?auto=format&fit=crop&w=1200&q=82" alt="" />
            <div className="nh-photo-overlay">
              <span className="nh-art-label">Binele se construiește împreună</span>
              <strong>Fiecare gest contează.</strong>
              <p>O comunitate mai apropiată începe cu un om care alege să ajute.</p>
              <div className="nh-art-foot"><span><span className="nh-dot"></span> Solidaritate în acțiune</span><HeartHandshake size={18}/></div>
            </div>
          </div>
          <div className="nh-float nh-float-top"><Users size={18}/> Oameni conectați</div>
          <div className="nh-float nh-float-bottom"><HeartPulse size={18}/> Sprijin real</div>
        </div>
      </section>

      <section className="nh-steps" id="cum-functioneaza">
        <div className="nh-section-heading">
          <span className="nh-kicker">Simplu și transparent</span>
          <h2>Cum funcționează COM-Unity</h2>
          <p>Fără birocrație inutilă. Ne concentrăm pe oameni și pe ajutorul de care au nevoie.</p>
        </div>
        <div className="nh-step-grid">
          <article className="nh-step"><span className="nh-step-number">01</span><div className="nh-step-icon"><HandHeart/></div><h3>Spui ce ai nevoie sau ce poți oferi</h3><p>Publici o cerere sau o ofertă de ajutor și alegi cum te poți implica.</p></article>
          <article className="nh-step"><span className="nh-step-number">02</span><div className="nh-step-icon"><ShieldCheck/></div><h3>Construim un spațiu de încredere</h3><p>Protejăm comunitatea prin moderare și păstrarea privată a datelor personale.</p></article>
          <article className="nh-step"><span className="nh-step-number">03</span><div className="nh-step-icon"><HeartHandshake/></div><h3>Ne unim și transformăm intențiile în fapte</h3><p>Oamenii se conectează, colaborează și fac binele să se întâmple.</p></article>
        </div>
      </section>

      <div className="nh-discovery-wrap" id="descopera">
        <PublicDiscovery onJoin={primaryAction}/>
      </div>

      <section className="nh-initiatives" id="initiative">
        <div className="nh-section-heading">
          <span className="nh-kicker">Implicare cu sens</span>
          <h2>Fiecare comunitate are puterea să schimbe ceva</h2>
          <p>De la educație și hrană până la sănătate și sprijin pentru locuire, inițiativele locale cresc atunci când oamenii se implică.</p>
        </div>
        <div className="nh-cause-grid">
          <article className="nh-cause-card"><img className="nh-cause-image" src="https://images.unsplash.com/photo-1758685733907-42e9651721f5?auto=format&fit=crop&w=900&q=80" alt="Un adult îl ajută pe un elev să învețe" loading="lazy" decoding="async"/><div className="nh-cause-content"><span><BookOpen/></span><h3>Educație</h3><p>Sprijin pentru copii, tineri și învățare pe tot parcursul vieții.</p></div></article>
          <article className="nh-cause-card"><img className="nh-cause-image" src="https://images.unsplash.com/photo-1593113616828-6f22bca04804?auto=format&fit=crop&w=900&q=80" alt="Voluntari pregătesc pachete cu alimente" loading="lazy" decoding="async"/><div className="nh-cause-content"><span><Utensils/></span><h3>Hrană și nevoi de bază</h3><p>Ajutor concret pentru cei care trec prin perioade dificile.</p></div></article>
          <article className="nh-cause-card"><img className="nh-cause-image" src="https://images.unsplash.com/photo-1760992003987-efc5259bcfbf?auto=format&fit=crop&w=900&q=80" alt="Voluntari oferă sprijin într-o comunitate" loading="lazy" decoding="async"/><div className="nh-cause-content"><span><HeartPulse/></span><h3>Sănătate și grijă</h3><p>Însoțire, sprijin și atenție pentru persoanele vulnerabile.</p></div></article>
          <article className="nh-cause-card"><img className="nh-cause-image" src="https://images.unsplash.com/photo-1758599668186-c47df67d025d?auto=format&fit=crop&w=900&q=80" alt="Voluntari lucrează împreună pentru un spațiu comunitar mai curat" loading="lazy" decoding="async"/><div className="nh-cause-content"><span><Home/></span><h3>Locuire și incluziune</h3><p>O comunitate în care fiecare om merită respect și șansa de a aparține.</p></div></article>
        </div>
      </section>

      <section className="nh-impact" id="impact">
        <div><span className="nh-kicker">Împreună putem mai mult</span><h2>Impactul începe cu un gest.</h2><p>O oră oferită, un drum făcut, o conversație sau o mână întinsă pot schimba ziua cuiva. Alătură-te comunității și contribuie în felul tău.</p></div>
        <button className="nh-join nh-join-large" onClick={primaryAction}>{isAuthenticated ? 'Revino în cont' : 'Fă parte din schimbare'} <ArrowRight size={18}/></button>
      </section>
    </div>

    <footer className="nh-footer" id="contact">
      <div><a className="nh-brand" href="#acasa"><span className="nh-brand-mark"><HeartHandshake size={22}/></span><span>COM-<strong>Unity</strong></span></a><p>O comunitate construită pe solidaritate, colaborare și încredere.</p></div>
      <div className="nh-footer-links"><a href="/confidentialitate.html">Confidențialitate</a><a href="/termeni.html">Termeni și condiții</a><a href="/cookies.html">Cookie-uri</a><a href="mailto:contact@com-unity.ro">Contact</a></div>
      <small>© 2026 COM-Unity. Împreună putem mai mult.</small>
    </footer>
  </div>;
}

export default PublicLanding;
