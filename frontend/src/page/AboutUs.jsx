import React from 'react';
import { Link } from 'react-router-dom';
import '../style/info-pages.css';

const AboutUs = () => (
  <main className="info-page about-page">
    <header className="info-page__header">
      <span className="info-page__eyebrow">A little about us</span>
      <h1>Good finds, every day.</h1>
      <p>ShopHosh brings together useful everyday products and thoughtful finds for your home, work, and the people you care about.</p>
    </header>

    <section className="info-page__section">
      <h2>Shopping made simple</h2>
      <p>We want it to be easy to explore products, compare the details, and keep track of the things you like. Browse the collection and find something that fits your day.</p>
    </section>
    <section className="info-page__section">
      <h2>Here to help</h2>
      <p>Questions about an order or a product? Keep your order number handy and use the support details in your order confirmation.</p>
      <Link className="info-page__action" to="/shop">Explore the collection</Link>
    </section>
  </main>
);

export default AboutUs;
