export default function AboutSection() {
  return (
    <section id="about" className="portfolio-section portfolio-shell portfolio-about" aria-labelledby="about-title">
      <div>
        <p className="portfolio-kicker">About me</p>
        <h2 id="about-title" className="portfolio-heading">From systems<br />to screens<span>.</span></h2>
      </div>
      <div className="about-copy">
        <p>I’m a computer science undergraduate at VIT Bhopal. I’m drawn to the work beneath the interface, from designing backend systems to getting a vision model running on an assembly line.</p>
        <p>I work on backend engineering at ChemPass and lead work on Nucleus through GirlScript Summer of Code. Outside that work, I explore creative coding and mobile development.</p>
      </div>
    </section>
  );
}
