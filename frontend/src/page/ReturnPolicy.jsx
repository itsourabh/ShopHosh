import React from 'react';
import '../style/info-pages.css';
import { useSiteSettings } from '../context/SiteSettingsContext';

const ReturnPolicy = () => {
  const settings = useSiteSettings();
  return (
  <main className="info-page">
    <header className="info-page__header">
      <span className="info-page__eyebrow">ShopHosh help</span>
      <h1>Returns and refunds</h1>
      <p>Review the store's return policy below.</p>
    </header>

    <section className="info-page__section">
      {settings.returnPolicy.split(/\n{2,}/).filter(Boolean).map((paragraph, index) => <p key={index}>{paragraph}</p>)}
    </section>
  </main>
  );
};

export default ReturnPolicy;
