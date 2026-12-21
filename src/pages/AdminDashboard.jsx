import { useCallback, useEffect, useState } from 'react';
import { Link, Navigate } from 'react-router-dom';
import { useLang } from '../i18n/index.jsx';
import { useAuth } from '../lib/auth.jsx';
import { isDemoMode } from '../lib/supabase.js';
import * as api from '../lib/api.js';
import { clean } from '../lib/validation.js';
import { Alert, Field, Loading, Modal, PageHead, StatusBadge } from '../components/UI.jsx';

export default function AdminDashboard() {
  const { t } = useLang();
  const { user, isAdmin, loading } = useAuth();
  if (isDemoMode) return (<><PageHead title={t('admin_title')} /><div className="section"><div className="narrow"><Alert kind="warn">{t('demo_banner')}</Alert></div></div></>);
  if (loading) return <Loading />;
  if (!user) return <Navigate to="/admin/login" replace />;
  if (!isAdmin) return (<><PageHead title={t('admin_title')} /><div className="section"><div className="narrow grid"><Alert kind="error">{t('admin_denied')}</Alert><Link className="btn btn-navy" to="/admin/login">{t('admin_login_title')}</Link></div></div></>);
  return <Panel />;
}

const TABS = ['overview', 'donors', 'requests', 'reports', 'areas', 'logs'];

function Panel() {
  const { t } = useLang();
  const [tab, setTab] = useState('overview');
  const [msg, setMsg] = useState(null);
  const [tick, setTick] = useState(0);
  const refresh = () => setTick((n) => n + 1);
  const run = async (promise, ok) => {
    const { error } = await promise;
    if (error) setMsg({ kind: 'error', text: t('error_generic') + ' ' + (error.message || '') });
    else { setMsg(ok ? { kind: 'ok', text: ok } : null); refresh(); }
  };
  return (
    <>
      <PageHead title={t('admin_title')} />
      <div className="section"><div className="container">
        <div className="tabs">{TABS.map((k) => <button key={k} className={`tab ${tab === k ? 'on' : ''}`} onClick={() => { setTab(k); setMsg(null); }}>{t('tab_' + k)}</button>)}</div>
        {msg && <div style={{ marginBottom: 14 }}><Alert kind={msg.kind}>{msg.text}</Alert></div>}
        {tab === 'overview' && <Overview tick={tick} />}
        {tab === 'donors' && <Donors tick={tick} run={run} />}
        {tab === 'requests' && <Requests tick={tick} run={run} />}
        {tab === 'reports' && <Reports tick={tick} run={run} />}
        {tab === 'areas' && <Areas tick={tick} run={run} />}
        {tab === 'logs' && <Logs tick={tick} />}
      </div></div>
    </>
  );
}

// Small hook: load a list, expose loading/error state.
function useList(fn, tick) {
  const [s, setS] = useState({ data: null, error: null });
  const load = useCallback(async () => { const r = await fn(); setS({ data: r.data, error: r.error }); }, []); // eslint-disable-line
  useEffect(() => { load(); }, [load, tick]);
  return s;
}
const Wrap = ({ s, children }) => {
  const { t } = useLang();
  if (s.error) return <Alert kind="error">{t('error_generic')}</Alert>;
  if (!s.data) return <Loading />;
  if (Array.isArray(s.data) && s.data.length === 0) return <div className="card muted">{t('no_data')}</div>;
  return children;
};
const fmt = (d) => (d ? new Date(d).toLocaleString() : '');

function Overview({ tick }) {
  const { t } = useLang();
  const st = useList(api.adminStats, tick);
  const donors = useList(() => api.adminDonors(8), tick);
  const s = st.data || {};
  const cards = [['s_total', s.total_donors], ['s_approved', s.approved_donors], ['s_pending', s.pending_donors], ['s_available', s.available_donors],
    ['s_unavailable', s.unavailable_donors], ['s_requests', s.total_requests], ['s_active', s.active_requests]];
  return (
    <div className="grid">
      {st.error ? <Alert kind="error">{t('error_generic')}</Alert> : !st.data ? <Loading /> : (
        <div className="grid g4">{cards.map(([k, v]) => <div className="card stat" key={k}><div className="n">{v ?? 0}</div><div className="l">{t(k)}</div></div>)}</div>
      )}
      <h3>{t('recent_regs')}</h3>
      <Wrap s={donors}>
        <div className="tbl-wrap"><table><thead><tr><th>{t('full_name')}</th><th>{t('blood_group')}</th><th>{t('upazila')}</th><th>{t('profile_status')}</th><th>{t('created')}</th></tr></thead>
          <tbody>{(donors.data || []).map((d) => <tr key={d.id}><td>{d.full_name}</td><td>{d.blood_group}</td><td>{d.upazila}</td><td><StatusBadge status={d.status} /></td><td>{fmt(d.created_at)}</td></tr>)}</tbody></table></div>
      </Wrap>
    </div>
  );
}

function Donors({ tick, run }) {
  const { t } = useLang();
  const s = useList(() => api.adminDonors(500), tick);
  const [flt, setFlt] = useState('pending');
  const [sel, setSel] = useState(null);
  const list = (s.data || []).filter((d) => flt === 'all' || d.status === flt);
  return (
    <div className="grid">
      <div className="row">{['pending', 'approved', 'rejected', 'disabled', 'all'].map((k) => <button key={k} className={`tab ${flt === k ? 'on' : ''}`} onClick={() => setFlt(k)}>{k === 'all' ? t('all') : t('status_' + k)}</button>)}</div>
      <Wrap s={s}>
        <div className="tbl-wrap"><table>
          <thead><tr><th>{t('full_name')}</th><th>{t('blood_group')}</th><th>{t('upazila')} / {t('union')}</th><th>{t('profile_status')}</th><th></th></tr></thead>
          <tbody>{list.map((d) => (
            <tr key={d.id}>
              <td>{d.full_name}<div className="small muted">{d.is_verified ? '✔ ' + t('verified') : ''}</div></td>
              <td>{d.blood_group}</td><td>{d.upazila} / {d.union_name}</td>
              <td><StatusBadge status={d.status} /> <span className={`badge ${d.availability === 'available' ? 'ok' : 'warn'}`}>{d.availability === 'available' ? t('available') : t('unavailable')}</span></td>
              <td><div className="row">
                <button className="btn btn-ghost btn-sm" onClick={() => setSel(d)}>{t('details_btn')}</button>
                {d.status !== 'approved' && <button className="btn btn-primary btn-sm" onClick={() => run(api.adminUpdateDonor(d.id, { status: 'approved' }))}>{t('approve')}</button>}
                {d.status === 'pending' && <button className="btn btn-danger btn-sm" onClick={() => run(api.adminUpdateDonor(d.id, { status: 'rejected' }))}>{t('reject')}</button>}
                {d.status === 'approved' && <button className="btn btn-danger btn-sm" onClick={() => run(api.adminUpdateDonor(d.id, { status: 'disabled' }))}>{t('disable')}</button>}
              </div></td>
            </tr>))}</tbody></table></div>
      </Wrap>
      {sel && (
        <Modal onClose={() => setSel(null)}>
          <h3>{sel.full_name} ({sel.blood_group})</h3>
          <table><tbody>
            <tr><th>{t('phone_admin_only')}</th><td>{sel.phone}</td></tr>
            <tr><th>{t('upazila')}</th><td>{sel.upazila}</td></tr>
            <tr><th>{t('union')}</th><td>{sel.union_name}</td></tr>
            <tr><th>{t('village')}</th><td>{sel.village_area}</td></tr>
            <tr><th>{t('dob')}</th><td>{sel.dob}</td></tr>
            <tr><th>{t('last_donation')}</th><td>{sel.last_donation_date || '—'}</td></tr>
            <tr><th>{t('created')}</th><td>{fmt(sel.created_at)}</td></tr>
            <tr><th>{t('profile_status')}</th><td><StatusBadge status={sel.status} />{!sel.is_active && ' (deactivated)'}{sel.deletion_requested_at && ' (deletion requested)'}</td></tr>
          </tbody></table>
          <div className="row" style={{ marginTop: 14 }}>
            <button className="btn btn-navy btn-sm" onClick={() => { run(api.adminUpdateDonor(sel.id, { verified: !sel.is_verified })); setSel(null); }}>{sel.is_verified ? t('unmark_verified') : t('mark_verified')}</button>
            <button className="btn btn-outline btn-sm" onClick={() => { run(api.adminUpdateDonor(sel.id, { availability: sel.availability === 'available' ? 'unavailable' : 'available' })); setSel(null); }}>{sel.availability === 'available' ? t('set_unavailable') : t('set_available')}</button>
            {sel.status === 'disabled' && <button className="btn btn-primary btn-sm" onClick={() => { run(api.adminUpdateDonor(sel.id, { status: 'approved' })); setSel(null); }}>{t('enable')}</button>}
            <button className="btn btn-ghost btn-sm" onClick={() => setSel(null)}>{t('close')}</button>
          </div>
          <p className="small muted">Mark verified only after you have actually verified this donor (e.g. phone call or in-person).</p>
        </Modal>
      )}
    </div>
  );
}

function Requests({ tick, run }) {
  const { t } = useLang();
  const s = useList(api.adminRequests, tick);
  return (
    <Wrap s={s}>
      <div className="tbl-wrap"><table>
        <thead><tr><th>ID</th><th>{t('requester_name')}</th><th>{t('mobile')}</th><th>{t('blood_group')}</th><th>{t('hospital')}</th><th>{t('required_date')}</th><th>{t('profile_status')}</th><th></th></tr></thead>
        <tbody>{(s.data || []).map((r) => (
          <tr key={r.id}>
            <td>{r.request_code}</td><td>{r.requester_name}</td><td>{r.phone}</td>
            <td>{r.blood_group} ×{r.units}<div className="small muted">{r.upazila}</div></td>
            <td>{r.hospital_name}{r.details && <div className="small muted">{r.details}</div>}</td><td>{r.required_date}</td>
            <td><StatusBadge status={r.status} /></td>
            <td><div className="row">
              {r.status !== 'active' && r.status !== 'fulfilled' && <button className="btn btn-primary btn-sm" onClick={() => run(api.adminSetRequest(r.id, 'active'))}>{t('approve')}</button>}
              {r.status === 'active' && <button className="btn btn-navy btn-sm" onClick={() => run(api.adminSetRequest(r.id, 'fulfilled'))}>{t('mark_fulfilled')}</button>}
              {r.status !== 'rejected' && r.status !== 'fulfilled' && <button className="btn btn-danger btn-sm" onClick={() => run(api.adminSetRequest(r.id, 'rejected', 'suspicious'))}>{t('reject')}</button>}
            </div></td>
          </tr>))}</tbody></table></div>
    </Wrap>
  );
}

function Reports({ tick, run }) {
  const { t } = useLang();
  const s = useList(api.adminReports, tick);
  return (
    <Wrap s={s}>
      <div className="tbl-wrap"><table>
        <thead><tr><th>{t('report_type')}</th><th>{t('full_name')} / {t('mobile')}</th><th>{t('report_message')}</th><th>{t('created')}</th><th></th></tr></thead>
        <tbody>{(s.data || []).map((r) => (
          <tr key={r.id}>
            <td><span className="badge">{r.type}</span></td><td>{r.name} {r.phone}</td><td style={{ maxWidth: 360 }}>{r.message}</td><td>{fmt(r.created_at)}</td>
            <td><button className="btn btn-sm btn-ghost" onClick={() => run(api.adminResolveReport(r.id, !r.resolved))}>{r.resolved ? '↩' : '✔ ' + t('resolve')}</button></td>
          </tr>))}</tbody></table></div>
    </Wrap>
  );
}

function Areas({ tick, run }) {
  const { t } = useLang();
  const s = useList(api.adminAreas, tick);
  const [a, setA] = useState({ upazila: 'Dohar', name: '', kind: 'union' });
  return (
    <div className="grid">
      <form className="card form" onSubmit={(e) => { e.preventDefault(); const name = clean(a.name, 80); if (name) { run(api.adminAddArea({ ...a, name })); setA({ ...a, name: '' }); } }}>
        <div className="two">
          <Field label={t('upazila')}><select value={a.upazila} onChange={(e) => setA({ ...a, upazila: e.target.value })}><option value="Dohar">{t('dohar')}</option><option value="Nawabganj">{t('nawabganj')}</option></select></Field>
          <Field label={t('area_name')}><input required maxLength={80} value={a.name} onChange={(e) => setA({ ...a, name: e.target.value })} /></Field>
        </div>
        <button className="btn btn-primary">{t('add_area')}</button>
      </form>
      <Wrap s={s}>
        <div className="tbl-wrap"><table><thead><tr><th>{t('upazila')}</th><th>{t('area_name')}</th><th></th></tr></thead>
          <tbody>{(s.data || []).map((x) => <tr key={x.id}><td>{x.upazila}</td><td>{x.name}</td><td><button className="btn btn-danger btn-sm" onClick={() => window.confirm(t('delete') + '?') && run(api.adminDeleteArea(x.id))}>{t('delete')}</button></td></tr>)}</tbody></table></div>
      </Wrap>
    </div>
  );
}

function Logs({ tick }) {
  const { t } = useLang();
  const s = useList(api.adminLogs, tick);
  return (
    <Wrap s={s}>
      <div className="tbl-wrap"><table><thead><tr><th>{t('created')}</th><th>{t('action')}</th><th>Entity</th><th>Details</th></tr></thead>
        <tbody>{(s.data || []).map((l) => <tr key={l.id}><td>{fmt(l.created_at)}</td><td>{l.action}</td><td>{l.entity}</td><td className="small">{l.details ? JSON.stringify(l.details) : ''}</td></tr>)}</tbody></table></div>
    </Wrap>
  );
}
