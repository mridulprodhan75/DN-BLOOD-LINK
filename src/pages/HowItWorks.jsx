import { Link } from 'react-router-dom';
import { useLang } from '../i18n/index.jsx';
import { Disclaimer, PageHead } from '../components/UI.jsx';

export default function HowItWorks() {
  const { t } = useLang();
  return (
    <>
      <PageHead title={t('how_title')} sub={t('free_notice')} />
      <div className="section"><div className="narrow grid">
        {[1, 2, 3].map((n) => (
          <div className="card" key={n}><div className="step-n">{n}</div><h3>{t(`how_${n}_t`)}</h3><p className="muted">{t(`how_${n}_d`)}</p></div>
        ))}
        <div className="row">
          <Link className="btn btn-primary" to="/find">{t('btn_find')}</Link>
          <Link className="btn btn-outline" to="/register">{t('btn_become')}</Link>
        </div>
        <Disclaimer />
      </div></div>
    </>
  );
}
