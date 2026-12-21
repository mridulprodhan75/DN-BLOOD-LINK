import { useLang } from '../i18n/index.jsx';
import { Disclaimer, PageHead } from '../components/UI.jsx';

export default function About() {
  const { t } = useLang();
  return (
    <>
      <PageHead title={t('about_title')} sub={t('tagline')} />
      <div className="section"><div className="narrow grid">
        <div className="card"><p>{t('about_body_1')}</p><p>{t('about_body_2')}</p><p>{t('about_body_3')}</p></div>
        <div className="alert info-box">{t('free_notice')}</div>
        <Disclaimer />
      </div></div>
    </>
  );
}
