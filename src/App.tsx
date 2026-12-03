import { useEffect, useState, type FormEvent } from 'react';
import Dashboard from './Dashboard';
import PublicLanding from './PublicLanding';
import { Globe2, X, LoaderCircle } from 'lucide-react';

type User = {
  id: string;
  email: string;
  displayName: string;
  role: string;
};

type AuthMode = 'login' | 'register' | 'forgot';
type InterfaceTheme = 'ocean' | 'emerald' | 'violet' | 'rose' | 'amber' | 'light';
const interfaceThemes: InterfaceTheme[] = ['ocean', 'emerald', 'violet', 'rose', 'amber', 'light'];

function App() {
  const [authMode, setAuthMode] = useState<AuthMode | null>(null);
  const [theme, setTheme] = useState<InterfaceTheme>(() => {
    const saved = localStorage.getItem('com-unity-theme');
    return interfaceThemes.includes(saved as InterfaceTheme) ? saved as InterfaceTheme : 'ocean';
  });

  useEffect(() => { localStorage.setItem('com-unity-theme', theme); }, [theme]);
  const [user, setUser] = useState<User | null>(null);
  const [showPublicHome, setShowPublicHome] = useState(false);
  const [loading, setLoading] = useState(false);
  const [, setCheckingSession] = useState(true);
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');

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

  function openAuth(mode: AuthMode) {
    setError('');
    setNotice('');
    setAuthMode(mode);
  }

  async function handleAuthSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    setLoading(true); setError(''); setNotice('');
    const email = String(form.get('email') || '').trim();
    const password = String(form.get('password') || '');
    const isRegister = authMode === 'register';
    const isForgot = authMode === 'forgot';
    const endpoint = isRegister ? '/api/auth/register' : isForgot ? '/api/auth/forgot-password' : '/api/auth/login';
    const payload = isRegister ? { displayName: String(form.get('displayName') || '').trim(), email, password, website: String(form.get('website') || ''), ageConfirmed: form.get('ageConfirmed') === 'on', termsAccepted: form.get('termsAccepted') === 'on', privacyAcknowledged: form.get('privacyAcknowledged') === 'on' } : isForgot ? { email } : { email, password };
    try {
      const response = await fetch(endpoint, { method: 'POST', credentials: 'same-origin', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        if (data.code === 'EMAIL_NOT_VERIFIED') throw new Error('Adresa de email nu a fost confirmată. Deschide linkul primit prin email înainte de autentificare.');
        throw new Error(data.error || 'Solicitarea nu a putut fi procesată.');
      }
      if (isRegister) { setAuthMode(null); setNotice('Contul a fost creat. Verifică inboxul și confirmă adresa de email folosind linkul trimis de COM-Unity.'); }
      else if (isForgot) { setAuthMode('login'); setNotice('Dacă există un cont verificat cu această adresă, vei primi un email cu instrucțiunile de resetare.'); }
      else { setUser(data.user as User); setAuthMode(null); setNotice('Autentificare reușită. Bine ai revenit!'); }
    } catch (err) { setError(err instanceof Error ? err.message : 'A apărut o eroare. Încearcă din nou.'); }
    finally { setLoading(false); }
  }
  async function handleLogout() {
    setLoading(true);
    try {
      await fetch('/api/auth/logout', {
        method: 'POST',
        credentials: 'same-origin'
      });
      setUser(null);
      setNotice('Ai ieșit din cont.');
    } catch {
      setError('Nu am putut încheia sesiunea. Încearcă din nou.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="app-shell" data-theme={theme}>
      {(notice || error) && !user && (
        <div className={`global-message ${error ? 'message-error' : 'message-success'}`} role="status">
          <span>{error || notice}</span>
          <button aria-label="Închide mesajul" onClick={() => { setError(''); setNotice(''); }}><X size={17} /></button>
        </div>
      )}

      {user && !showPublicHome ? (
        <Dashboard user={user} onLogout={handleLogout} loading={loading} theme={theme} onThemeChange={setTheme} onGoHome={() => setShowPublicHome(true)} onProfileUpdated={displayName => setUser(current => current ? { ...current, displayName } : current)} />
      ) : (
        <PublicLanding
          onLogin={() => openAuth('login')}
          onRegister={() => openAuth('register')}
          isAuthenticated={Boolean(user)}
          theme={theme}
          onThemeChange={setTheme}
          onDashboard={() => setShowPublicHome(false)}
        />
      )}

      {authMode && (
        <div className="modal-backdrop" onMouseDown={event => {
          if (event.target === event.currentTarget && !loading) setAuthMode(null);
        }}>
          <section className="auth-modal" role="dialog" aria-modal="true" aria-labelledby="auth-title">
            <button className="modal-close" aria-label="Închide" onClick={() => setAuthMode(null)} disabled={loading}>
              <X />
            </button>
            <div className="auth-mark"><Globe2 size={25} /></div>
            <span className="eyebrow">COM-Unity • Comunitate</span>
            <h2 id="auth-title">{authMode === 'register' ? 'Creează un cont' : authMode === 'forgot' ? 'Recuperare parolă' : 'Bine ai revenit'}</h2>
            <p className="auth-subtitle">
              {authMode === 'register'
                ? 'Alătură-te oamenilor care fac bine împreună.'
                : authMode === 'forgot' ? 'Introdu adresa de email asociată contului.' : 'Autentifică-te pentru a continua.'}
            </p>

            <form onSubmit={handleAuthSubmit}>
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
                  <input name="password" type="password" minLength={authMode === 'register' ? 12 : 1} maxLength={128} autoComplete={authMode === 'register' ? 'new-password' : 'current-password'} placeholder={authMode === 'register' ? 'Minimum 12 caractere' : 'Parola ta'} required />
                </label>
              )}
              {authMode === 'register' && (
                <fieldset className="registration-consents">
                  <legend>Confirmări obligatorii</legend>
                  <label className="consent-option">
                    <input type="checkbox" name="ageConfirmed" required />
                    <span>Confirm că am împlinit 18 ani.</span>
                  </label>
                  <label className="consent-option">
                    <input type="checkbox" name="termsAccepted" required />
                    <span>Am citit și accept <a href="/termeni.html" target="_blank" rel="noreferrer">Termenii și condițiile</a>.</span>
                  </label>
                  <label className="consent-option">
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
              {error && <p className="form-error" role="alert">{error}</p>}
              <button className="button button-primary auth-submit" type="submit" disabled={loading}>
                {loading ? <><LoaderCircle className="spin" size={18} /> Se procesează...</> : authMode === 'register' ? 'Creează contul' : authMode === 'forgot' ? 'Trimite instrucțiunile' : 'Autentificare'}
              </button>
            </form>

            <p className="auth-switch">
              {authMode === 'login' ? 'Ai uitat parola?' : authMode === 'forgot' ? 'Îți amintești parola?' : 'Ai deja un cont?'}
              {' '}
              <button onClick={() => { setError(''); setNotice(''); setAuthMode(authMode === 'login' ? 'forgot' : 'login'); }}>
                {authMode === 'login' ? 'Recuperează parola' : authMode === 'forgot' ? 'Revino la autentificare' : 'Autentifică-te'}
              </button>
            </p>
            <p className="auth-legal">Prin continuare, folosești COM-Unity în mod responsabil și respecți comunitatea.</p>
          </section>
        </div>
      )}
    </main>
  );
}

export default App;
