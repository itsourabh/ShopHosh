import React from 'react';
import '../style/info-pages.css';

const Disclaimer = () => (
  <main className="info-page">
    <header className="info-page__header">
      <span className="info-page__eyebrow">ShopHosh information</span>
      <h1>Disclaimer</h1>
      <p>Information on this website is provided to help you browse and shop.</p>
    </header>

    <section className="info-page__section">
      <h2>Product information</h2>
      <p>We work to keep product descriptions, images, prices, and availability accurate. Colors and appearance can vary by screen, and details may change as listings are updated. Please review the product information shown at checkout before ordering.</p>
    </section>
    <section className="info-page__section">
      <h2>Website availability</h2>
      <p>We may update, pause, or remove parts of the website as needed. We do not guarantee uninterrupted access or that every listing will remain available.</p>
    </section>
    <section className="info-page__section">
      <h2>External services</h2>
      <p>Payments and other features may rely on third-party services. Their own terms and privacy practices may apply when you use them.</p>
    </section>
  </main>
);

export default Disclaimer;
