import { useState } from 'react';
import { useLang } from '../i18n/index.jsx';
import { submitReport } from '../lib/api.js';
import { clean, normalizeBdPhone, throttle } from '../lib/validation.js';
import { contact } from '../lib/supabase.js';
import { Alert, DemoNote, Field, Honeypot, PageHead, errText } from '../components/UI.jsx';

export default function Contact() {
  const { t } = useLang();
  const [f, setF] = useState({ type: 'question', name: '', phone: '', message: '', hp: '' });
  const [errs, setErrs] = useState({});
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState(null);
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });

  async function onSubmit(e) {
    e.preventDefault();
    setMsg(null);
    if (f.hp) return setMsg({ kind: 'ok', text: t('contact_sent') }); // silently drop bots
    const er = {};
    if (clean(f.message, 2000).length < 10) er.message = t('err_message');
    if (f.phone && !normalizeBdPhone(f.phone)) er.phone = t('err_phone');
    setErrs(er);
    if (Object.keys(er).length) return;
    if (!throttle('report', 20000)) return setMsg({ kind: 'error', text: t('error_generic') });
    setBusy(true);
    const { error } = await submitReport({ type: f.type, name: clean(f.name, 100), phone: normalizeBdPhone(f.phone) || '', message: clean(f.message, 2000) });
    setBusy(false);
    if (error) return setMsg({ kind: 'error', text: errText(error, t) });
    setMsg({ kind: 'ok', text: t('contact_sent') });
    setF({ type: 'question', name: '', phone: '', message: '', hp: '' });
  }

  return (
    <>
      <PageHead title={t('nav_contact')} sub={t('contact_page_sub')} />
      <div className="section"><div className="narrow grid">
        {(contact.phone || contact.email) && (
          <div className="card">
            {contact.phone && <div>📞 <a href={`tel:${contact.phone}`}>{contact.phone}</a></div>}
            {contact.email && <div>✉ <a href={`mailto:${contact.email}`}>{contact.email}</a></div>}
          </div>
        )}
        <form className="card form" onSubmit={onSubmit} noValidate>
          <h3>{t('contact_form')}</h3>
          <DemoNote />
          <Honeypot value={f.hp} onChange={(v) => setF({ ...f, hp: v })} />
          <Field label={t('report_type')}>
            <select value={f.type} onChange={set('type')}>
              <option value="question">{t('type_question')}</option>
              <option value="abuse">{t('type_report')}</option>
              <option value="deletion">{t('type_deletion')}</option>
              <option value="other">{t('type_other')}</option>
            </select>
          </Field>
          <div className="two">
            <Field label={t('full_name')}><input value={f.name} onChange={set('name')} maxLength={100} /></Field>
            <Field label={t('mobile')} error={errs.phone}><input inputMode="tel" value={f.phone} onChange={set('phone')} placeholder={t('mobile_hint')} /></Field>
          </div>
          <Field label={t('report_message')} error={errs.message}><textarea rows={5} value={f.message} onChange={set('message')} maxLength={2000} /></Field>
          {msg && <Alert kind={msg.kind}>{msg.text}</Alert>}
          <button className="btn btn-primary" disabled={busy}>{busy ? t('loading') : t('submit')}</button>
        </form>
      </div></div>
    </>
  );
}
