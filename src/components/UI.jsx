import { useLang } from '../i18n/index.jsx';
import { isDemoMode } from '../lib/supabase.js';

export const Spinner = () => <span className="spinner" role="status" aria-label="loading" />;

export function Loading() {
  const { t } = useLang();
  return <div className="center" style={{ padding: 32 }}><Spinner /> <span className="muted">{t('loading')}</span></div>;
}

export function Alert({ kind = 'info', children }) {
  if (!children) return null;
  const cls = { error: 'err-box', ok: 'ok-box', warn: 'warn-box', info: 'info-box' }[kind];
  return <div className={`alert ${cls}`} role={kind === 'error' ? 'alert' : 'status'}>{children}</div>;
}

export function Field({ label, error, children }) {
  return (
    <label className={`f ${error ? 'has-err' : ''}`}>
      <span>{label}</span>
      {children}
      {error && <span className="err">{error}</span>}
    </label>
  );
}

export function Check({ checked, onChange, children, error }) {
  return (
    <div>
      <label className="check">
        <input type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} />
        <span>{children}</span>
      </label>
      {error && <div className="err" style={{ marginTop: 4 }}>{error}</div>}
    </div>
  );
}

// Honeypot: real users never see or fill it; bots usually do.
export function Honeypot({ value, onChange }) {
  return (
    <div className="hp" aria-hidden="true">
      <label>Website <input tabIndex={-1} autoComplete="off" value={value} onChange={(e) => onChange(e.target.value)} /></label>
    </div>
  );
}

export function Disclaimer() {
  const { t } = useLang();
  return (
    <div className="alert warn-box">
      <b>{t('disclaimer_title')}:</b> {t('disclaimer')}
    </div>
  );
}

export function PageHead({ title, sub }) {
  return (
    <div className="page-head">
      <div className="container">
        <h1>{title}</h1>
        {sub && <p>{sub}</p>}
      </div>
    </div>
  );
}

export function DemoNote({ children }) {
  const { t } = useLang();
  if (!isDemoMode) return null;
  return <Alert kind="warn">{children || t('not_saved_demo')}</Alert>;
}

export function Modal({ onClose, children }) {
  return (
    <div className="modal-bg" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className="modal" role="dialog" aria-modal="true">{children}</div>
    </div>
  );
}

export function StatusBadge({ status }) {
  const { t } = useLang();
  const kind = { approved: 'ok', active: 'ok', fulfilled: 'ok', pending: 'warn', rejected: 'red', disabled: 'red' }[status] || '';
  return <span className={`badge ${kind}`}>{t('status_' + status) === 'status_' + status ? status : t('status_' + status)}</span>;
}

// Map errors to a friendly message; never leaks raw DB details to the user.
export function errText(error, t) {
  if (!error) return '';
  if (error.message === 'DEMO') return t('not_saved_demo');
  const m = error.message || '';
  if (m === 'EXISTS' || /already registered|duplicate|Database error/i.test(m)) return t('reg_exists');
  if (/rate_limit|too many/i.test(m)) return t('error_generic') + ' (too many attempts, try later)';
  return t('error_generic');
}
