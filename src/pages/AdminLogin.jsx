import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useLang } from '../i18n/index.jsx';
import { useAuth } from '../lib/auth.jsx';
import { isDemoMode } from '../lib/supabase.js';
import { Alert, Field, PageHead } from '../components/UI.jsx';

// Login only. There is intentionally NO admin sign-up page; admins are added by SQL (see README).
export default function AdminLogin() {
  const { t } = useLang();
  const { signIn, signOut, isAdmin, user, loading } = useAuth();
  const nav = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');

  useEffect(() => { if (!loading && user && isAdmin) nav('/admin'); }, [loading, user, isAdmin, nav]);

  async function onSubmit(e) {
    e.preventDefault();
    setBusy(true); setErr('');
    const { error } = await signIn(email.trim().toLowerCase(), password);
    if (error) { setBusy(false); return setErr(t('error_generic')); }
    setBusy(false); // the effect above redirects once is_admin() resolves
  }

  return (
    <>
      <PageHead title={t('admin_login_title')} sub={t('admin_login_sub')} />
      <div className="section"><div className="narrow grid">
        {isDemoMode && <Alert kind="warn">{t('demo_banner')}</Alert>}
        <form className="card form" onSubmit={onSubmit}>
          <Field label={t('email')}><input type="email" required autoComplete="username" value={email} onChange={(e) => setEmail(e.target.value)} /></Field>
          <Field label={t('password')}><input type="password" required autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} /></Field>
          {err && <Alert kind="error">{err}</Alert>}
          {user && !loading && !isAdmin && (
            <Alert kind="error">{t('admin_denied')} <button type="button" className="btn btn-ghost btn-sm" onClick={signOut}>{t('nav_logout')}</button></Alert>
          )}
          <button className="btn btn-navy" disabled={busy || isDemoMode}>{busy ? t('loading') : t('nav_login')}</button>
        </form>
      </div></div>
    </>
  );
}
