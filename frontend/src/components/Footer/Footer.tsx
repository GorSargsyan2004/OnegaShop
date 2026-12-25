'use client';

import React from 'react';
import styles from './Footer.module.css';
import { useLanguage } from '@/context/LanguageContext';
import { Instagram, Facebook } from 'lucide-react';
import { trackStoreEvent } from '@/utils/analytics';

const Footer = () => {
  const { lang } = useLanguage();

  const getTranslation = (key: string) => {
    const translations: Record<string, Record<string, string>> = {
      'en': {
        desc: 'Discover your true aesthetic glow with our carefully curated cosmetics.',
        contact: 'Contact Us',
        visit: 'Visit Our Store',
        phoneLabel: 'Phone:',
        emailLabel: 'Email:',
        addressLabel: 'Address:',
        address: 'Syunik, Kajaran, Lernagortsner 16/33',
        phone: '093 099 236',
        email: 'onegacosmetics@gmail.com',
        rights: '© 2026 OnegaShop'
      },
      'ru': {
        desc: 'Откройте для себя истинное эстетическое сияние с нашей тщательно подобранной косметикой.',
        contact: 'Связаться с нами',
        visit: 'Посетите наш магазин',
        phoneLabel: 'Телефон:',
        emailLabel: 'Эл. почта:',
        addressLabel: 'Адрес:',
        address: 'Сюник, Каджаран, Лернагорцнер 16/33',
        phone: '093 099 236',
        email: 'onegacosmetics@gmail.com',
        rights: '© 2026 OnegaShop'
      },
      'arm': {
        desc: 'Բացահայտեք ձեր իրական գեղեցկությունը մեր խնամքով ընտրված կոսմետիկայի միջոցով:',
        contact: 'Կապ մեզ հետ',
        visit: 'Այցելեք մեր խանութ',
        phoneLabel: 'Հեռախոս․',
        emailLabel: 'Էլ․ փոստ․',
        addressLabel: 'Հասցե․',
        address: 'Սյունիք, Քաջարան, Լեռնագործներ 16/33',
        phone: '093 099 236',
        email: 'onegacosmetics@gmail.com',
        rights: '© 2026 OnegaShop'
      }
    };
    return translations[lang]?.[key] || translations['en'][key];
  };

  return (
    <footer className={styles.footer}>
      <div className={styles.container}>
        <div className={styles.brand}>
          <div className={styles.logo}>OnegaShop</div>
          <p className={styles.description}>{getTranslation('desc')}</p>
        </div>

        <div className={styles.contact}>
          <h3 className={styles.contactTitle}>{getTranslation('contact')}</h3>
          <div className={styles.contactItem}>
            <strong>{getTranslation('phoneLabel')}</strong>
            <a
              href="tel:+37493099236"
              className={styles.contactLink}
              onClick={() => trackStoreEvent({ type: 'social_click', target: 'phone' })}
            >
              {getTranslation('phone')}
            </a>
          </div>
          <div className={styles.contactItem}>
            <strong>{getTranslation('emailLabel')}</strong>
            <a
              href="mailto:onegacosmetics@gmail.com"
              className={styles.contactLink}
              onClick={() => trackStoreEvent({ type: 'social_click', target: 'email' })}
            >
              {getTranslation('email')}
            </a>
          </div>
          <div className={styles.contactItem}>
            <strong>{getTranslation('addressLabel')}</strong>
            {getTranslation('address')}
          </div>
        </div>

        <div className={styles.mapContainer}>
          <h3 className={styles.contactTitle}>{getTranslation('visit')}</h3>
          <div className={styles.mapWrapper}>
            <iframe
              className={styles.map}
              src="https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d3106.8459424729357!2d46.1558!3d39.1509!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x0%3A0x0!2zMznCsDA5JzAzLjIiTiA0NsKwMDknMjAuOSJF!5e0!3m2!1sen!2sus!4v1716630000000!5m2!1sen!2sus"
              loading="lazy"
              referrerPolicy="no-referrer-when-downgrade"
            ></iframe>
          </div>
        </div>
      </div>

      <div className={styles.bottom}>
        <p>{getTranslation('rights')}</p>
        <div className={styles.socials}>
          <a
            href="https://www.instagram.com/onega_cosmetics_shop"
            target="_blank"
            rel="noopener noreferrer"
            className={styles.socialIcon}
            aria-label="Instagram"
            onClick={() => trackStoreEvent({ type: 'social_click', target: 'instagram' })}
          >
            <Instagram size={19} />
          </a>
          <a
            href="https://www.facebook.com/onegacosmetics"
            target="_blank"
            rel="noopener noreferrer"
            className={styles.socialIcon}
            aria-label="Facebook"
            onClick={() => trackStoreEvent({ type: 'social_click', target: 'facebook' })}
          >
            <Facebook size={19} />
          </a>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
