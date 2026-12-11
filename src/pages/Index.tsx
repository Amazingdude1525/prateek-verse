import { lazy, Suspense, useEffect, useState } from 'react';
import NavHeader from '../components/NavHeader';
import CustomCursor from '../components/CustomCursor';
import RadialMenu from '../components/RadialMenu';
import SpaceshipTracker from '../components/SpaceshipTracker';
import HeroSection from '../components/HeroSection';
import AboutSection from '../components/AboutSection';
import SkillsSection from '../components/SkillsSection';
import ProjectsSection from '../components/ProjectsSection';
import TimelineSection from '../components/TimelineSection';
import OriginLogSection from '../components/OriginLogSection';
import TerminalSection from '../components/TerminalSection';
import SpaceGame from '../components/SpaceGame';
import Footer from '../components/Footer';
import MusicPlayer from '../components/MusicPlayer';
import './portfolio.css';

const Scene3D = lazy(() => import('../components/Scene3D'));

const Index = () => {
  const [animatedScene, setAnimatedScene] = useState(false);

  useEffect(() => {
    const scenePreference = window.matchMedia('(min-width: 800px) and (prefers-reduced-motion: no-preference)');
    const updateScene = () => {
      if (!scenePreference.matches) {
        setAnimatedScene(false);
        return;
      }
      const context = document.createElement('canvas').getContext('webgl2');
      setAnimatedScene(Boolean(context));
      context?.getExtension('WEBGL_lose_context')?.loseContext();
    };
    updateScene();
    scenePreference.addEventListener('change', updateScene);

    const anchor = document.getElementById(window.location.hash.slice(1));
    anchor?.scrollIntoView({ behavior: 'instant' });

    return () => scenePreference.removeEventListener('change', updateScene);
  }, []);

  return (
    <div className="portfolio-page relative min-h-screen">
      {animatedScene && <Suspense><Scene3D /></Suspense>}
      <NavHeader />
      <CustomCursor />
      <RadialMenu />
      <SpaceshipTracker />
      <MusicPlayer />
      <main id="main-content" tabIndex={-1} className="relative z-20 isolate">
        <HeroSection />
        <ProjectsSection />
        <AboutSection />
        <SkillsSection />
        <TimelineSection />
        <OriginLogSection />
        <TerminalSection />
        <SpaceGame />
      </main>
      <Footer />
    </div>
  );
};

export default Index;
