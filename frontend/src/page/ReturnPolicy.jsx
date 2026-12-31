import React from 'react';
import '../style/info-pages.css';

const ReturnPolicy = () => (
  <main className="info-page">
    <header className="info-page__header">
      <span className="info-page__eyebrow">ShopHosh help</span>
      <h1>Returns and refunds</h1>
      <p>We want you to feel good about what you order. Check these details before starting a return.</p>
    </header>

    <section className="info-page__section">
      <h2>Before requesting a return</h2>
      <p>Return eligibility, the return window, and item condition requirements can vary by product. Please review the product listing and the terms shown when you place your order.</p>
    </section>
    <section className="info-page__section">
      <h2>How to get help</h2>
      <p>Keep your order number and the item details available, then contact ShopHosh through the support channel listed in your order confirmation. Include photos if an item arrived damaged or incorrect.</p>
    </section>
    <section className="info-page__section">
      <h2>Refunds</h2>
      <p>Once an approved return is received and reviewed, any refund will be sent to the original payment method. Your bank or payment provider may take additional time to post it.</p>
    </section>
    <p className="info-page__notice">The product listing and order confirmation contain the terms that apply to your specific purchase.</p>
  </main>
);

export default ReturnPolicy;
