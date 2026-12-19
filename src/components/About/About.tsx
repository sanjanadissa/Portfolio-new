import { Fragment, useEffect, useRef } from 'react';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import './About.css';
import InfiniteMarquee from '../InfiniteMarquee/InfiniteMarquee';
import ImageSpot, { type ImageSpotProps } from './ImageSpot';
import imgUok from '../../assets/about/uok-computer-science.webp';
import imgCs from '../../assets/about/computer-science-chip.webp';
import imgAi from '../../assets/about/artificial-intelligence.webp';
import imgAward from '../../assets/about/launch26-award.webp';
import imgTeam from '../../assets/about/launch26-team-coding.webp';

gsap.registerPlugin(ScrollTrigger);

// ── Story ────────────────────────────────────────────────────────────────────
// Each part is a run of words. `key` parts are set brighter; a part with a
// `spot` ends with an image square that opens into a photo card.
// (To add a photo for D.S. Senanayake College later, give that part a `spot`.)
interface Part {
  text: string;
  key?: boolean;
  spot?: ImageSpotProps;
}

const STORY: Part[] = [
  { text: "I'm" },
  { text: 'Sanjana Dissanayake.', key: true },
  { text: 'I started my journey at' },
  { text: 'D.S. Senanayake College,', key: true },
  { text: 'where curiosity grew into a passion for technology. That journey brought me to the' },
  {
    text: 'University of Kelaniya,',
    key: true,
    spot: {
      src: imgUok,
      alt: 'Department of Computer Science graphic, University of Kelaniya',
      label: 'University of Kelaniya',
    },
  },
  { text: 'where I study' },
  {
    text: 'Computer Science,',
    key: true,
    spot: {
      src: imgCs,
      alt: 'Glowing computer chip labelled Computer Science',
      label: 'Computer Science',
    },
  },
  { text: 'specialising in' },
  {
    text: 'Artificial Intelligence.',
    key: true,
    spot: {
      src: imgAi,
      alt: 'Humanoid AI robot surrounded by points of light',
      label: 'Artificial Intelligence',
    },
  },
  { text: 'I turn ideas into' },
  {
    text: 'real projects',
    key: true,
    spot: {
      src: imgAward,
      alt: "Our team holding the 1st Runners-Up award at the LAUNCH'26 grand finale",
      label: "LAUNCH'26 1st Runners-Up",
    },
  },
  { text: 'through code, working across AI and' },
  {
    text: 'full-stack development.',
    key: true,
    spot: {
      src: imgTeam,
      alt: "Our team building at laptops during the LAUNCH'26 grand finale",
      label: "Building at LAUNCH'26",
    },
  },
];

const Word = ({ word, isKey }: { word: string; isKey?: boolean }) => (
  <span className={`about-word${isKey ? ' is-key' : ''}`}>{word}</span>
);

const renderStory = () =>
  STORY.map((part, pi) => {
    const words = part.text.split(' ');
    const last = words.length - 1;
    return (
      <Fragment key={pi}>
        {pi > 0 && ' '}
        {words.map((w, wi) => {
          const sep = wi > 0 ? ' ' : '';
          // Keep the last word and its image square together on one line.
          if (part.spot && wi === last) {
            return (
              <Fragment key={wi}>
                {sep}
                <span className="about-nowrap">
                  <Word word={w} isKey={part.key} />
                  <ImageSpot {...part.spot} />
                </span>
              </Fragment>
            );
          }
          return (
            <Fragment key={wi}>
              {sep}
              <Word word={w} isKey={part.key} />
            </Fragment>
          );
        })}
      </Fragment>
    );
  });

// ── Component ────────────────────────────────────────────────────────────────
export default function About() {
  const sectionRef = useRef<HTMLElement>(null);

  useEffect(() => {
    const section = sectionRef.current;
    if (!section) return;

    const ctx = gsap.context(() => {
      const mm = gsap.matchMedia();
      mm.add(
        {
          desktop: '(min-width: 769px)',
          reduce: '(prefers-reduced-motion: reduce)',
        },
        (c) => {
          const { desktop, reduce } = c.conditions as { desktop: boolean; reduce: boolean };
          if (reduce) return;

          gsap.from('.about-eyebrow', {
            opacity: 0,
            y: 12,
            duration: 0.7,
            ease: 'power2.out',
            scrollTrigger: { trigger: '.about-eyebrow', start: 'top 92%', once: true },
          });

          gsap.from('.about-heading__line', {
            yPercent: 105,
            duration: 1.1,
            ease: 'expo.out',
            scrollTrigger: { trigger: '.about-heading', start: 'top 90%', once: true },
          });

          // The story lights up word by word as it scrolls into view.
          const words = gsap.utils.toArray<HTMLElement>('.about-word');
          if (desktop) {
            gsap.fromTo(
              words,
              { opacity: 0.14 },
              {
                opacity: 1,
                ease: 'none',
                stagger: 0.05,
                scrollTrigger: {
                  trigger: '.about-story',
                  start: 'top 82%',
                  end: 'bottom 62%',
                  scrub: 0.5,
                },
              },
            );
          } else {
            gsap.fromTo(
              words,
              { opacity: 0.14 },
              {
                opacity: 1,
                duration: 0.5,
                ease: 'power1.out',
                stagger: 0.025,
                scrollTrigger: { trigger: '.about-story', start: 'top 85%', once: true },
              },
            );
          }

          gsap.from('.about-hint', {
            opacity: 0,
            y: 8,
            duration: 0.8,
            ease: 'power2.out',
            scrollTrigger: { trigger: '.about-hint', start: 'top 96%', once: true },
          });
        },
      );
    }, section);

    return () => ctx.revert();
  }, []);

  return (
    <section id="about" className="about-section" ref={sectionRef}>
      <div className="about-inner">
        <p className="about-eyebrow">
          <span className="about-eyebrow__mark" aria-hidden="true" />
          Who am I?
        </p>

        <h2 className="about-heading">
          <span className="about-heading__mask">
            <span className="about-heading__line">About Me</span>
          </span>
        </h2>

        <p className="about-story">{renderStory()}</p>

       
      </div>

      {/* ── Ticker ── */}
      <InfiniteMarquee />
    </section>
  );
}
