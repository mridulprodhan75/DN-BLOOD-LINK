import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useLang } from '../i18n/index.jsx';
import { getAreas, registerDonor } from '../lib/api.js';
import { BLOOD_GROUPS, ageFromDob, clean, normalizeBdPhone, throttle, todayISO } from '../lib/validation.js';
import { Alert, Check, DemoNote, Field, Honeypot, PageHead, errText } from '../components/UI.jsx';

const init = {
  full_name: '', phone: '', blood_group: '', upazila: '', union_name: '', village_area: '', dob: '', age_ok: false,
  last_donation_date: '', availability: 'available', email: '', password: '', consent_requests: false, consent_privacy: false, hp: '',
};

export default function Register() {
  const { t } = useLang();
  const [f, setF] = useState(init);
  const [errs, setErrs] = useState({});
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState(null);
  const [done, setDone] = useState(false);
  const [unions, setUnions] = useState([]);
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });

  useEffect(() => { if (f.upazila) getAreas(f.upazila).then(({ data }) => setUnions(data || [])); else setUnions([]); }, [f.upazila]);

  function validate() {
    const e = {};
    if (clean(f.full_name, 100).length < 3) e.full_name = t('err_name');
    if (!normalizeBdPhone(f.phone)) e.phone = t('err_phone');
    if (!BLOOD_GROUPS.includes(f.blood_group)) e.blood_group = t('err_bg');
    if (!['Dohar', 'Nawabganj'].includes(f.upazila)) e.upazila = t('err_upazila');
    if (!clean(f.union_name, 80)) e.union_name = t('err_union');
    if (!clean(f.village_area, 100)) e.village_area = t('err_village');
    const age = ageFromDob(f.dob);
    if (age === null || age < 18 || age > 65 || !f.age_ok) e.dob = t('err_dob');
    if (f.last_donation_date && f.last_donation_date > todayISO()) e.last_donation_date = t('err_last_donation');
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(f.email)) e.email = t('err_email');
    if (f.password.length < 8) e.password = t('err_password');
    if (!f.consent_requests) e.consent_requests = t('err_consent');
    if (!f.consent_privacy) e.consent_privacy = t('err_consent');
    return e;
  }

  async function onSubmit(ev) {
    ev.preventDefault();
    setMsg(null);
    if (f.hp) return setDone(true); // bot: pretend success, store nothing
    const e = validate();
    setErrs(e);
    if (Object.keys(e).length) return window.scrollTo({ top: 0, behavior: 'smooth' });
    if (!throttle('register', 20000)) return setMsg({ kind: 'error', text: t('error_generic') });
    setBusy(true);
    const { error } = await registerDonor({
      email: f.email.trim().toLowerCase(), password: f.password,
      full_name: clean(f.full_name, 100), phone: normalizeBdPhone(f.phone), blood_group: f.blood_group,
      upazila: f.upazila, union_name: clean(f.union_name, 80), village_area: clean(f.village_area, 100),
      dob: f.dob, last_donation_date: f.last_donation_date, availability: f.availability,
      consent_requests: f.consent_requests, consent_privacy: f.consent_privacy,
    });
    setBusy(false);
    if (error) return setMsg({ kind: 'error', text: errText(error, t) });
    setDone(true); // only reached when Supabase confirmed sign-up succeeded
  }

  if (done) {
    return (
      <>
        <PageHead title={t('reg_success_title')} />
        <div className="section"><div className="narrow card grid">
          <Alert kind="ok">{t('reg_success_body')}</Alert>
          <Link className="btn btn-navy" to="/dashboard">{t('nav_login')}</Link>
        </div></div>
      </>
    );
  }

  return (
    <>
      <PageHead title={t('reg_title')} sub={t('reg_sub')} />
      <div className="section"><div className="narrow">
        <form className="card form" onSubmit={onSubmit} noValidate>
          <DemoNote />
          <Honeypot value={f.hp} onChange={(v) => setF({ ...f, hp: v })} />
          <Field label={t('full_name') + ' *'} error={errs.full_name}><input autoComplete="name" value={f.full_name} onChange={set('full_name')} maxLength={100} /></Field>
          <div className="two">
            <Field label={t('mobile') + ' *'} error={errs.phone}><input inputMode="tel" autoComplete="tel" placeholder={t('mobile_hint')} value={f.phone} onChange={set('phone')} /></Field>
            <Field label={t('blood_group') + ' *'} error={errs.blood_group}>
              <select value={f.blood_group} onChange={set('blood_group')}><option value="">{t('select')}</option>{BLOOD_GROUPS.map((g) => <option key={g}>{g}</option>)}</select>
            </Field>
          </div>
          <div className="two">
            <Field label={t('upazila') + ' *'} error={errs.upazila}>
              <select value={f.upazila} onChange={(e) => setF({ ...f, upazila: e.target.value, union_name: '' })}>
                <option value="">{t('select')}</option><option value="Dohar">{t('dohar')}</option><option value="Nawabganj">{t('nawabganj')}</option>
              </select>
            </Field>
            <Field label={t('union') + ' *'} error={errs.union_name}>
              {unions.length ? (
                <select value={f.union_name} onChange={set('union_name')}><option value="">{t('select')}</option>{unions.map((u) => <option key={u.id}>{u.name}</option>)}</select>
              ) : <input value={f.union_name} onChange={set('union_name')} maxLength={80} />}
            </Field>
          </div>
          <Field label={t('village') + ' *'} error={errs.village_area}><input value={f.village_area} onChange={set('village_area')} maxLength={100} /></Field>
          <div className="two">
            <Field label={t('dob') + ' *'} error={errs.dob}><input type="date" max={todayISO()} value={f.dob} onChange={set('dob')} /></Field>
            <Field label={t('last_donation')} error={errs.last_donation_date}><input type="date" max={todayISO()} value={f.last_donation_date} onChange={set('last_donation_date')} /></Field>
          </div>
          <Check checked={f.age_ok} onChange={(v) => setF({ ...f, age_ok: v })}>{t('age_confirm')}</Check>
          <Field label={t('availability')}>
            <select value={f.availability} onChange={set('availability')}>
              <option value="available">{t('available')}</option><option value="unavailable">{t('unavailable')}</option>
            </select>
          </Field>
          <div className="two">
            <Field label={t('email') + ' *'} error={errs.email}><input type="email" autoComplete="email" value={f.email} onChange={set('email')} /></Field>
            <Field label={t('password') + ' *'} error={errs.password}><input type="password" autoComplete="new-password" value={f.password} onChange={set('password')} /></Field>
          </div>
          <div className="small muted" style={{ marginTop: -8 }}>{t('password_hint')}</div>
          <Check checked={f.consent_requests} onChange={(v) => setF({ ...f, consent_requests: v })} error={errs.consent_requests}>{t('consent_requests')}</Check>
          <Check checked={f.consent_privacy} onChange={(v) => setF({ ...f, consent_privacy: v })} error={errs.consent_privacy}>
            {t('consent_privacy')} (<Link to="/privacy" target="_blank">{t('privacy_title')}</Link>, <Link to="/terms" target="_blank">{t('terms_title')}</Link>)
          </Check>
          {msg && <Alert kind={msg.kind}>{msg.text}</Alert>}
          <button className="btn btn-primary" disabled={busy}>{busy ? t('loading') : t('submit')}</button>
        </form>
      </div></div>
    </>
  );
}
