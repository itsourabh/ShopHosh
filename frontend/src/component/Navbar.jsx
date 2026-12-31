import React, { useContext, useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { useSelector } from 'react-redux';
import { AuthContext } from '../context/AuthContext';
import '../style/navbar.css';
import { useSiteSettings } from '../context/SiteSettingsContext';

const Navbar = () => {
  const [menuOpen, setMenuOpen] = useState(false);
  const cartItems = useSelector((state) =>
    Array.isArray(state.cart?.cartItems) ? state.cart.cartItems : []
  );
  const { user, logout } = useContext(AuthContext);
  const settings = useSiteSettings();
  const navigate = useNavigate();
  const isAdmin = String(user?.role || user?.accountType || '').toLowerCase() === 'admin';
  const closeMenu = () => setMenuOpen(false);

  const handleLogout = () => {
    logout();
    closeMenu();
    navigate('/login');
  };

  return (
    <header className="site-header">
      <div className="site-header__inner">
        <Link className="shopnest-brand" to="/" onClick={closeMenu} aria-label="ShopHosh home">
          <span className="shopnest-brand__mark" aria-hidden="true">H</span>
          <span className="shopnest-brand__text">
            <strong>{settings.siteName || 'ShopHosh'}</strong>
            <small>{settings.siteTagline}</small>
          </span>
        </Link>

        <button
          className={`nav-toggle${menuOpen ? ' is-open' : ''}`}
          type="button"
          aria-label={menuOpen ? 'Close navigation menu' : 'Open navigation menu'}
          aria-expanded={menuOpen}
          onClick={() => setMenuOpen((open) => !open)}
        >
          <span />
          <span />
          <span />
        </button>

        <nav className={`site-nav${menuOpen ? ' is-open' : ''}`} aria-label="Main navigation">
          <div className="site-nav__links">
            <NavLink to="/" end onClick={closeMenu}>Home</NavLink>
            <NavLink to="/shop" onClick={closeMenu}>Shop</NavLink>
            <NavLink to="/cart" onClick={closeMenu}>Cart <span className="cart-count">{cartItems.length}</span></NavLink>
            {isAdmin && <NavLink className="nav-admin" to="/admin" onClick={closeMenu}>Admin</NavLink>}
          </div>
          <div className="site-nav__account">
            {user ? (
              <>
                <span className={`nav-greeting${isAdmin ? ' nav-greeting--admin' : ''}`}>
                  {isAdmin ? 'Hi, Admin' : `Hi, ${user.name || 'there'}`}
                </span>
                <NavLink className="nav-login" to="/orders" onClick={closeMenu}>My orders</NavLink>
                <NavLink className="nav-login" to="/profile" onClick={closeMenu}>Profile</NavLink>
                <button className="nav-login nav-logout" type="button" onClick={handleLogout}>Log out</button>
              </>
            ) : (
              <>
                <NavLink className="nav-login" to="/login" onClick={closeMenu}>Log in</NavLink>
                <NavLink className="nav-signup" to="/register" onClick={closeMenu}>Create account</NavLink>
              </>
            )}
          </div>
        </nav>
      </div>
    </header>
  );
};

export default Navbar;
