import { useEffect, useRef, useState } from 'react';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import TextReveal from '../TextReveal/TextReveal';
import {
  FAMILIES,
  SKILLS,
  countInFamily,
  familyLabel,
  pad,
  type FamilyId,
  type Skill,
} from './skillsData';
import './PeriodicSkills.css';

gsap.registerPlugin(ScrollTrigger);


// ── Tile ─────────────────────────────────────────────────────────────────────
interface TileProps {
  skill: Skill;
  active: boolean;
  dim: boolean;
  onSelect: (s: Skill) => void;
}

const Tile = ({ skill, active, dim, onSelect }: TileProps) => (
  <button
    type="button"
    className={`pt-tile fam-${skill.family}${active ? ' is-active' : ''}${dim ? ' is-dim' : ''}`}
    aria-label={`${skill.name} — ${familyLabel(skill.family)}, element ${skill.n}`}
    onPointerEnter={(e) => {
      if (e.pointerType !== 'touch') onSelect(skill);
    }}
    onFocus={() => onSelect(skill)}
    onClick={() => onSelect(skill)}
  >
    <span className="pt-tile__num">{pad(skill.n)}</span>
    <span className="pt-tile__sym">{skill.symbol}</span>
    <span className="pt-tile__name">{skill.name}</span>
  </button>
);

// ── Preview card ─────────────────────────────────────────────────────────────
const SkillPreview = ({ skill }: { skill: Skill }) => {
  const [failed, setFailed] = useState(false);
  return (
    <div className="pt-preview__body">
      <div className="pt-preview__top">
        <span className="pt-preview__num">{pad(skill.n)}</span>
        <span className={`pt-preview__fam fam-${skill.family}`}>
          <i aria-hidden="true" />
          {familyLabel(skill.family)}
        </span>
      </div>
      <div className="pt-preview__logo" style={{ '--glow': skill.color } as React.CSSProperties}>
        {failed ? (
          <span className="pt-preview__fallback">{skill.symbol}</span>
        ) : (
          <img src={skill.icon} alt={`${skill.name} logo`} onError={() => setFailed(true)} />
        )}
      </div>
      <div className="pt-preview__name">{skill.name}</div>
      <div className="pt-preview__meta">
        <span>{skill.symbol}</span>
        <span>
          Element {pad(skill.n)} / {pad(SKILLS.length)}
        </span>
      </div>
    </div>
  );
};

// ── Section ──────────────────────────────────────────────────────────────────
const PeriodicSkills = () => {
  const sectionRef = useRef<HTMLElement>(null);
  const tableRef = useRef<HTMLDivElement>(null);
  // The detail card always shows an element: Python until another is picked.
  const [active, setActive] = useState<Skill>(SKILLS[0]);
  const [family, setFamily] = useState<FamilyId | null>(null);

  const pickFamily = (id: FamilyId | null) => {
    const next = id === family ? null : id;
    setFamily(next);
    // Lighting up a family also inspects its first element.
    if (next && active.family !== next) {
      setActive(SKILLS.find((s) => s.family === next) ?? active);
    }
  };

  // Entrance: the table assembles itself element by element.
  useEffect(() => {
    const root = sectionRef.current;
    const table = tableRef.current;
    if (!root || !table) return;

    const ctx = gsap.context(() => {
      const mm = gsap.matchMedia();
      mm.add('(prefers-reduced-motion: no-preference)', () => {
        gsap.from(gsap.utils.toArray<HTMLElement>(':scope > .pt-tile', table), {
          opacity: 0,
          y: 24,
          scale: 0.9,
          duration: 0.7,
          ease: 'power3.out',
          stagger: { each: 0.02, grid: 'auto', from: 'start' },
          clearProps: 'opacity,transform',
          scrollTrigger: { trigger: table, start: 'top 85%', once: true },
        });
        gsap.from('.pt-preview', {
          opacity: 0,
          y: 24,
          duration: 0.9,
          ease: 'power3.out',
          delay: 0.2,
          clearProps: 'opacity,transform',
          scrollTrigger: { trigger: table, start: 'top 85%', once: true },
        });
        gsap.from('.pt-pill', {
          opacity: 0,
          y: 12,
          duration: 0.5,
          ease: 'power2.out',
          stagger: 0.04,
          clearProps: 'opacity,transform',
          scrollTrigger: { trigger: '.pt-filters', start: 'top 90%', once: true },
        });
      });
    }, root);

    return () => ctx.revert();
  }, []);

  // Warm the logo cache shortly before the section arrives so hover is instant.
  useEffect(() => {
    const el = sectionRef.current;
    if (!el) return;
    const io = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        SKILLS.forEach((s) => {
          const img = new Image();
          img.src = s.icon;
        });
        io.disconnect();
      },
      { rootMargin: '900px 0px' },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  const tile = (s: Skill) => (
    <Tile
      key={s.n}
      skill={s}
      active={active.n === s.n}
      dim={family !== null && s.family !== family}
      onSelect={setActive}
    />
  );

  return (
    <section id="skills" className="skills-section" ref={sectionRef}>
      <div className="skills-inner">
        <header className="skills-head">
          <h2 className="skills-heading">My Skills</h2>
          <TextReveal
            paragraph="A curated stack of tools I wield to craft exceptional digital experiences."
            className="skills-subheading"
            shadowColor="rgba(238, 232, 220, 0.14)"
            triggerStart="top 85%"
            triggerEnd="top 50%"
          />
       
        </header>

        <div className="pt-filters" role="group" aria-label="Filter skills by family">
          <button
            type="button"
            className={`pt-pill pt-pill--all${family === null ? ' is-on' : ''}`}
            aria-pressed={family === null}
            onClick={() => pickFamily(null)}
          >
            All <span className="pt-pill__count">{SKILLS.length}</span>
          </button>
          {FAMILIES.map((f) => (
            <button
              key={f.id}
              type="button"
              className={`pt-pill fam-${f.id}${family === f.id ? ' is-on' : ''}`}
              aria-pressed={family === f.id}
              onClick={() => pickFamily(f.id)}
            >
              <i className="pt-pill__swatch" aria-hidden="true" />
              {f.label} <span className="pt-pill__count">{countInFamily(f.id)}</span>
            </button>
          ))}
        </div>

        <div className="pt-layout">
          {/* Elements on the left (8 columns), detail card on the right */}
          <div className="pt-table" ref={tableRef}>
            {SKILLS.map(tile)}
          </div>

          <aside className="pt-preview" aria-live="polite">
            <SkillPreview key={active.n} skill={active} />
          </aside>
        </div>
      </div>
    </section>
  );
};

export default PeriodicSkills;
