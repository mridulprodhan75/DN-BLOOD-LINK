import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useLang } from '../i18n/index.jsx';
import { useAuth } from '../lib/auth.jsx';
import { isDemoMode } from '../lib/supabase.js';
import { getMyDonor, updateMyDonor, myContactRequests, respondContactRequest, requestMyDeletion } from '../lib/api.js';
import { clean, todayISO } from '../lib/validation.js';
import { Alert, DemoNote, Field, Loading, PageHead, StatusBadge, errText } from '../components/UI.jsx';

export default function DonorDashboard() {
  const { t } = useLang();
  const { user, loading, signIn } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');

  if (isDemoMode) {
    return (<><PageHead title={t('dash_title')} /><div className="section"><div className="narrow"><DemoNote>{t('demo_banner')}</DemoNote></div></div></>);
  }
  if (loading) return <Loading />;

  if (!user) {
    return (
      <>
        <PageHead title={t('dash_login_title')} sub={t('dash_login_sub')} />
        <div className="section"><div className="narrow">
          <form className="card form" onSubmit={async (e) => {
            e.preventDefault(); setBusy(true); setErr('');
            const { error } = await signIn(email.trim().toLowerCase(), password);
            setBusy(false);
            if (error) setErr(t('error_generic'));
          }}>
            <Field label={t('email')}><input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" /></Field>
            <Field label={t('password')}><input type="password" required value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="current-password" /></Field>
            {err && <Alert kind="error">{err}</Alert>}
            <button className="btn btn-primary" disabled={busy}>{busy ? t('loading') : t('nav_login')}</button>
            <Link to="/register">{t('btn_become')}</Link>
          </form>
        </div></div>
      </>
    );
  }
  return <Dashboard user={user} />;
}

function Dashboard({ user }) {
  const { t } = useLang();
  const [donor, setDonor] = useState(undefined);
  const [reqs, setReqs] = useState([]);
  const [msg, setMsg] = useState(null);
  const [form, setForm] = useState(null);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    const { data, error } = await getMyDonor(user.id);
    if (error) { setMsg({ kind: 'error', text: t('error_generic') }); setDonor(null); return; }
    setDonor(data);
    if (data) {
      setForm({ union_name: data.union_name, village_area: data.village_area, last_donation_date: data.last_donation_date || '', availability: data.availability });
      const r = await myContactRequests();
      if (!r.error) setReqs(r.data || []);
    }
  }, [user.id]); // eslint-disable-line
  useEffect(() => { load(); }, [load]);

  async function patch(p, okText) {
    setBusy(true); setMsg(null);
    const { data, error } = await updateMyDonor(donor.id, p);
    setBusy(false);
    if (error) return setMsg({ kind: 'error', text: errText(error, t) });
    setDonor(data); setMsg({ kind: 'ok', text: okText || t('saved') });
  }

  if (donor === undefined) return <Loading />;
  if (!donor) return (<><PageHead title={t('dash_title')} /><div className="section"><div className="narrow grid"><Alert kind="info">{t('no_profile')}</Alert><Alert kind={msg?.kind}>{msg?.text}</Alert><Link to="/register" className="btn btn-primary">{t('btn_become')}</Link></div></div></>);

  const paused = donor.availability === 'unavailable';
  const inactive = !donor.is_active;

  async function respond(id, accept) {
    setBusy(true);
    const { error } = await respondContactRequest(id, accept);
    setBusy(false);
    if (error) return setMsg({ kind: 'error', text: errText(error, t) });
    const r = await myContactRequests(); setReqs(r.data || []);
  }

  async function del() {
    if (!window.confirm(t('confirm_delete'))) return;
    const { error } = await requestMyDeletion();
    if (error) return setMsg({ kind: 'error', text: errText(error, t) });
    setMsg({ kind: 'ok', text: t('deletion_sent') }); load();
  }

  return (
    <>
      <PageHead title={t('dash_title')} sub={donor.full_name} />
      <div className="section"><div className="container grid">
        {msg && <Alert kind={msg.kind}>{msg.text}</Alert>}
        {donor.status === 'pending' && <Alert kind="warn">{t('pending_review')}</Alert>}
        <div className="grid g2">
          <div className="card grid">
            <h3>{t('profile_status')}</h3>
            <div className="row"><span className="bg-chip">{donor.blood_group}</span><StatusBadge status={donor.status} />
              <span className={`badge ${donor.availability === 'available' ? 'ok' : 'warn'}`}>{paused ? t('unavailable') : t('available')}</span>
              <span className={`badge ${donor.is_verified ? 'ok' : ''}`}>{donor.is_verified ? t('verified') : t('not_verified')}</span>
              {inactive && <span className="badge red">{t('status_disabled')}</span>}</div>
            <div className="row">
              <button className="btn btn-outline btn-sm" disabled={busy || inactive} onClick={() => patch({ availability: paused ? 'available' : 'unavailable' })}>{paused ? t('resume_profile') : t('pause_profile')}</button>
              <button className="btn btn-danger btn-sm" disabled={busy} onClick={() => { if (inactive || window.confirm(t('confirm_deactivate'))) patch({ is_active: inactive }); }}>
                {inactive ? t('resume_profile') : t('deactivate')}
              </button>
            </div>
            <div className="small muted">{donor.deletion_requested_at ? t('deletion_sent') : ''}</div>
            {!donor.deletion_requested_at && <button className="btn btn-ghost btn-sm" onClick={del}>{t('request_deletion')}</button>}
          </div>

          <form className="card form" onSubmit={(e) => {
            e.preventDefault();
            if (form.last_donation_date && form.last_donation_date > todayISO()) return setMsg({ kind: 'error', text: t('err_last_donation') });
            patch({ union_name: clean(form.union_name, 80), village_area: clean(form.village_area, 100), last_donation_date: form.last_donation_date || null, availability: form.availability });
          }}>
            <h3>{t('update_profile')}</h3>
            <Field label={t('union')}><input required value={form.union_name} onChange={(e) => setForm({ ...form, union_name: e.target.value })} maxLength={80} /></Field>
            <Field label={t('village')}><input required value={form.village_area} onChange={(e) => setForm({ ...form, village_area: e.target.value })} maxLength={100} /></Field>
            <Field label={t('last_donation')}><input type="date" max={todayISO()} value={form.last_donation_date} onChange={(e) => setForm({ ...form, last_donation_date: e.target.value })} /></Field>
            <Field label={t('availability')}>
              <select value={form.availability} onChange={(e) => setForm({ ...form, availability: e.target.value })}>
                <option value="available">{t('available')}</option><option value="unavailable">{t('unavailable')}</option>
              </select>
            </Field>
            <button className="btn btn-primary" disabled={busy}>{t('save')}</button>
          </form>
        </div>

        <div className="card">
          <h3>{t('incoming_requests')}</h3>
          {reqs.length === 0 && <p className="muted">{t('no_incoming')}</p>}
          <div className="grid">
            {reqs.map((r) => (
              <div key={r.id} className="card" style={{ boxShadow: 'none' }}>
                <div className="row between"><b>{r.requester_name}</b><span className="small muted">{new Date(r.created_at).toLocaleString()}</span></div>
                {r.message && <p>{r.message}</p>}
                {r.status === 'pending' && (
                  <div className="row">
                    <button className="btn btn-primary btn-sm" disabled={busy} onClick={() => respond(r.id, true)}>{t('accept')}</button>
                    <button className="btn btn-ghost btn-sm" disabled={busy} onClick={() => respond(r.id, false)}>{t('decline')}</button>
                  </div>
                )}
                {r.status === 'accepted' && r.requester_phone && <p>📞 <a href={`tel:${r.requester_phone}`}>{r.requester_phone}</a></p>}
                {r.status === 'declined' && <span className="badge">{t('decline')}</span>}
              </div>
            ))}
          </div>
        </div>
      </div></div>
    </>
  );
}
