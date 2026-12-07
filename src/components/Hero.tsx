import { profile } from '../content/profile';
import { Icon } from './Icon';

export function Hero() {
  const [first, ...rest] = profile.name.split(' ');

  return (
    <section id="home" className="hero" aria-labelledby="hero-title">
      <div className="hero__glow" aria-hidden="true" />
      <div className="hero__copy">
        <p className="hero__status mono">
          <span className="hero__status-dot" aria-hidden="true" />
          {profile.status}
        </p>
        <h1 id="hero-title" className="hero__title">
          <span>{first}</span>
          <span className="grad-text">{rest.join(' ')}</span>
        </h1>
        <p className="hero__tagline">
          Code with <em className="grad-text">curiosity</em>. Build with <em className="grad-text">purpose</em>.
        </p>
        <p className="hero__intro">{profile.intro}</p>
        <p className="hero__badge">
          <Icon name="cap" size={18} />
          <span>
            {profile.role} <small><span className="hero__badge-dot">· </span>{profile.university}</small>
          </span>
        </p>
        <div className="hero__ctas">
          <a href="#projects" className="btn btn--primary">
            Explore my work <Icon name="arrowRight" size={16} />
          </a>
          <a href="#resume" className="btn btn--ghost">
            View resume
          </a>
        </div>
        <ul className="chips hero__chips" aria-label="Interests">
          {profile.interests.map((i) => (
            <li key={i} className="chip">
              {i}
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
