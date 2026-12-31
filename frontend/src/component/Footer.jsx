import React from 'react';
import { Link } from 'react-router-dom';
import '../style/footer.css';
import { useSiteSettings } from '../context/SiteSettingsContext';

const Footer = () => {
  const settings = useSiteSettings();
  return (
  <footer className="site-footer">
    <div className="site-footer__main">
      <div className="site-footer__brand-block">
        <Link className="site-footer__brand" to="/" aria-label="ShopHosh home">
          <span className="site-footer__brand-mark" aria-hidden="true">H</span>
          <span>{settings.siteName || 'ShopHosh'}</span>
        </Link>
        <p>{settings.metaDescription}</p>
      </div>

      <div className="site-footer__column">
        <h2>Explore</h2>
        <Link to="/shop">Shop all</Link>
        <Link to="/cart">Your cart</Link>
        <Link to="/">Home</Link>
      </div>

      <div className="site-footer__column">
        <h2>Help</h2>
        <Link to="/about">About us</Link>
        <Link to="/contact">Contact</Link>
        <Link to="/return-policy">Return policy</Link>
        <Link to="/disclaimer">Disclaimer</Link>
      </div>

      <div className="site-footer__note">
        <span className="site-footer__eyebrow">A little note</span>
        <p>{settings.siteTagline}</p>
        {settings.contactEmail && <a href={`mailto:${settings.contactEmail}`}>{settings.contactEmail}</a>}
        {settings.contactPhone && <a href={`tel:${settings.contactPhone}`}>{settings.contactPhone}</a>}
      </div>
    </div>

    <div className="site-footer__bottom">
      <span>© {new Date().getFullYear()} {settings.siteName || 'ShopHosh'}. All rights reserved.</span>
      <span>Made for everyday living.</span>
    </div>
  </footer>
  );
};

export default Footer;
