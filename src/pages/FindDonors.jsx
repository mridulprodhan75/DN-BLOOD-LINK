import { useEffect, useState } from 'react';
import { useLang } from '../i18n/index.jsx';
import { searchDonors, sendContactRequest, getAreas } from '../lib/api.js';
import { BLOOD_GROUPS, clean, normalizeBdPhone, throttle } from '../lib/validation.js';
import { Alert, Check, DemoNote, Disclaimer, Field, Honeypot, Loading, Modal, PageHead, errText } from '../components/UI.jsx';

export default function FindDonors() {
  const { t } = useLang();
  const [f, setF] = useState({ blood_group: '', upazila: '', union: '', village: '', availableOnly: false });
  const [res, setRes] = useState(null);
  const [err, setErr] = useState('');
  const [demo, setDemo] = useState(false);
  const [unions, setUnions] = useState([]);
  const [target, setTarget] = useState(null);

  async function run(filters = f) {
    setRes(null); setErr('');
    const { data, error, demo } = await searchDonors(filters);
    if (error) { setErr(t('error_generic')); setRes([]); return; }
    setDemo(!!demo); setRes(data || []);
  }
  useEffect(() => { run(); /* initial */ }, []); // eslint-disable-line
  useEffect(() => { getAreas(f.upazila).then(({ data }) => setUnions(data || [])); }, [f.upazila]);

  const upz = (u) => (u === 'Dohar' ? t('dohar') : t('nawabganj'));
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  const reset = () => { const z = { blood_group: '', upazila: '', union: '', village: '', availableOnly: false }; setF(z); run(z); };

  return (
    <>
      <PageHead title={t('find_title')} sub={t('find_sub')} />
      <div className="section"><div className="container grid">
        {demo && <Alert kind="warn"><b>{t('demo_label')}:</b> {t('demo_banner')}</Alert>}
        <form className="card form" onSubmit={(e) => { e.preventDefault(); run(); }}>
          <div className="two">
            <Field label={t('blood_group')}>
              <select value={f.blood_group} onChange={set('blood_group')}>
                <option value="">{t('all')}</option>{BLOOD_GROUPS.map((g) => <option key={g}>{g}</option>)}
              </select>
            </Field>
            <Field label={t('upazila')}>
              <select value={f.upazila} onChange={(e) => setF({ ...f, upazila: e.target.value, union: '' })}>
                <option value="">{t('all')}</option><option value="Dohar">{t('dohar')}</option><option value="Nawabganj">{t('nawabganj')}</option>
              </select>
            </Field>
            <Field label={t('union')}>
              <input list="unions" value={f.union} onChange={set('union')} maxLength={80} />
              <datalist id="unions">{unions.map((u) => <option key={u.id} value={u.name} />)}</datalist>
            </Field>
            <Field label={t('village')}><input value={f.village} onChange={set('village')} maxLength={80} /></Field>
          </div>
          <Check checked={f.availableOnly} onChange={(v) => setF({ ...f, availableOnly: v })}>{t('available_only')}</Check>
          <div className="row">
            <button className="btn btn-primary">🔍 {t('search')}</button>
            <button type="button" className="btn btn-ghost" onClick={reset}>{t('reset')}</button>
          </div>
        </form>

        {err && <Alert kind="error">{err}</Alert>}
        {!res && <Loading />}
        {res && <p className="muted">{res.length} {t('results')}</p>}
        {res && res.length === 0 && !err && <div className="card center muted">{t('no_results')}</div>}
        <div className="grid g3">
          {(res || []).map((d) => (
            <div className="card donor" key={d.id}>
              <div className="top">
                <span className="bg-chip">{d.blood_group}</span>
                <div><h3>{d.full_name}</h3><div className="meta">{upz(d.upazila)} · {d.union_name}</div></div>
              </div>
              <div className="row">
                <span className={`badge ${d.availability === 'available' ? 'ok' : 'warn'}`}>{d.availability === 'available' ? t('available') : t('unavailable')}</span>
                <span className={`badge ${d.is_verified ? 'ok' : ''}`}>{d.is_verified ? '✔ ' + t('verified') : t('not_verified')}</span>
              </div>
              <button className="btn btn-outline btn-sm" onClick={() => setTarget(d)}>✉ {t('contact_request')}</button>
            </div>
          ))}
        </div>
        <Disclaimer />
      </div></div>
      {target && <ContactModal donor={target} onClose={() => setTarget(null)} />}
    </>
  );
}

function ContactModal({ donor, onClose }) {
  const { t } = useLang();
  const [f, setF] = useState({ name: '', phone: '', message: '', consent: false, hp: '' });
  const [errs, setErrs] = useState({});
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState(null);

  async function submit(e) {
    e.preventDefault();
    if (f.hp) return setMsg({ kind: 'ok', text: t('cr_sent') });
    const er = {};
    if (clean(f.name, 100).length < 3) er.name = t('err_name');
    if (!normalizeBdPhone(f.phone)) er.phone = t('err_phone');
    if (!f.consent) er.consent = t('err_consent');
    setErrs(er);
    if (Object.keys(er).length) return;
    if (!throttle('cr', 15000)) return setMsg({ kind: 'error', text: t('error_generic') });
    setBusy(true);
    const { error } = await sendContactRequest({ donor_id: donor.id, name: clean(f.name, 100), phone: normalizeBdPhone(f.phone), message: clean(f.message, 300) });
    setBusy(false);
    if (error) return setMsg({ kind: 'error', text: errText(error, t) });
    setMsg({ kind: 'ok', text: t('cr_sent') });
  }

  return (
    <Modal onClose={onClose}>
      <h3>{t('cr_title')}: {donor.full_name} ({donor.blood_group})</h3>
      <p className="muted small">{t('cr_intro')}</p>
      {msg?.kind === 'ok' ? (
        <><Alert kind="ok">{msg.text}</Alert><button className="btn btn-navy" style={{ marginTop: 12 }} onClick={onClose}>{t('close')}</button></>
      ) : (
        <form className="form" onSubmit={submit} noValidate>
          <DemoNote />
          <Honeypot value={f.hp} onChange={(v) => setF({ ...f, hp: v })} />
          <Field label={t('cr_name')} error={errs.name}><input value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} maxLength={100} /></Field>
          <Field label={t('cr_phone')} error={errs.phone}><input inputMode="tel" value={f.phone} onChange={(e) => setF({ ...f, phone: e.target.value })} placeholder={t('mobile_hint')} /></Field>
          <Field label={t('cr_message')}><textarea rows={3} maxLength={300} value={f.message} onChange={(e) => setF({ ...f, message: e.target.value })} /></Field>
          <Check checked={f.consent} onChange={(v) => setF({ ...f, consent: v })} error={errs.consent}>{t('cr_consent')}</Check>
          {msg && <Alert kind={msg.kind}>{msg.text}</Alert>}
          <div className="row">
            <button className="btn btn-primary" disabled={busy}>{busy ? t('loading') : t('submit')}</button>
            <button type="button" className="btn btn-ghost" onClick={onClose}>{t('cancel')}</button>
          </div>
        </form>
      )}
    </Modal>
  );
}
