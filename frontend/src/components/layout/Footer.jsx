import { Link } from 'react-router-dom';
import { ArrowUpRight } from 'lucide-react';
import { BrandMark } from '../BrandMark';
import styles from './Footer.module.css';

const CURRENT_YEAR = new Date().getFullYear();

/*
 * Footer placeholders
 * -------------------
 * Everything below is intentionally generic. Replace the copy, links,
 * email address, and social handles with your real details.
 */
const LINK_GROUPS = [
  {
    title: 'Product',
    links: [
      { label: 'Dashboard', to: '/dashboard' },
      { label: 'New Analysis', to: '/analyze' },
      { label: 'Projects', to: '/projects' },
      { label: 'Project Briefs', to: '/briefs' },
    ],
  },
  {
    title: 'Workspace',
    links: [
      { label: 'Client Questions', to: '/questions' },
      { label: 'Insights', to: '/insights' },
      { label: 'Integrations', to: '/integrations' },
      { label: 'Settings', to: '/settings' },
    ],
  },
  {
    title: 'Company',
    links: [
      { label: 'About', to: '#' },
      { label: 'Contact', to: '#' },
      { label: 'Privacy', to: '#' },
      { label: 'Terms', to: '#' },
    ],
  },
];

export function Footer() {
  return (
    <footer className={styles.footer}>
      <div className={styles.inner}>
        <div className={styles.brandColumn}>
          <Link to="/dashboard" className={styles.brand}>
            <BrandMark size={30} className={styles.brandMark} />
            <span className={styles.brandText}>BriefReady</span>
          </Link>
          {/* TODO: Replace with your own footer description. */}
          <p className={styles.tagline}>
            Turn unstructured client requests into clear, evidence-backed project briefs.
          </p>
          {/* TODO: Replace with your own contact email. */}
          <a className={styles.contact} href="mailto:hello@briefready.app">
            hello@briefready.app
            <ArrowUpRight size={13} />
          </a>
        </div>

        <nav className={styles.linkGroups} aria-label="Footer">
          {LINK_GROUPS.map((group) => (
            <div key={group.title} className={styles.linkGroup}>
              <h3>{group.title}</h3>
              <ul>
                {group.links.map((link) =>
                  link.to.startsWith('#') ? (
                    <li key={link.label}>
                      <a href={link.to}>{link.label}</a>
                    </li>
                  ) : (
                    <li key={link.label}>
                      <Link to={link.to}>{link.label}</Link>
                    </li>
                  ),
                )}
              </ul>
            </div>
          ))}
        </nav>
      </div>

      <div className={styles.bottom}>
        {/* TODO: Update the copyright holder and legal links. */}
        <span>© {CURRENT_YEAR} BriefReady. All rights reserved.</span>
        <div className={styles.bottomLinks}>
          <a href="#">Privacy</a>
          <a href="#">Terms</a>
          <a href="#">Support</a>
        </div>
      </div>
    </footer>
  );
}
