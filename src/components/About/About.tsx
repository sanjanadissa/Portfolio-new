import { Fragment, useEffect, useRef } from 'react';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import './About.css';
import InfiniteMarquee from '../InfiniteMarquee/InfiniteMarquee';
import ImageSpot, { type ImageSpotProps } from './ImageSpot';
import imgDsc from '../../assets/about/ds-senanayake-college.webp';
import imgUok from '../../assets/about/uok-computing-faculty.webp';
import imgCs from '../../assets/about/computer-science.webp';
import imgAi from '../../assets/about/ai-brain-chip.webp';
import imgDev from '../../assets/about/fullstack-dev-setup.webp';

gsap.registerPlugin(ScrollTrigger);

// ── Story ────────────────────────────────────────────────────────────────────
// Each part is a run of words. `key` parts are set brighter; a part with a
// `spot` ends with an image square that opens into a photo card.
// Photos are cropped to the open card's 9:7 shape (288 × 224).
interface Part {
  text: string;
  key?: boolean;
  spot?: ImageSpotProps;
}

const STORY: Part[] = [
  { text: "I'm" },
  { text: 'Sanjana Dissanayake.', key: true },
  { text: 'I started my journey at' },
  {
    text: 'D.S. Senanayake College',
    key: true,
    spot: {
      src: imgDsc,
      alt: 'Statue of D.S. Senanayake in front of the D.S. Senanayake College buildings',
      label: 'D.S. Senanayake College',
    },
  },
  { text: 'where curiosity grew into a passion for technology. That journey brought me to the' },
  {
    text: 'University of Kelaniya',
    key: true,
    spot: {
      src: imgUok,
      alt: 'Entrance of the Faculty of Computing & Technology, University of Kelaniya',
      label: 'University of Kelaniya',
    },
  },
  { text: 'where I study' },
  {
    text: 'Computer Science',
    key: true,
    spot: {
      src: imgCs,
      alt: 'Computer Science collage of textbooks, code, algorithms and handwritten notes',
      label: 'Computer Science',
    },
  },
  { text: 'specialising in' },
  {
    text: 'Artificial Intelligence',
    key: true,
    spot: {
      src: imgAi,
      alt: 'Glowing brain marked AI on a circuit board',
      label: 'Artificial Intelligence',
    },
  },
  { text: '. I turn ideas into' },
  {
    text: 'real projects',
    key: true,
  },
  { text: 'through code, working across AI and' },
  {
    text: 'full-stack development',
    key: true,
    spot: {
      src: imgDev,
      alt: 'Coding setup at night: a curved monitor full of code and a laptop',
      label: 'Full-stack development',
    },
  },
];

const Word = ({ word, isKey }: { word: string; isKey?: boolean }) => (
  <span className={`about-word${isKey ? ' is-key' : ''}`}>{word}</span>
);

// Punctuation that starts a part (e.g. ". I turn ideas into") belongs to the
// part before it: it's drawn right after that part's last word / image
// square, with no space, and kept on the same line.
const LEAD_PUNCT = /^[.,;:!?]+/;

const renderStory = () =>
  STORY.map((part, pi) => {
    const ownPunct = pi > 0 ? (part.text.match(LEAD_PUNCT)?.[0] ?? '') : '';
    const text = part.text.slice(ownPunct.length).trim();
    const trail = STORY[pi + 1]?.text.match(LEAD_PUNCT)?.[0] ?? '';
    const words = text ? text.split(' ') : [];
    const last = words.length - 1;
    return (
      <Fragment key={pi}>
        {pi > 0 && words.length > 0 && ' '}
        {words.map((w, wi) => {
          const sep = wi > 0 ? ' ' : '';
          const punct = wi === last && trail ? <Word word={trail} /> : null;
          // Keep the last word, its image square and any following
          // punctuation together on one line.
          if (wi === last && (part.spot || punct)) {
            return (
              <Fragment key={wi}>
                {sep}
                <span className="about-nowrap">
                  <Word word={w} isKey={part.key} />
                  {part.spot && <ImageSpot {...part.spot} />}
                  {punct}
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
