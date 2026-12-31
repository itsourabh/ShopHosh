import React from 'react';
import { Link } from 'react-router-dom';
import '../style/footer.css';

const Footer = () => (
  <footer className="site-footer">
    <div className="site-footer__main">
      <div className="site-footer__brand-block">
        <Link className="site-footer__brand" to="/" aria-label="ShopHosh home">
          <span className="site-footer__brand-mark" aria-hidden="true">H</span>
          <span>ShopHosh</span>
        </Link>
        <p>Thoughtful finds for the little moments that make every day.</p>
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
        <Link to="/return-policy">Return policy</Link>
        <Link to="/disclaimer">Disclaimer</Link>
      </div>

      <div className="site-footer__note">
        <span className="site-footer__eyebrow">A little note</span>
        <p>Good things, picked with care and delivered to your door.</p>
      </div>
    </div>

    <div className="site-footer__bottom">
      <span>© {new Date().getFullYear()} ShopHosh. All rights reserved.</span>
      <span>Made for everyday living.</span>
    </div>
  </footer>
);

export default Footer;
