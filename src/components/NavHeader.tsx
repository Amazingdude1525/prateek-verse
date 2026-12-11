import { useRef } from 'react';
import { Aperture, ArrowUpRight, Menu } from 'lucide-react';

const links = [
  { label: 'Projects', href: '#projects' },
  { label: 'About', href: '#about' },
  { label: 'Skills', href: '#skills' },
  { label: 'Experience', href: '#timeline' },
  { label: 'Arcade', href: '#arcade' },
];

export default function NavHeader() {
  const mobileMenu = useRef<HTMLDetailsElement>(null);

  return (
    <header className="portfolio-header">
      <a className="portfolio-skip" href="#main-content">Skip to content</a>
      <nav className="portfolio-shell portfolio-nav" aria-label="Main navigation">
        <a className="portfolio-brand" href="#hero"><Aperture size={21} aria-hidden="true" /> <span>prateek<span>.</span>verse</span></a>
        <div className="portfolio-nav-links">
          {links.map(({ label, href }) => <a key={href} href={href}>{label}</a>)}
          <a className="portfolio-nav-contact" href="#terminal">Contact <ArrowUpRight size={15} aria-hidden="true" /></a>
        </div>
        <details className="portfolio-mobile-nav" ref={mobileMenu} onKeyDown={(event) => {
          if (event.key === 'Escape' && mobileMenu.current?.open) {
            mobileMenu.current.open = false;
            mobileMenu.current.querySelector('summary')?.focus();
          }
        }}>
          <summary><Menu size={19} aria-hidden="true" /> Menu</summary>
          <div>
            {[...links, { label: 'Contact', href: '#terminal' }].map(({ label, href }) => (
              <a key={href} href={href} onClick={() => { if (mobileMenu.current) mobileMenu.current.open = false; }}>{label}</a>
            ))}
          </div>
        </details>
      </nav>
    </header>
  );
}
