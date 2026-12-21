import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useLang } from '../i18n/index.jsx';
import { submitBloodRequest } from '../lib/api.js';
import { BLOOD_GROUPS, clean, normalizeBdPhone, throttle, todayISO } from '../lib/validation.js';
import { Alert, Check, DemoNote, Disclaimer, Field, Honeypot, PageHead, errText } from '../components/UI.jsx';

const init = { name: '', phone: '', blood_group: '', upazila: '', hospital: '', required_date: '', units: 1, details: '', consent: false, hp: '' };

export default function BloodRequest() {
  const { t } = useLang();
  const [f, setF] = useState(init);
  const [errs, setErrs] = useState({});
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState(null);
  const [code, setCode] = useState('');
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });

  async function onSubmit(ev) {
    ev.preventDefault();
    setMsg(null);
    if (f.hp) return setMsg({ kind: 'error', text: t('error_generic') });
    const e = {};
    if (clean(f.name, 100).length < 3) e.name = t('err_name');
    if (!normalizeBdPhone(f.phone)) e.phone = t('err_phone');
    if (!BLOOD_GROUPS.includes(f.blood_group)) e.blood_group = t('err_bg');
    if (!['Dohar', 'Nawabganj'].includes(f.upazila)) e.upazila = t('err_upazila');
    if (clean(f.hospital, 150).length < 3) e.hospital = t('err_hospital');
    if (!f.required_date || f.required_date < todayISO()) e.required_date = t('err_date');
    const u = Number(f.units);
    if (!Number.isInteger(u) || u < 1 || u > 20) e.units = t('err_units');
    if (!f.consent) e.consent = t('err_consent');
    setErrs(e);
    if (Object.keys(e).length) return;
    if (!throttle('bloodreq', 20000)) return setMsg({ kind: 'error', text: t('error_generic') });
    setBusy(true);
    const { data, error } = await submitBloodRequest({
      name: clean(f.name, 100), phone: normalizeBdPhone(f.phone), blood_group: f.blood_group, upazila: f.upazila,
      hospital: clean(f.hospital, 150), required_date: f.required_date, units: u, details: clean(f.details, 600),
    });
    setBusy(false);
    if (error || !data) return setMsg({ kind: 'error', text: errText(error || {}, t) });
    setCode(data); // request code returned by the database = confirmed saved
  }

  if (code) {
    return (
      <>
        <PageHead title={t('req_success_title')} />
        <div className="section"><div className="narrow card grid">
          <Alert kind="ok">{t('req_keep')}</Alert>
          <div><div className="muted">{t('req_id')}</div><div className="req-id">{code}</div></div>
          <Alert kind="info">{t('req_pending_note')}</Alert>
          <Link className="btn btn-primary" to="/find">{t('btn_find')}</Link>
          <Disclaimer />
        </div></div>
      </>
    );
  }

  return (
    <>
      <PageHead title={t('req_title')} sub={t('req_sub')} />
      <div className="section"><div className="narrow grid">
        <Disclaimer />
        <form className="card form" onSubmit={onSubmit} noValidate>
          <DemoNote />
          <Honeypot value={f.hp} onChange={(v) => setF({ ...f, hp: v })} />
          <div className="two">
            <Field label={t('requester_name') + ' *'} error={errs.name}><input value={f.name} onChange={set('name')} maxLength={100} /></Field>
            <Field label={t('mobile') + ' *'} error={errs.phone}><input inputMode="tel" placeholder={t('mobile_hint')} value={f.phone} onChange={set('phone')} /></Field>
          </div>
          <div className="two">
            <Field label={t('patient_bg') + ' *'} error={errs.blood_group}>
              <select value={f.blood_group} onChange={set('blood_group')}><option value="">{t('select')}</option>{BLOOD_GROUPS.map((g) => <option key={g}>{g}</option>)}</select>
            </Field>
            <Field label={t('upazila') + ' *'} error={errs.upazila}>
              <select value={f.upazila} onChange={set('upazila')}><option value="">{t('select')}</option><option value="Dohar">{t('dohar')}</option><option value="Nawabganj">{t('nawabganj')}</option></select>
            </Field>
          </div>
          <Field label={t('hospital_name') + ' *'} error={errs.hospital}><input value={f.hospital} onChange={set('hospital')} maxLength={150} /></Field>
          <div className="two">
            <Field label={t('required_date') + ' *'} error={errs.required_date}><input type="date" min={todayISO()} value={f.required_date} onChange={set('required_date')} /></Field>
            <Field label={t('blood_units') + ' *'} error={errs.units}><input type="number" min="1" max="20" value={f.units} onChange={set('units')} /></Field>
          </div>
          <Field label={t('details')}><textarea rows={4} maxLength={600} value={f.details} onChange={set('details')} /></Field>
          <Check checked={f.consent} onChange={(v) => setF({ ...f, consent: v })} error={errs.consent}>{t('req_consent')}</Check>
          {msg && <Alert kind={msg.kind}>{msg.text}</Alert>}
          <button className="btn btn-primary" disabled={busy}>{busy ? t('loading') : '🚨 ' + t('submit')}</button>
        </form>
      </div></div>
    </>
  );
}
