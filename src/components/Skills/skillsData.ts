// ─────────────────────────────────────────────────────────────────────────────
//  Skills — periodic-table data
//
//  Elements are numbered in reading order and fill an 8-column table
//  (32 elements = an exact 8 × 4 rectangle); the detail card sits on the right.
//
//  To add or remove a skill, edit the list below. Numbers are assigned
//  automatically from the order, so they never need to be renumbered by hand.
// ─────────────────────────────────────────────────────────────────────────────

export type FamilyId = 'languages' | 'frontend' | 'backend' | 'databases' | 'tools' | 'aiml';

export interface Family {
  id: FamilyId;
  label: string;
}

export interface Skill {
  /** Atomic number, 1-based, assigned from list order. */
  n: number;
  symbol: string;
  name: string;
  family: FamilyId;
  /** Logo URL (Simple Icons / Devicon CDN). */
  icon: string;
  /** Brand colour, used for the soft glow behind the logo in the preview card. */
  color: string;
}

export const FAMILIES: Family[] = [
  { id: 'languages', label: 'Languages' },
  { id: 'frontend', label: 'Frontend' },
  { id: 'backend', label: 'Backend' },
  { id: 'databases', label: 'Databases' },
  { id: 'tools', label: 'Tools' },
  { id: 'aiml', label: 'AI / ML' },
];

// Simple Icons CDN — brand-coloured SVG by slug; an optional hex overrides the
// colour (used for logos whose brand colour is too dark for the dark card).
const si = (slug: string, hex?: string) =>
  `https://cdn.simpleicons.org/${slug}${hex ? `/${hex}` : ''}`;

// Devicon CDN — multi-colour logos that Simple Icons doesn't ship.
const dv = (path: string) => `https://cdn.jsdelivr.net/gh/devicons/devicon@latest/icons/${path}.svg`;

type SkillInput = Omit<Skill, 'n'>;

const LIST: SkillInput[] = [
  // ── Languages ────────────────────────────────────────────
  { symbol: 'Py', name: 'Python', family: 'languages', icon: si('python'), color: '#3776AB' },
  { symbol: 'Jv', name: 'Java', family: 'languages', icon: dv('java/java-original'), color: '#E76F00' },
  { symbol: 'C', name: 'C', family: 'languages', icon: si('c'), color: '#A8B9CC' },
  { symbol: 'C#', name: 'C#', family: 'languages', icon: dv('csharp/csharp-original'), color: '#9B4F96' },
  { symbol: 'Js', name: 'JavaScript', family: 'languages', icon: si('javascript'), color: '#F7DF1E' },
  { symbol: 'Ts', name: 'TypeScript', family: 'languages', icon: si('typescript'), color: '#3178C6' },

  // ── Frontend ─────────────────────────────────────────────
  { symbol: 'Re', name: 'React', family: 'frontend', icon: si('react'), color: '#61DAFB' },
  { symbol: 'Ht', name: 'HTML', family: 'frontend', icon: si('html5'), color: '#E34F26' },
  { symbol: 'Cs', name: 'CSS', family: 'frontend', icon: si('css', '8F5BD6'), color: '#8F5BD6' },
  { symbol: 'Tw', name: 'Tailwind CSS', family: 'frontend', icon: si('tailwindcss'), color: '#06B6D4' },
  { symbol: 'Bs', name: 'Bootstrap', family: 'frontend', icon: si('bootstrap'), color: '#7952B3' },
  { symbol: 'Vi', name: 'Vite', family: 'frontend', icon: si('vite'), color: '#9135FF' },
  { symbol: 'Gs', name: 'GSAP', family: 'frontend', icon: si('gsap'), color: '#0AE448' },

  // ── Backend ──────────────────────────────────────────────
  { symbol: 'Nt', name: '.NET', family: 'backend', icon: si('dotnet', '8B6CFF'), color: '#8B6CFF' },
  { symbol: 'No', name: 'Node.js', family: 'backend', icon: si('nodedotjs'), color: '#5FA04E' },
  { symbol: 'Ex', name: 'Express', family: 'backend', icon: si('express', 'EEE8DC'), color: '#EEE8DC' },
  { symbol: 'Sb', name: 'Spring Boot', family: 'backend', icon: si('springboot'), color: '#6DB33F' },

  // ── Databases ────────────────────────────────────────────
  { symbol: 'Pg', name: 'PostgreSQL', family: 'databases', icon: si('postgresql'), color: '#4169E1' },
  { symbol: 'Mg', name: 'MongoDB', family: 'databases', icon: si('mongodb'), color: '#47A248' },
  { symbol: 'My', name: 'MySQL', family: 'databases', icon: si('mysql'), color: '#4479A1' },
  { symbol: 'Rd', name: 'Redis', family: 'databases', icon: si('redis'), color: '#FF4438' },
  { symbol: 'Sp', name: 'Supabase', family: 'databases', icon: si('supabase'), color: '#3FCF8E' },

  // ── Tools ────────────────────────────────────────────────
  { symbol: 'Gt', name: 'Git', family: 'tools', icon: si('git'), color: '#F05032' },
  { symbol: 'Gh', name: 'GitHub', family: 'tools', icon: si('github', 'EEE8DC'), color: '#EEE8DC' },
  { symbol: 'Dk', name: 'Docker', family: 'tools', icon: si('docker'), color: '#2496ED' },
  { symbol: 'Lx', name: 'Linux', family: 'tools', icon: si('linux'), color: '#FCC624' },
  { symbol: 'Gc', name: 'Google Cloud', family: 'tools', icon: dv('googlecloud/googlecloud-original'), color: '#4285F4' },
  { symbol: 'Fg', name: 'Figma', family: 'tools', icon: dv('figma/figma-original'), color: '#F24E1E' },

  // ── AI / ML ──────────────────────────────────────────────
  { symbol: 'Pt', name: 'PyTorch', family: 'aiml', icon: si('pytorch'), color: '#EE4C2C' },
  { symbol: 'Tf', name: 'TensorFlow', family: 'aiml', icon: si('tensorflow'), color: '#FF6F00' },
  { symbol: 'Hf', name: 'Hugging Face', family: 'aiml', icon: si('huggingface'), color: '#FFD21E' },
  { symbol: 'Sk', name: 'scikit-learn', family: 'aiml', icon: si('scikitlearn'), color: '#F7931E' },
];

export const SKILLS: Skill[] = LIST.map((s, i) => ({ ...s, n: i + 1 }));

export const familyLabel = (id: FamilyId) => FAMILIES.find((f) => f.id === id)?.label ?? id;

export const countInFamily = (id: FamilyId) => SKILLS.filter((s) => s.family === id).length;

/** Two-digit atomic number, e.g. 7 → "07". */
export const pad = (n: number) => String(n).padStart(2, '0');
