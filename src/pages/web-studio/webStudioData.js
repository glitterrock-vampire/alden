export const HERO_TITLE_WORDS = [
  { text: 'ALDEN', className: 'is-web' },
  { text: 'WEB STUDIO', className: 'is-services' },
];

export const WEB_STUDIO_SERVICES = [
  { title: 'Digital Transformation', description: 'Transform your business with cutting-edge technologies to enhance processes, culture, and customer experiences.', features: ['Assess Current State', 'Create Digital Strategic Plan', 'Implement and Integrate', 'Monitor and Optimize'] },
  { title: 'e-Commerce', description: 'Comprehensive solution for launching, optimizing, and managing online stores with advanced features.', features: ['Product & Inventory Management', 'Order & Shipping Management', 'Multi-Vendor Marketplace', 'Secure Payment Gateways'] },
  { title: 'Website Development', description: 'Custom, scalable, and high-performing websites and applications to elevate your online presence.', features: ['Tailored Made To Your Needs', 'Scalable Solutions', 'Seamless Performance', 'Enhanced Engagement'] },
  { title: 'Mobile App Development', description: 'Custom, high-performance iOS and Android apps to engage and elevate your business.', features: ['Custom Development', 'Seamless Integration', 'Innovative Design', 'Enhanced Security'] },
  { title: 'Automation & Integration', description: 'Transform with integrated digital technologies and automation for efficiency and growth.', features: ['Task Automation', 'Data Integration', 'Process Optimization', 'Cost Reduction'] },
  { title: 'Help Desk Solution', description: 'Enhance support with 24/7 help desk, streamlining issue resolution and improving satisfaction.', features: ['Ticket Management', 'Multi-Channel Support', 'Automated Responses', 'Knowledge Base'] },
  { title: 'Cloud Hosting', description: 'Scalable, secure, and cost-effective cloud services for digital efficiency and reliability.', features: ['Web App & Website Hosting', 'Scalable Resources', 'Enhanced Security', 'Automated Backups'] },
  { title: 'Content Marketing', description: 'Boost engagement and drive growth with targeted, high-quality content tailored to your audience.', features: ['Audience Research', 'Content Planning', 'Content Creation', 'Performance Analysis'] },
  { title: 'Quality Assurance', description: 'Ensure software reliability and user satisfaction with comprehensive testing strategies.', features: ['Bug Detection', 'Performance Testing', 'Usability Testing', 'Automated Testing'] },
  { title: 'Load Testing', description: 'Optimize system performance ensuring scalability, stability, and peak traffic readiness.', features: ['Realistic User Simulations', 'Scalability Assessment', 'Performance Optimization', 'Detailed Reporting'] },
  { title: 'S&G Cloud Hosting', description: 'Unlock the Power of the Cloud for Your S&G Smart Lock Solutions with managed hosting.', features: ['Cloud Server Setup & Integration', '24/7 Managed Hosting', 'Scalable and Secure', 'Backup & Disaster Recovery'] },
];

export const WEB_STUDIO_PACKAGE_GROUPS = [
  {
    id: 'website',
    title: 'Website Development',
    copy: 'Fixed-scope website builds for Jamaica businesses. Delivery timelines start after content and access are confirmed.',
    packages: [
      {
        id: 'launch',
        name: 'Launch',
        tag: 'Launch',
        price: '$900',
        cadence: 'USD from · approx. J$143,000',
        summary:
          'A polished one-page site that gets a brand online with a clear story and a working contact path.',
        includes: [
          '1 responsive page',
          'Contact form with spam protection',
          'Link-preview setup',
          'Domain and hosting',
          '1 revision round',
          'Delivered in 1 week',
        ],
      },
      {
        id: 'business',
        name: 'Business',
        tag: 'Most popular',
        featured: true,
        price: '$2,000',
        cadence: 'USD from · approx. J$318,000',
        summary:
          'A full business site with richer content, integrations, and room for the business to keep expanding.',
        includes: [
          'Up to 5 pages',
          'Services page with USD and JMD pricing',
          'Gallery',
          'Sitemap and robots file',
          'Analytics and error monitoring',
          '2 revision rounds',
          'Delivered in 2–3 weeks',
        ],
      },
      {
        id: 'commerce',
        name: 'Commerce',
        tag: 'Commerce',
        price: '$4,000',
        cadence: 'USD from · approx. J$636,000',
        summary:
          'A full-scale platform with commerce, payments, and the systems needed to take orders online.',
        includes: [
          'Catalogue or booking flow',
          'Online payments',
          'Order emails',
          'Admin area',
          'Privacy and terms pages',
          '3 revision rounds',
          'Delivered in 4–6 weeks',
        ],
      },
      {
        id: 'signature',
        name: 'Signature',
        tag: 'Custom 3D',
        price: '$5,000',
        cadence: 'USD from · approx. J$795,000',
        summary:
          'A custom interactive 3D experience with mobile fallback and tuned performance.',
        includes: [
          'Custom 3D scenes',
          'Mobile fallback and reduced motion',
          'Phone performance tuning',
          'Everything in Business',
          '30-day fix window',
          'Delivered in 6–8 weeks',
        ],
      },
    ],
  },
  {
    id: 'marketing',
    title: 'Digital Marketing',
    copy: 'Monthly retainers for social presence, content, and community. Platform count and ads are scoped before the first month.',
    packages: [
      {
        id: 'startup',
        name: 'Startup',
        tag: 'Most popular',
        featured: true,
        price: '$650',
        cadence: 'USD / month',
        summary:
          'A tight monthly cadence of posts, stories, and reporting to get social channels working.',
        metrics: [
          { value: '4', label: 'Static posts / month' },
          { value: '4', label: 'Carousel posts / month' },
          { value: '3', label: 'Reels / month*' },
          { value: '10', label: 'Stories / highlights*' },
          { value: '2', label: 'Platforms*' },
        ],
        includes: [
          'Social media strategy',
          'Dedicated account manager',
          '10 hours community management weekly',
          'Instagram ad management*',
          'Account setup and optimization*',
          'Basic monthly analytics reporting',
        ],
      },
      {
        id: 'scaling',
        name: 'Scaling',
        tag: 'Expand',
        price: '$1,150',
        cadence: 'USD / month',
        summary:
          'More content, more community time, and deeper reporting as the brand starts to compound.',
        metrics: [
          { value: '7', label: 'Static posts / month' },
          { value: '6', label: 'Carousel posts / month' },
          { value: '4', label: 'Reels / month*' },
          { value: '6', label: 'Stories / highlights*' },
          { value: '3', label: 'Platforms*' },
        ],
        includes: [
          'Social media strategy',
          'Dedicated account manager',
          '15 hours community management weekly',
          'Instagram ad management*',
          'Account setup and optimization*',
          'Detailed monthly analytics report',
          'Competitive analysis',
          'Social media audit',
        ],
      },
      {
        id: 'marketing-enterprise',
        name: 'Enterprise',
        tag: 'Full send',
        price: '$1,500',
        cadence: 'USD / month',
        summary:
          'Multi-platform coverage, heavier production, and reporting built for teams that need the full picture.',
        metrics: [
          { value: '12', label: 'Static posts / month' },
          { value: '12', label: 'Carousel posts / month' },
          { value: '6', label: 'Reels / month*' },
          { value: '24', label: 'Stories / highlights*' },
          { value: '7', label: 'Platforms*' },
        ],
        includes: [
          'Social media strategy',
          'Dedicated account manager',
          '20 hours community management weekly',
          'Instagram ad management*',
          'Account setup and optimization*',
          'Comprehensive monthly analytics report',
          'Competitive analysis',
          'Social media audit',
        ],
      },
    ],
  },
];

export const WEB_STUDIO_PACKAGE_NOTES = [
  'All prices are quoted in US dollars (USD).',
  'JMD estimates use J$159 per US$1, based on the 15 December 2026 exchange rate.',
  'Care plan: US$100 per month for hosting checks, updates, backups, and about 1.5 hours of edits.',
  'Extra work: US$75 per hour beyond revision rounds or after launch.',
  '50% deposit to start; balance due at launch. Domain, hosting, and payment-provider fees are paid at cost.',
  'Items marked * are scoped during discovery and may be billed separately.',
  'Website timelines start after brand assets, copy, and access are confirmed.',
  'Marketing retainers are billed monthly and can be paused with 14 days’ notice.',
];

export const PROCESS_STEPS = [
  { title: 'Discovery', description: 'We map your business goals, audience, product logic, and technical requirements before design begins.' },
  { title: 'Strategy', description: 'We define the experience, architecture, rollout plan, and success metrics so the build has a clear direction.' },
  { title: 'Development', description: 'We build the interface, backend, integrations, automations, and performance foundation with care.' },
  { title: 'Launch & Support', description: 'We deploy, monitor, refine, and support the system so it keeps working beyond the first release.' },
];

const PLACEHOLDER_IMAGES = {
  cdt: 'https://framerusercontent.com/images/o6w4CVRNseGWbrL67Z02tHFMU.png',
  zenith: 'https://framerusercontent.com/images/jGIDW70qyfBuP6v8UKUwumU8HGo.png',
  glowing: 'https://framerusercontent.com/images/Dqg69EBbfiJJHyD2a4T7Ki7uPuc.png',
};

export const WEB_PORTFOLIO_PROJECTS = [
  { id: 1, title: 'CDT JAMAICA', category: 'DIGITAL PLATFORM', filter: 'enterprise', services: ['Digital Transformation', 'Website Development', 'Automation & Integration', 'Cloud Hosting', 'Quality Assurance', 'Load Testing'], href: 'https://cdtjamaica.org', image: PLACEHOLDER_IMAGES.cdt },
  { id: 2, title: 'TOTALLY BAKED', category: 'E-COMMERCE', filter: 'fullstack', services: ['e-Commerce', 'Website Development', 'Cloud Hosting', 'Quality Assurance'], href: 'https://totally-baked-ja.vercel.app', image: 'https://framerusercontent.com/images/XbAyT67MOmZ9iWY72g8FEkEZZFM.png' },
  { id: 3, title: 'ZENITH TEAS', category: 'TEA MANAGEMENT', filter: 'fullstack', services: ['e-Commerce', 'Website Development', 'Automation & Integration', 'Cloud Hosting', 'Quality Assurance'], href: 'https://zenith-taupe.vercel.app', image: PLACEHOLDER_IMAGES.zenith },
  { id: 4, title: 'GLOWING LANDING', category: 'LANDING PAGE', filter: 'frontend', services: ['Website Development', 'Content Marketing', 'Quality Assurance'], href: 'https://glowing-landing-page.netlify.app', image: PLACEHOLDER_IMAGES.glowing },
  { id: 5, title: 'BLACKBOX SYSTEM', category: 'IOT SYSTEM', filter: 'fullstack', services: ['Digital Transformation', 'Website Development', 'Automation & Integration', 'Cloud Hosting', 'Quality Assurance', 'Load Testing', 'S&G Cloud Hosting'], href: 'https://blackbox-online.vercel.app', image: 'https://framerusercontent.com/images/fKFKHb1VZsz50W8Ctq7RIZW4SRw.png' },
  { id: 6, title: 'DAVID P BLAKE', category: 'PERSONAL PORTFOLIO', filter: 'frontend', services: ['Website Development', 'Content Marketing'], href: 'https://davidpblake.org', image: 'https://framerusercontent.com/images/placeholder.png' },
  { id: 10, title: 'TOBAGO EAST MEDICAL SERVICES', category: 'HEALTHCARE PLATFORM', filter: 'fullstack', services: ['Digital Transformation', 'Website Development', 'Automation & Integration', 'Help Desk Solution', 'Cloud Hosting', 'Quality Assurance', 'Load Testing'], href: 'https://tobago-medical-hub.vercel.app/', image: '/images/tobago-medical-hub.svg' },
  { id: 7, title: 'ALDEN FARM', category: 'ECOSYSTEM / AGRICULTURE', filter: 'ecosystem', href: '/farm', image: 'https://media.base44.com/images/public/69ee1b9c56c5f45aaae16bea/bc9876621_generated_c9f73a67.png' },
  { id: 8, title: 'ALDEN BUILD', category: 'ECOSYSTEM / CONSTRUCTION', filter: 'ecosystem', href: '/build', image: 'https://media.base44.com/images/public/69ee1b9c56c5f45aaae16bea/50c3d2b40_generated_95198927.png' },
  { id: 11, title: 'ALDEN HAULAGE', category: 'ECOSYSTEM / LOGISTICS', filter: 'ecosystem', href: '/haulage', image: '/images/alden-haulage-grid.jpg' },
  { id: 9, title: 'ALDEN SPRINGS', category: 'ECOSYSTEM / WATER', filter: 'ecosystem', href: '/springs', image: '/images/alden-springs-grid.jpg' },
];

export const PORTFOLIO_FILTERS = [
  { id: 'all', label: 'All' },
  { id: 'frontend', label: 'Frontend' },
  { id: 'fullstack', label: 'Fullstack' },
  { id: 'enterprise', label: 'Enterprise' },
];
