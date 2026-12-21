import { useState } from 'react';
import { NavLink, Link, Outlet } from 'react-router-dom';
import Logo from './Logo.jsx';
import { useLang } from '../i18n/index.jsx';
import { useAuth } from '../lib/auth.jsx';
import { isDemoMode, contact } from '../lib/supabase.js';

export default function Layout() {
  const { t, lang, setLang } = useLang();
  const { user, isAdmin, signOut } = useAuth();
  const [open, setOpen] = useState(false);
  const close = () => setOpen(false);
  const links = [
    ['/', 'nav_home'], ['/about', 'nav_about'], ['/find', 'nav_find'], ['/register', 'nav_register'],
    ['/request', 'nav_request'], ['/how-it-works', 'nav_how'], ['/contact', 'nav_contact'],
  ];
  return (
    <>
      {isDemoMode && <div className="demo-banner" role="alert">{t('demo_banner')}</div>}
      <header className="header">
        <div className="container">
          <Link to="/" className="logo" onClick={close}><Logo /></Link>
          <nav className={`nav ${open ? 'open' : ''}`} aria-label="Main">
            {links.map(([to, k]) => (
              <NavLink key={to} to={to} end={to === '/'} onClick={close}>{t(k)}</NavLink>
            ))}
            <NavLink to="/dashboard" onClick={close}>{user && !isAdmin ? t('nav_dashboard') : t('nav_login')}</NavLink>
            {user && <a href="#logout" onClick={(e) => { e.preventDefault(); close(); signOut(); }}>{t('nav_logout')}</a>}
            <button className="lang" onClick={() => setLang(lang === 'bn' ? 'en' : 'bn')} aria-label="Switch language">
              {lang === 'bn' ? 'English' : 'বাংলা'}
            </button>
          </nav>
          <button className="menu-btn" onClick={() => setOpen(!open)} aria-expanded={open}>☰ {t('nav_menu')}</button>
        </div>
      </header>
      <main><Outlet /></main>
      <Footer />
    </>
  );
}

function Footer() {
  const { t } = useLang();
  return (
    <footer className="footer">
      <div className="container">
        <div className="cols">
          <div>
            <div className="logo" style={{ color: '#fff', marginBottom: 10 }}><Logo small /></div>
            <p>{t('tagline')}</p>
            <p className="small">{t('footer_note')}</p>
          </div>
          <div className="links">
            <h3>{t('nav_menu')}</h3>
            <Link to="/find">{t('nav_find')}</Link>
            <Link to="/register">{t('nav_register')}</Link>
            <Link to="/request">{t('nav_request')}</Link>
            <Link to="/how-it-works">{t('nav_how')}</Link>
          </div>
          <div className="links">
            <h3>{t('contact_title')}</h3>
            <Link to="/contact">{t('nav_contact')}</Link>
            <Link to="/privacy">{t('privacy_title')}</Link>
            <Link to="/terms">{t('terms_title')}</Link>
            {contact.email && <a href={`mailto:${contact.email}`}>{contact.email}</a>}
            {contact.phone && <a href={`tel:${contact.phone}`}>{contact.phone}</a>}
            <Link to="/admin/login" style={{ opacity: .6, fontSize: '.85rem' }}>{t('admin_login_title')}</Link>
          </div>
        </div>
        <div className="copy">
          {t('disclaimer')}
          <div style={{ marginTop: 8 }}>© {new Date().getFullYear()} DN Blood Link — {t('free_notice')}</div>
        </div>
      </div>
    </footer>
  );
}
