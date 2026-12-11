import { ArrowDown, Download, Github, Linkedin } from 'lucide-react';
import { githubProfile, resumeUrl } from '../data/projects';

export default function HeroSection() {
  return (
    <section id="hero" className="portfolio-hero portfolio-shell" aria-labelledby="hero-title">
      <div className="hero-intro">
        <p className="portfolio-kicker hero-role"><span aria-hidden="true" /> Software developer · VIT Bhopal</p>
        <h1 id="hero-title">Prateek<span>.verse</span></h1>
        <p className="hero-description"><strong>I’m Prateek Das.</strong> I build computer vision systems, web and mobile apps, and interactive 3D experiences.</p>
        <div className="hero-actions">
          <a className="portfolio-button portfolio-button--primary" href="#projects">Explore projects <ArrowDown size={17} aria-hidden="true" /></a>
          <a className="portfolio-button" href={resumeUrl} download>Résumé <Download size={17} aria-hidden="true" /></a>
        </div>
        <div className="hero-socials">
          <a href={githubProfile} target="_blank" rel="noopener noreferrer"><Github size={16} aria-hidden="true" /> GitHub</a>
          <a href="https://www.linkedin.com/in/prateek-das-a45215252/" target="_blank" rel="noopener noreferrer"><Linkedin size={16} aria-hidden="true" /> LinkedIn</a>
        </div>
      </div>
      <div className="hero-portrait">
        <div className="hero-orbit" aria-hidden="true"><span /><span /></div>
        <div className="hero-photo">
          <img src={`${import.meta.env.BASE_URL}profile_photo.jpg`} alt="Prateek Das" width={768} height={768} fetchPriority="high" />
        </div>
      </div>
    </section>
  );
}
