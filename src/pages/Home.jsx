import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useLang } from '../i18n/index.jsx';
import { getPublicStats, getLatestRequests } from '../lib/api.js';
import { BLOOD_GROUPS } from '../lib/validation.js';
import { contact } from '../lib/supabase.js';
import { LogoMark } from '../components/Logo.jsx';
import { Alert, Disclaimer, Loading } from '../components/UI.jsx';

export default function Home() {
  const { t, lang } = useLang();
  const [stats, setStats] = useState(null);
  const [statsErr, setStatsErr] = useState(false);
  const [demo, setDemo] = useState(false);
  const [reqs, setReqs] = useState(null);

  useEffect(() => {
    getPublicStats().then(({ data, error, demo }) => {
      if (error) setStatsErr(true); else { setStats(data); setDemo(!!demo); }
    });
    getLatestRequests().then(({ data }) => setReqs(data || []));
  }, []);

  const num = (n) => (lang === 'bn' ? Number(n).toLocaleString('bn-BD') : Number(n).toLocaleString('en-US'));
  const upz = (u) => (u === 'Dohar' ? t('dohar') : t('nawabganj'));

  return (
    <>
      <section className="hero">
        <div className="drop"><LogoMark size={380} /></div>
        <div className="container" style={{ position: 'relative' }}>
          <h1>{t('tagline')}</h1>
          <p>{t('hero_sub')}</p>
          <div className="actions">
            <Link className="btn btn-light" to="/find">🔍 {t('btn_find')}</Link>
            <Link className="btn btn-outline" style={{ color: '#fff', borderColor: '#fff' }} to="/register">❤ {t('btn_become')}</Link>
            <Link className="btn btn-primary" style={{ background: '#e0202f' }} to="/request">🚨 {t('btn_emergency')}</Link>
          </div>
          <p className="small" style={{ marginTop: 18 }}>{t('free_notice')}</p>
        </div>
      </section>

      <section className="section">
        <div className="container">
          <h2 className="center">{t('stats_title')}</h2>
          {!stats && !statsErr && <Loading />}
          {statsErr && <Alert kind="error">{t('error_generic')}</Alert>}
          {stats && (
            <>
              <div className="grid g2" style={{ maxWidth: 560, margin: '0 auto 22px' }}>
                <div className="card stat"><div className="n">{num(stats.total)}</div><div className="l">{t('stats_total')}</div></div>
                <div className="card stat"><div className="n">{num(stats.approved)}</div><div className="l">{t('stats_approved')}</div></div>
              </div>
              <div className="grid g4" style={{ gridTemplateColumns: 'repeat(auto-fit,minmax(110px,1fr))' }}>
                {BLOOD_GROUPS.map((g) => (
                  <div className="bg-stat" key={g}><span className="t">{g}</span><b>{num(stats.by_group?.[g] || 0)}</b></div>
                ))}
              </div>
              <p className="center muted small" style={{ marginTop: 12 }}>
                {demo ? <b>{t('demo_label')}: {t('stats_demo_note')}</b> : t('stats_live_note')}
              </p>
              {!demo && stats.approved === 0 && <p className="center muted">{t('stats_none')}</p>}
            </>
          )}
        </div>
      </section>

      <section className="section alt">
        <div className="container">
          <h2 className="center">{t('how_title')}</h2>
          <div className="grid g3">
            {[1, 2, 3].map((n) => (
              <div className="card" key={n}><div className="step-n">{n}</div><h3>{t(`how_${n}_t`)}</h3><p className="muted">{t(`how_${n}_d`)}</p></div>
            ))}
          </div>
        </div>
      </section>

      <section className="section">
        <div className="container">
          <h2 className="center">{t('why_title')}</h2>
          <div className="grid g4">
            {[1, 2, 3, 4].map((n) => (
              <div className="card" key={n}><h3>{t(`why_${n}_t`)}</h3><p className="muted">{t(`why_${n}_d`)}</p></div>
            ))}
          </div>
        </div>
      </section>

      <section className="section alt">
        <div className="container">
          <div className="row between"><h2>{t('latest_title')}</h2><Link className="btn btn-outline btn-sm" to="/request">{t('btn_emergency')}</Link></div>
          {!reqs && <Loading />}
          {reqs && reqs.length === 0 && <p className="muted">{t('latest_none')}</p>}
          <div className="grid g3">
            {(reqs || []).map((r) => (
              <div className="card" key={r.request_code}>
                <div className="row"><span className="bg-chip">{r.blood_group}</span>
                  <div><b>{r.units} {t('units')}</b><div className="muted small">{upz(r.upazila)}</div></div></div>
                <p style={{ margin: '10px 0 0' }}>{t('hospital')}: {r.hospital_name}<br />{t('needed_by')}: {r.required_date}</p>
                <span className="badge">{r.request_code}</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="section">
        <div className="container">
          <h2 className="center">{t('aware_title')}</h2>
          <div className="grid g3">{[1, 2, 3].map((n) => <div className="card" key={n}>💧 {t(`aware_${n}`)}</div>)}</div>
          <div style={{ marginTop: 24 }}><Disclaimer /></div>
        </div>
      </section>

      <section className="section alt">
        <div className="container center">
          <h2>{t('contact_title')}</h2>
          {contact.phone || contact.email ? (
            <p>{contact.phone && <a href={`tel:${contact.phone}`}>📞 {contact.phone}</a>}{contact.phone && contact.email && ' · '}{contact.email && <a href={`mailto:${contact.email}`}>✉ {contact.email}</a>}</p>
          ) : <p className="muted">{t('contact_not_set')}</p>}
          <Link to="/contact" className="btn btn-navy">{t('nav_contact')}</Link>
        </div>
      </section>
    </>
  );
}
