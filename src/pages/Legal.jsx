import { useLang } from '../i18n/index.jsx';
import { PageHead } from '../components/UI.jsx';

function Legal({ titleKey, bodyKey }) {
  const { t } = useLang();
  return (
    <>
      <PageHead title={t(titleKey)} sub={t('updated')} />
      <div className="section"><div className="narrow card legal">
        {t(bodyKey).map(([h, p]) => (<div key={h}><h2>{h}</h2><p>{p}</p></div>))}
      </div></div>
    </>
  );
}
export const Privacy = () => <Legal titleKey="privacy_title" bodyKey="privacy_body" />;
export const Terms = () => <Legal titleKey="terms_title" bodyKey="terms_body" />;
