import React from 'react';
import '../style/info-pages.css';
import { useSiteSettings } from '../context/SiteSettingsContext';

const Disclaimer = () => {
  const settings = useSiteSettings();
  return (
  <main className="info-page">
    <header className="info-page__header">
      <span className="info-page__eyebrow">ShopHosh information</span>
      <h1>Disclaimer</h1>
      <p>Store information and terms.</p>
    </header>

    <section className="info-page__section">
      {settings.disclaimer.split(/\n{2,}/).filter(Boolean).map((paragraph, index) => <p key={index}>{paragraph}</p>)}
    </section>
  </main>
  );
};

export default Disclaimer;
