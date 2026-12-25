import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { trackPageView } from '@/lib/analytics';

const SITE_URL = (import.meta.env.VITE_SITE_URL || 'https://alden-one.vercel.app').replace(/\/$/, '');
const DEFAULT_IMAGE = `${SITE_URL}/images/alden-circle-logo-transparent.png`;

const ROUTE_META = {
  '/': ['ALDEN | Technology, Innovation and Design', 'ALDEN is a Jamaican creative technology studio building digital products, visual work, and ambitious ventures.'],
  '/contact': ['Contact ALDEN', 'Start a project or ask ALDEN about web, photo, construction, farm, haulage, or Springs services.'],
  '/about': ['About ALDEN', 'Meet the team and learn how ALDEN brings strategy, design, and engineering together.'],
  '/about/who-we-are': ['Who We Are | ALDEN', 'Learn about ALDEN’s values, approach, and creative technology work.'],
  '/about/careers': ['Careers | ALDEN', 'Explore current opportunities at ALDEN.'],
  '/core': ['ALDEN Core', 'Explore ALDEN Core services and product engineering expertise.'],
  '/farm': ['ALDEN Farm', 'Fresh produce, farm supplies, and sustainable local agriculture from Kingston, Jamaica.'],
  '/build': ['ALDEN Construction', 'Explore ALDEN Construction homes, build packages, and import-to-order container options.'],
  '/spring': ['ALDEN Springs', 'ALDEN Springs pure water launch information and early access.'],
  '/springs': ['ALDEN Springs', 'ALDEN Springs pure water launch information and early access.'],
  '/haulage': ['ALDEN Haulage', 'Heavy freight and truck recovery across Jamaica, dispatched from Kingston.'],
  '/studios/photo-studio/services': ['ALDEN Photo Studio', 'Portrait, event, landscape, and commercial photography services from ALDEN.'],
  '/studios/photo-studio/packages': ['Photo Packages | ALDEN', 'Portrait, event-day, and brand-story photography packages with USD and JMD terms.'],
  '/studios/web-studio/services': ['ALDEN Web Studio', 'Web design, development, automation, hosting, and digital transformation services.'],
  '/studios/web-studio/packages': ['Web Packages | ALDEN', 'Launch, Business, Commerce, and Signature web packages with transparent USD and JMD estimates.'],
  '/privacy': ['Privacy Policy | ALDEN', 'How ALDEN collects, uses, and protects personal information.'],
  '/terms': ['Terms | ALDEN', 'Terms for using ALDEN services and this website.'],
};

function setMeta(selector, attribute, value) {
  let element = document.head.querySelector(selector);
  if (!element) {
    element = document.createElement('meta');
    const [name, key] = selector.match(/\[(.*?)=["'](.*?)["']\]/)?.slice(1) || [];
    if (name && key) element.setAttribute(name, key);
    document.head.appendChild(element);
  }
  element.setAttribute(attribute, value);
}

export default function Seo() {
  const { pathname } = useLocation();

  useEffect(() => {
    const [title, description] = ROUTE_META[pathname] || [
      'Page Not Found | ALDEN',
      'The requested ALDEN page could not be found.',
    ];
    const canonical = `${SITE_URL}${pathname === '/' ? '/' : pathname}`;
    const image = `${SITE_URL}/images/alden-circle-logo-transparent.png`;

    document.title = title;
    setMeta('meta[name="description"]', 'content', description);
    setMeta('meta[property="og:title"]', 'content', title);
    setMeta('meta[property="og:description"]', 'content', description);
    setMeta('meta[property="og:image"]', 'content', image);
    setMeta('meta[property="og:url"]', 'content', canonical);
    setMeta('meta[name="twitter:title"]', 'content', title);
    setMeta('meta[name="twitter:description"]', 'content', description);
    setMeta('meta[name="twitter:image"]', 'content', image);

    let canonicalLink = document.head.querySelector('link[rel="canonical"]');
    if (!canonicalLink) {
      canonicalLink = document.createElement('link');
      canonicalLink.rel = 'canonical';
      document.head.appendChild(canonicalLink);
    }
    canonicalLink.href = canonical;

    const organization = {
      '@context': 'https://schema.org',
      '@type': 'Organization',
      name: 'ALDEN',
      url: SITE_URL,
      logo: DEFAULT_IMAGE,
      address: {
        '@type': 'PostalAddress',
        addressLocality: 'Kingston',
        addressCountry: 'JM',
      },
    };
    let schema = document.getElementById('alden-schema');
    if (!schema) {
      schema = document.createElement('script');
      schema.id = 'alden-schema';
      schema.type = 'application/ld+json';
      document.head.appendChild(schema);
    }
    schema.textContent = JSON.stringify(organization);

    trackPageView(pathname, title);
  }, [pathname]);

  return null;
}
