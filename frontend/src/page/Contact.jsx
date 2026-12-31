import React from 'react';
import '../style/info-pages.css';
import { useSiteSettings } from '../context/SiteSettingsContext';

const Contact = () => {
  const settings = useSiteSettings();
  return (
    <main className="info-page">
      <header className="info-page__header">
        <span className="info-page__eyebrow">{settings.siteName || 'ShopHosh'} support</span>
        <h1>{settings.contactHeading}</h1>
        <p>{settings.contactContent}</p>
      </header>
      <section className="info-page__section">
        {settings.contactEmail && <p>Email: <a href={`mailto:${settings.contactEmail}`}>{settings.contactEmail}</a></p>}
        {settings.contactPhone && <p>Phone: <a href={`tel:${settings.contactPhone}`}>{settings.contactPhone}</a></p>}
        {!settings.contactEmail && !settings.contactPhone && <p>Contact details will be added soon.</p>}
      </section>
    </main>
  );
};

export default Contact;
