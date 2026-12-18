import React from 'react';
import { Link } from 'react-router-dom';
import FooterWordmark from './FooterWordmark';
import './Footer.css';

const CONNECT_LINKS = [
  { label: 'LinkedIn',        url: 'https://www.linkedin.com/in/mia-liu-856290158/' },
  { label: 'ADPList',         url: 'https://adplist.org/mentors/miaomiao' },
  { label: 'Instagram',       url: 'https://www.instagram.com/things.design_and_mia/' },
  { label: 'Medium',          url: 'https://medium.com/@mewomewoliu' },
  { label: 'Creative coding', url: 'https://openprocessing.org/user/402146?view=sketches' },
];

function Footer({ animated = false }) {
  return (
    <footer className={animated ? 'app-footer app-footer--animated' : 'app-footer'}>
      <div className="footer-grid">
        <div className="footer-col">
          <span className="footer-col-header">◼ Contact</span>
          <a href="mailto:uxmia1996@gmail.com" className="footer-link">uxmia1996@gmail.com</a>
          <span className="footer-meta">Stockholm, Sweden</span>
        </div>

        <div className="footer-col">
          <span className="footer-col-header">◼ Connect</span>
          {CONNECT_LINKS.map(({ label, url }) => (
            <a key={label} href={url} target="_blank" rel="noopener noreferrer" className="footer-link">
              {label}
            </a>
          ))}
        </div>

      </div>

      {animated && <FooterWordmark />}
      <div className="footer-bottom-row">
        <span className="copyright-text">Copyright belongs to Mia</span>
        <Link to="/about" className="footer-link">About</Link>
      </div>
    </footer>
  );
}

export default Footer;
