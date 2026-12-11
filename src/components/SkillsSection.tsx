import { ArrowUpRight, Braces, Layers3, Orbit, Smartphone } from 'lucide-react';

const skills = [
  { name: 'AI & Vision', tools: 'Python · YOLOv8 · OpenCV · Groq', href: '#sector-ai', Icon: Orbit },
  { name: 'Web & Backend', tools: 'TypeScript · React · Next.js · Flask · PostgreSQL', href: '#sector-software', Icon: Braces },
  { name: 'Mobile', tools: 'Kotlin · Jetpack Compose · Flutter · SwiftUI', href: '#sector-android', Icon: Smartphone },
  { name: 'Graphics & Systems', tools: 'C/C++ · Three.js · WebGL · OpenGL · SDL2', href: '#sector-game', Icon: Layers3 },
];

export default function SkillsSection() {
  return (
    <section id="skills" className="portfolio-section portfolio-shell" aria-labelledby="skills-title">
      <h2 id="skills-title" className="portfolio-heading">Skill constellation<span>.</span></h2>
      <div className="skill-constellation">
        {skills.map(({ name, tools, href, Icon }) => (
          <a key={name} href={href}>
            <Icon size={22} aria-hidden="true" />
            <h3>{name}</h3>
            <p>{tools}</p>
            <ArrowUpRight size={16} aria-hidden="true" />
          </a>
        ))}
      </div>
    </section>
  );
}
