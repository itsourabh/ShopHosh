import React from 'react';
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import Navbar from './component/Navbar.jsx';
import Footer from './component/Footer';
import Home from './page/home';
import Login from './page/login';
import Logout from './page/logout';
import CreateAccount from './page/createAccount';
import ReturnPolicy from './page/ReturnPolicy';
import Disclaimer from './page/Disclaimer';
import AboutUs from './page/AboutUs';
import ShopAll from './page/ShopAll';
import Shop from './page/Shop';
import YourCart from './page/YourCart';
import ViewDetails from './page/ViewDetails';
import LoginOtpVerification from './page/LoginOtpVerification';
import Profile from './page/Profile';
import Admin from './admin/Admin';
import Orders from './page/Orders';
import OrderSuccess from './page/orderSuccess';
import ForgotPassword from './page/ForgotPassword';
import Contact from './page/Contact';
import { SiteSettingsProvider } from './context/SiteSettingsContext';


function APP() {
  return (
    <SiteSettingsProvider>
    <Router>
        <Navbar />
                <Routes>
                    <Route path="/" element={<Home />} />
                    <Route path="/shop" element={<Shop />} />
                    <Route path="/shop-all" element={<ShopAll />} />
                    <Route path="/cart" element={<YourCart />} />
                    <Route path="/products/:id" element={<ViewDetails />} />
                    <Route path="/login" element={<Login />} />
                    <Route path="/forgot-password" element={<ForgotPassword />} />
                    <Route path="/verify-email" element={<LoginOtpVerification />} />
                    <Route path="/profile" element={<Profile />} />
                    <Route path="/orders" element={<Orders />} />
                    <Route path="/order-success/:orderId" element={<OrderSuccess />} />
                    <Route path="/orderSuccess" element={<OrderSuccess />} />
                    <Route path="/logout" element={<Logout />} />
                    <Route path="/register" element={<CreateAccount />} />
                    <Route path="/about" element={<AboutUs />} />
                    <Route path="/return-policy" element={<ReturnPolicy />} />
                    <Route path="/disclaimer" element={<Disclaimer />} />
                    <Route path="/contact" element={<Contact />} />
                    <Route path="/admin" element={<Admin />} />
                </Routes>
        <Footer/>
    </Router>
    </SiteSettingsProvider>
  );
}

export default APP;
