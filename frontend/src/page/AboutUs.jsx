import React from 'react';
import { Link } from 'react-router-dom';
import '../style/info-pages.css';
import { useSiteSettings } from '../context/SiteSettingsContext';

const AboutUs = () => {
  const settings = useSiteSettings();
  return (
  <main className="info-page about-page">
    <header className="info-page__header">
      <span className="info-page__eyebrow">A little about us</span>
      <h1>{settings.aboutHeading}</h1>
      <p>{settings.aboutContent}</p>
    </header>

    <section className="info-page__section">
      <h2>Shopping made simple</h2>
      <p>{settings.aboutExtra}</p>
    </section>
    <section className="info-page__section">
      <h2>Here to help</h2>
      <p>{settings.contactContent}</p>
      <Link className="info-page__action" to="/contact">Contact us</Link>
      {' '}
      <Link className="info-page__action" to="/shop">Explore the collection</Link>
    </section>
  </main>
  );
};

export default AboutUs;
