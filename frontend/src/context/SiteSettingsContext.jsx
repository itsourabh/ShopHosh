import React, { createContext, useContext, useEffect, useState } from 'react';
import API_BASE_URL from '../config/api';

const defaultSettings = {
  siteName: 'ShopHosh',
  siteTagline: 'Good finds, every day.',
  metaDescription: 'Thoughtful finds for the little moments that make every day.',
  aboutHeading: 'Good finds, every day.',
  aboutContent: 'ShopHosh brings together useful everyday products and thoughtful finds for your home, work, and the people you care about.',
  aboutExtra: 'We want it to be easy to explore products, compare the details, and keep track of the things you like.',
  contactHeading: 'Contact us',
  contactContent: 'Questions about an order or product? Contact our team and include your order number if you have one.',
  contactEmail: '',
  contactPhone: '',
  invoiceEmail: '',
  invoicePhone: '',
  returnPolicy: 'Return eligibility, the return window, and item condition requirements can vary by product. Please review the product listing and contact us for help with a return.',
  disclaimer: 'Product details, prices, images, and availability may change. Please review the information shown at checkout before ordering. Payments and other features may rely on third-party services.',
  upiId: '',
  upiPayeeName: '',
  upiInstructions: 'Pay using the UPI ID above, then enter the transaction reference to place your order. Payment is confirmed after admin verification.'
};

const SiteSettingsContext = createContext(defaultSettings);

export const SiteSettingsProvider = ({ children }) => {
  const [settings, setSettings] = useState(defaultSettings);

  useEffect(() => {
    let active = true;
    fetch(`${API_BASE_URL}/api/site-settings`)
      .then(async (response) => {
        if (!response.ok) throw new Error(`Site settings request failed (${response.status})`);
        return response.json();
      })
      .then((data) => {
        if (active) setSettings({ ...defaultSettings, ...data });
      })
      .catch((error) => console.error('Unable to load public site settings:', error.message));
    return () => { active = false; };
  }, []);

  useEffect(() => {
    document.title = settings.siteName || 'ShopHosh';
    let description = document.querySelector('meta[name="description"]');
    if (!description) {
      description = document.createElement('meta');
      description.name = 'description';
      document.head.appendChild(description);
    }
    description.content = settings.metaDescription || '';
  }, [settings.siteName, settings.metaDescription]);

  return (
    <SiteSettingsContext.Provider value={settings}>
      {children}
    </SiteSettingsContext.Provider>
  );
};

export const useSiteSettings = () => useContext(SiteSettingsContext);
