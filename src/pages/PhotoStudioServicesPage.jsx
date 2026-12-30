import { Link } from 'react-router-dom';
import PHOTO_STUDIO_IMAGES from 'virtual:photo-studio-images';

import Navbar from '@/components/home/Navbar';
import Footer from '@/components/home/Footer';
import { CONTACT_EMAIL } from '@/lib/contact';
import PhotoStudioScene, { useScrollScene } from './PhotoStudioScene';

import './PhotoStudioServicesPage.css';
import './PhotoStudioScroll.css';

/* Each discipline owns a 3D scene that stays fixed behind the page while its row is on screen. */
const PHOTO_STUDIO_SERVICES = [
  {
    title: 'Portrait',
    imageFolder: 'portrait',
    scene: 'studio',
    description:
      'Professional headshots and personal portraits that capture personality, presence, and professional identity.',
    features: ['Corporate Headshots', 'Professional Portraits', 'Personal Branding', 'Executive Portraits'],
    imageCount: 8,
  },
  {
    title: 'Event',
    imageFolder: 'event',
    scene: 'flash',
    description:
      'Event coverage focused on atmosphere, people, movement, and the moments that define the occasion.',
    features: ['Weddings & Ceremonies', 'Corporate Events', 'Birthday Parties', 'Concerts & Performances'],
    imageCount: 6,
  },
  {
    title: 'Landscape',
    imageFolder: 'landscape',
    scene: 'tripod',
    description:
      'Natural landscapes, environments, and places photographed with an emphasis on atmosphere and scale.',
    features: ['Mountain & Nature', 'Coastal & Ocean', 'Urban & Architecture', 'Sunset & Golden Hour'],
    imageCount: 6,
  },
  {
    title: 'Product',
    imageFolder: 'product',
    scene: 'turntable',
    description:
      'Product photography designed to give objects clarity, context, and visual presence across digital and print.',
    features: ['E-commerce Products', 'Food & Beverage', 'Fashion & Apparel', 'Lifestyle Products'],
    imageCount: 6,
  },
  {
    title: 'Architecture',
    imageFolder: 'architecture',
    scene: 'tower',
    description:
      'Architectural photography that studies structure, materials, spatial relationships, and design.',
    features: ['Interior Design', 'Exterior Shots', 'Real Estate', 'Construction Progress'],
    imageCount: 6,
  },
  {
    title: 'Commercial',
    imageFolder: 'commercial',
    scene: 'camera',
    description:
      'Commercial photography for campaigns, advertising, marketing content, and brand storytelling.',
    features: ['Brand Campaigns', 'Advertising', 'Social Media Content', 'Print Media'],
    imageCount: 6,
  },
  {
    title: 'Creative Projects',
    imageFolder: 'creative-projects',
    scene: 'prism',
    description:
      'Conceptual and experimental photography developed around visual ideas, art direction, and creative exploration.',
    features: ['Conceptual Projects', 'Art Direction', 'Creative Retouching', 'Experimental Projects'],
    imageCount: 6,
  },
  {
    title: 'Photo Editing',
    imageFolder: 'photo-editing',
    scene: 'prism',
    description:
      'Professional editing and retouching that refines imagery while preserving the character of the original photograph.',
    features: ['Color Correction', 'Retouching & Restoration', 'Background Removal', 'Professional Printing'],
    imageCount: 6,
  },
  {
    title: 'Photo Sessions',
    imageFolder: 'photo-sessions',
    scene: 'studio',
    description:
      'Personalized sessions built around the subject, location, mood, and visual direction of the project.',
    features: ['Individual Sessions', 'Family & Group', 'Couples & Engagement', 'Custom Themes'],
    imageCount: 6,
  },
];

const FEATURED_WORK = {
  title: 'Featured Work',
  imageFolder: 'featured-work',
  heading: 'A visual selection.',
  scene: 'prints',
  description:
    'The studio portfolio is ready for your photography. Supplied images will appear here by discipline.',
  features: ['Landscapes', 'Portraits', 'Street Stories', 'Celebrations'],
  imageCount: 6,
};

function Discipline({ item, index, total }) {
  const no = String(index).padStart(2, '0');
  const images = PHOTO_STUDIO_IMAGES[item.imageFolder] ?? [];
  const frameCount = images.length || item.imageCount;

  return (
    <article className="ps-disc" data-scene={item.scene} aria-labelledby={`disc-${no}`}>
      <div className="ps-disc-head">
        <span className="ps-disc-no">{no} / {String(total).padStart(2, '0')}</span>
        <h2 id={`disc-${no}`}>{item.heading || item.title}</h2>
      </div>

      <div className="ps-disc-body">
        <p>{item.description}</p>
        <ul className="ps-disc-features">
          {item.features.map((feature, i) => (
            <li key={feature}>
              <small>{String(i + 1).padStart(2, '0')}</small>
              {feature}
            </li>
          ))}
        </ul>
      </div>

      <div className="ps-strip" role="list" aria-label={`${item.title} frames`}>
        {Array.from({ length: frameCount }, (_, i) => {
          const label = `${item.title} · ${String(i + 1).padStart(2, '0')}`;
          return (
            <div key={images[i] ?? label} className="ps-frame" role="listitem" aria-label={label}>
              {images[i] ? (
                <img
                  src={`${import.meta.env.BASE_URL}${images[i]}`}
                  alt={label}
                  loading="lazy"
                  decoding="async"
                />
              ) : (
                <span className="photo-studio-image-placeholder" aria-hidden="true">
                  <span className="photo-studio-placeholder-mark">A</span>
                  <span>Image to be supplied</span>
                </span>
              )}
              <span className="ps-frame-no">{String(i + 1).padStart(2, '0')}</span>
              <span className="ps-frame-cap">{label}</span>
            </div>
          );
        })}
      </div>
    </article>
  );
}

export default function PhotoStudioServicesPage() {
  const scene = useScrollScene('camera');
  const rows = [FEATURED_WORK, ...PHOTO_STUDIO_SERVICES];

  return (
    <main className="photo-studio-page ps-scroll">
      <PhotoStudioScene scene={scene} />
      <Navbar />

      <section className="photo-studio-hero" data-scene="camera">
        <div className="photo-studio-container">
          <div className="photo-studio-hero-grid">
            <div className="photo-studio-hero-main">
              <p className="photo-studio-eyebrow">ALDEN Photo Studio</p>
              <h1>
                Photography
                <br />
                <span>with presence.</span>
              </h1>
            </div>

            <div className="photo-studio-hero-side">
              <span className="photo-studio-index">01 / 09</span>
              <p>Portraits, places, people, products, and moments — photographed with intention.</p>
            </div>
          </div>

          <div className="photo-studio-hero-line" />
        </div>
      </section>

      <section className="photo-studio-work" id="services">
        <div className="photo-studio-container">
          <div className="photo-studio-section-header">
            <div>
              <span className="photo-studio-section-number">01</span>
              <span className="photo-studio-section-label">Selected work</span>
            </div>
            <p>Scroll through the studio's photographic disciplines.</p>
          </div>

          <div className="ps-discs">
            {rows.map((item, i) => (
              <Discipline key={item.title} item={item} index={i} total={rows.length - 1} />
            ))}
          </div>

          <div className="photo-studio-bottom">
            <div className="photo-studio-bottom-note">
              <span>02</span>
              <p>Every frame is treated as part of the larger visual language.</p>
            </div>

            <div className="photo-studio-bottom-actions">
              <Link className="photo-studio-contact photo-studio-contact--primary" to="/studios/photo-studio/packages">
                <span>View packages &amp; pricing</span>
                <strong>↗</strong>
              </Link>
              <a
                className="photo-studio-contact"
                href={`mailto:${CONTACT_EMAIL}?subject=${encodeURIComponent('Photo Studio Booking')}`}
              >
                <span>Book a session</span>
                <strong>↗</strong>
              </a>
            </div>
          </div>
        </div>
      </section>

      <section className="photo-studio-statement" data-scene="camera">
        <div className="photo-studio-container">
          <span className="photo-studio-section-number">02</span>

          <h2>
            Good photographs
            <br />
            <span>make you look again.</span>
          </h2>

          <div className="photo-studio-statement-bottom">
            <p>
              From personal portraits to commercial work, ALDEN Photo Studio approaches each project
              with a balance of direction, observation, and technical precision.
            </p>

            <div className="photo-studio-pricing-preview">
              <span>Pricing starts at</span>
              <strong>$250 USD</strong>
              <Link to="/studios/photo-studio/packages" className="photo-studio-pricing-link">
                View all packages
                <strong>↗</strong>
              </Link>
            </div>

            <span>
              Kingston, Jamaica
              <br />
              Available beyond.
            </span>
          </div>
        </div>
      </section>

      <section className="photo-studio-pricing-standout">
        <div className="photo-studio-container">
          <div className="photo-studio-pricing-standout-inner">
            <span>Book a session today</span>
            <h2>
              Starting at
              <br />
              <strong>$250 USD</strong>
            </h2>
            <Link to="/studios/photo-studio/packages" className="photo-studio-pricing-cta">
              View packages
              <strong>↗</strong>
            </Link>
          </div>
        </div>
      </section>

      <Footer />
    </main>
  );
}