import { useEffect, useState, type CSSProperties } from 'react';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { ArrowRight, ArrowUpRight, Github } from 'lucide-react';
import { categories, githubProfile, projects, resumeUrl, type Category } from '../data/projects';

function categoryFromHash() {
  const hash = window.location.hash.slice(1);
  return categories.find(({ id }) => id === hash)?.id;
}

function ProjectCard({ project }: { project: typeof projects[number] }) {
  const isMobile = project.category === 'sector-android';
  const category = categories.find(({ id }) => id === project.category)?.label;
  const artwork = project.images ? (
    <div className={`project-artwork${isMobile ? ' project-artwork--phones' : ''}`}>
      {project.images.map(({ file, alt }) => (
        <img key={file} src={`${import.meta.env.BASE_URL}projects/${file}`} alt={alt} loading="lazy" decoding="async" />
      ))}
    </div>
  ) : (
    <div className="project-diagram" role="img" aria-label="Concept diagram showing query input, relevance filtering, and compressed context">
      <span>Query</span><ArrowRight size={16} aria-hidden="true" />
      <span>Relevance filter</span><ArrowRight size={16} aria-hidden="true" />
      <span>Context</span>
    </div>
  );

  return (
    <article
      className={`project-card${project.featured ? ' project-card--featured' : ''}`}
      style={{ '--project-accent': project.color } as CSSProperties}
    >
      <figure className="project-preview">
        <div className="project-art">
          {artwork}
          <div className="project-reflection" aria-hidden="true">{artwork}</div>
        </div>
      </figure>
      <div className="project-content">
        <p className="portfolio-kicker project-category">{category}</p>
        <h3>{project.name}</h3>
        <p className="project-subtitle">{project.subtitle}</p>
        <p className="project-description">{project.description}</p>
        <ul className="project-tags" aria-label="Technologies">
          {project.tags.map((tag) => <li key={tag}>{tag}</li>)}
        </ul>
        <div className="project-links">
          {project.demo && <a href={project.demo} target="_blank" rel="noopener noreferrer" aria-label={`Open ${project.name} live demo`}>Live demo <ArrowUpRight size={16} aria-hidden="true" /></a>}
          {project.apk && <a href={project.apk} target="_blank" rel="noopener noreferrer" aria-label={`View ${project.name} Android APK on GitHub`}>Android APK <ArrowUpRight size={16} aria-hidden="true" /></a>}
          {project.source ? (
            <a href={project.source} target="_blank" rel="noopener noreferrer" aria-label={`View ${project.name} source on GitHub`}><Github size={16} aria-hidden="true" /> Source</a>
          ) : (
            <a href={resumeUrl} target="_blank" rel="noopener noreferrer">Résumé entry <ArrowUpRight size={16} aria-hidden="true" /></a>
          )}
        </div>
      </div>
    </article>
  );
}

export default function ProjectsSection() {
  const [category, setCategory] = useState<Category>(() => categoryFromHash() ?? 'projects');

  useEffect(() => {
    const handleHashChange = () => {
      const next = categoryFromHash();
      if (next) setCategory(next);
    };
    window.addEventListener('hashchange', handleHashChange);
    return () => window.removeEventListener('hashchange', handleHashChange);
  }, []);

  useEffect(() => {
    ScrollTrigger.refresh();
  }, [category]);

  const visibleProjects = category === 'projects' ? projects : projects.filter((project) => project.category === category);

  return (
    <section id="projects" className="portfolio-section portfolio-shell project-gallery" aria-labelledby="projects-title">
      {categories.slice(1).map(({ id }) => <span className="project-anchor" key={id} id={id} aria-hidden="true" />)}
      <div className="gallery-heading">
        <div>
          <p className="portfolio-kicker">Selected work</p>
          <h2 id="projects-title" className="portfolio-heading">Project gallery<span>.</span></h2>
        </div>
        <a className="portfolio-text-link" href={`${githubProfile}?tab=repositories`} target="_blank" rel="noopener noreferrer">All repositories <ArrowUpRight size={16} aria-hidden="true" /></a>
      </div>
      <div className="gallery-toolbar">
        <div className="gallery-filters" role="group" aria-label="Filter by project category">
          {categories.map(({ id, label }) => (
            <button key={id} type="button" aria-pressed={category === id} aria-controls="project-grid" onClick={() => {
              setCategory(id);
              window.history.replaceState(window.history.state, '', `#${id}`);
            }}>{label}</button>
          ))}
        </div>
        <p className="gallery-count" role="status">{visibleProjects.length} {visibleProjects.length === 1 ? 'project' : 'projects'}</p>
      </div>
      <div id="project-grid" className="project-grid">
        {visibleProjects.map((project) => <ProjectCard key={project.name} project={project} />)}
      </div>
    </section>
  );
}
