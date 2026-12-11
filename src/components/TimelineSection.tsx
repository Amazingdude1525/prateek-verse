const experience = [
  { role: 'AI Intern', organization: 'Tata Motors', dates: 'May–Jul 2026', description: 'Deployed a computer vision system on a commercial vehicle assembly line in Lucknow. Fine-tuned YOLOv8 across 13 classes and achieved verification in under 1.5 seconds.' },
  { role: 'Backend Developer', organization: 'ChemPass', dates: 'Since Jun 2026', description: 'Own backend architecture, database design, and Python integrations for an organic chemistry learning platform.' },
  { role: 'Project Administrator', organization: 'GirlScript Summer of Code', dates: 'Since May 2026', description: 'Lead Nucleus with five or more contributors, coordinating issue triage, pull request reviews, and releases.' },
  { role: 'Technical Co-Lead', organization: 'GDG on Campus, VIT Bhopal', dates: '2026–27', description: 'Lead technical initiatives after contributing to the Android team with Kotlin and Jetpack Compose.' },
  { role: 'General Secretary', organization: 'iOS Club, VIT Bhopal', dates: '2026–27', description: 'Coordinate club operations and technical initiatives following development and student coordinator roles.' },
];

const honors = [
  ['1st place', 'VisualizeX National VFX Competition · IIT Bombay'],
  ['2nd place', 'AI Resume Screening Hackathon · IIIT Lucknow'],
  ['3rd place', '48-Hour Game Development Hackathon · Amity University'],
  ['Centre top 10%', 'NSEP 2024–25 · Qualified for InPhO'],
];

export default function TimelineSection() {
  return (
    <section id="timeline" className="portfolio-section portfolio-shell" aria-labelledby="timeline-title">
      <h2 id="timeline-title" className="portfolio-heading">Experience &amp; honors<span>.</span></h2>
      <div className="portfolio-experience">
        <ol className="experience-roles">
          {experience.map(({ role, organization, dates, description }) => (
            <li key={organization}>
              <p className="portfolio-kicker">{dates}</p>
              <div>
                <h3>{role}</h3>
                <p className="experience-org">{organization}</p>
                <p className="experience-description">{description}</p>
              </div>
            </li>
          ))}
        </ol>
        <aside className="experience-honors" aria-label="Honors">
          <h3>Honors</h3>
          <ul>
            {honors.map(([rank, event]) => <li key={event}><strong>{rank}</strong><span>{event}</span></li>)}
          </ul>
        </aside>
      </div>
    </section>
  );
}
