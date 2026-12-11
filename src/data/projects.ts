export const githubProfile = 'https://github.com/Amazingdude1525';
export const resumeUrl = `${import.meta.env.BASE_URL}Prateek_Das_Resume.pdf`;

export const categories = [
  { id: 'projects', label: 'All projects' },
  { id: 'sector-ai', label: 'AI & Research' },
  { id: 'sector-software', label: 'Web & Full Stack' },
  { id: 'sector-android', label: 'Mobile' },
  { id: 'sector-game', label: 'Creative Coding' },
] as const;

export type Category = typeof categories[number]['id'];

type ProjectImage = {
  file: string;
  alt: string;
};

type Project = {
  name: string;
  subtitle: string;
  category: Exclude<Category, 'projects'>;
  description: string;
  tags: string[];
  color: string;
  images?: ProjectImage[];
  source?: string;
  demo?: string;
  apk?: string;
  featured?: boolean;
};

export const projects: Project[] = [
  {
    name: 'Nucleus',
    subtitle: '3D computational chemistry platform',
    category: 'sector-ai',
    description: 'A browser-based chemistry lab with an interactive periodic table, 3D molecule exploration, and a virtual workbench you can control with hand gestures.',
    tags: ['React', 'TypeScript', 'Three.js', 'MediaPipe'],
    color: '#78ede3',
    images: [{ file: 'nucleus.webp', alt: 'Nucleus dashboard showing the virtual lab, atomic viewer, and chemistry simulations' }],
    source: `${githubProfile}/Nucleus`,
    demo: 'https://nucleus-x.vercel.app/',
    featured: true,
  },
  {
    name: 'IntelliMock',
    subtitle: 'AI-powered interview practice',
    category: 'sector-ai',
    description: 'Practice role-specific interviews with speech recognition, résumé analysis, facial-expression feedback, and downloadable reports.',
    tags: ['React', 'Groq', 'FaceAPI.js', 'PostgreSQL'],
    color: '#9ba9ff',
    images: [{ file: 'intellimock.webp', alt: 'IntelliMock landing page with its Start Interview action' }],
    source: `${githubProfile}/IntelliMock`,
    demo: 'https://intellimock-lake.vercel.app/',
  },
  {
    name: 'StockUp',
    subtitle: 'Warehouse inventory and navigation',
    category: 'sector-software',
    description: 'Track live stock across warehouses, allocate orders, and navigate to the correct row and bin during picking.',
    tags: ['Next.js', 'TypeScript', 'Supabase'],
    color: '#f5b874',
    images: [{ file: 'stockup.webp', alt: 'StockUp project artwork showing the warehouse inventory and picking system' }],
    source: `${githubProfile}/StockUp`,
    demo: 'https://stock-up-origin.vercel.app/',
  },
  {
    name: 'Contxt-X',
    subtitle: 'Adaptive context optimization',
    category: 'sector-ai',
    description: 'An LLM inference pipeline design that uses query relevance and a dynamic token budget to decide which context to retain.',
    tags: ['LLM inference', 'Context compression', 'Token budgets'],
    color: '#c4abfd',
  },
  {
    name: 'BioDex',
    subtitle: 'Community wildlife tracker',
    category: 'sector-software',
    description: 'A crowdsourced biodiversity app that maps photo sightings of urban wildlife and lets users explore a gallery of community observations.',
    tags: ['JavaScript', 'Geolocation', 'Web'],
    color: '#92e6a8',
    images: [{ file: 'biodex.webp', alt: 'BioDex sighting gallery with animal photos and observation details' }],
    source: `${githubProfile}/BioDex`,
    demo: 'https://biodex-gray.vercel.app/',
  },
  {
    name: 'Cipher',
    subtitle: 'QR scanning and generation',
    category: 'sector-android',
    description: 'Scan with the camera or import an image, generate QR codes for common formats, and keep a local history of scans.',
    tags: ['Flutter', 'Dart', 'Hive'],
    color: '#94cbff',
    images: [
      { file: 'cipher.webp', alt: 'Cipher home screen showing scan and generate shortcuts' },
      { file: 'cipher-scanner.webp', alt: 'Cipher QR scanning screen' },
    ],
    source: `${githubProfile}/Cipher`,
    apk: `${githubProfile}/Cipher/blob/main/Cipher_Release.apk`,
  },
  {
    name: 'Muro',
    subtitle: 'Daily facts for Android',
    category: 'sector-android',
    description: 'A native Android app for discovering daily facts, browsing a feed, and checking local weather.',
    tags: ['Kotlin', 'Jetpack Compose', 'Android'],
    color: '#f7a8bc',
    images: [
      { file: 'muro.webp', alt: 'Muro Android feed with fact cards' },
      { file: 'muro-nexus.webp', alt: 'Muro Nexus screen' },
    ],
    source: `${githubProfile}/Muro`,
  },
  {
    name: 'HiveKey',
    subtitle: 'Cross-platform mobile app',
    category: 'sector-android',
    description: 'A React Native app with distinct user and admin dashboards, designed for Android and iOS.',
    tags: ['React Native', 'TypeScript', 'Expo'],
    color: '#ebcf91',
    images: [
      { file: 'hivekey.webp', alt: 'HiveKey user dashboard' },
      { file: 'hivekey-admin.webp', alt: 'HiveKey admin dashboard' },
    ],
    source: `${githubProfile}/HiveKey`,
  },
  {
    name: 'Particle Universe',
    subtitle: 'Interactive browser particle lab',
    category: 'sector-game',
    description: 'Sculpt animated particle formations with hand gestures or the mouse. Switch between shapes and tune color, motion, and particle count.',
    tags: ['Three.js', 'WebGL', 'Hand tracking'],
    color: '#9ee9ff',
    images: [{ file: 'particle.webp', alt: 'Particle Universe with a luminous cyan formation and particle controls' }],
    source: `${githubProfile}/PARTICLE.VERSE`,
    demo: 'https://particle-verse-tau.vercel.app/',
  },
];
