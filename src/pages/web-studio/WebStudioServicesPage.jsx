import { useEffect, useRef, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import Navbar from '@/components/home/Navbar';
import Footer from '@/components/home/Footer';
import {
  HERO_TITLE_WORDS,
  WEB_STUDIO_SERVICES,
  PROCESS_STEPS,
  WEB_PORTFOLIO_PROJECTS,
} from './webStudioData';
import './WebStudioServicesPage.css';

const REVEAL_STAGGER_MS = 85;

const padNumber = (number) => String(number).padStart(2, '0');

const isExternalLink = (href) => href.startsWith('http');

const CLIENT_PROJECTS = WEB_PORTFOLIO_PROJECTS.filter(
  (project) => project.filter !== 'ecosystem'
);

const ALDEN_VENTURE_PROJECTS = WEB_PORTFOLIO_PROJECTS.filter(
  (project) => project.filter === 'ecosystem'
);

/**
 * @typedef {{
 *   titleRef: React.RefObject<HTMLHeadingElement | null>;
 *   kickerRef: React.RefObject<HTMLParagraphElement | null>;
 *   copyRef: React.RefObject<HTMLDivElement | null>;
 * }} HeroIntroRefs
 */

/**
 * @param {HeroIntroRefs} props
 */
function useHeroIntro({ titleRef, kickerRef, copyRef }) {
  useEffect(() => {
    const letters =
      titleRef.current?.querySelectorAll('.web-services-letter') ?? [];

    letters.forEach((letter) => {
      letter.classList.add('is-visible');
    });

    kickerRef.current?.classList.add('is-visible');
    copyRef.current?.classList.add('is-visible');
  }, [titleRef, kickerRef, copyRef]);
}

/**
 * @param {React.RefObject<HTMLElement | null>} rootRef
 * @param {string | number | undefined} dependency
 */
function useScrollReveal(rootRef, dependency) {
  useEffect(() => {
    const root = rootRef.current;

    if (!root) return undefined;

    /** @type {ReturnType<typeof setTimeout>[]} */
    const timers = [];

    /**
     * @param {Element} element
     */
    const reveal = (element) => {
      if (element.classList.contains('is-queued')) return;

      element.classList.add('is-queued');

      const delay =
        Number(element.dataset.revealIndex || 0) * REVEAL_STAGGER_MS;

      timers.push(
        setTimeout(() => {
          element.classList.add('is-visible');
        }, delay)
      );
    };

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach(
          ({ target, isIntersecting, boundingClientRect }) => {
            if (isIntersecting || boundingClientRect.top < 0) {
              reveal(target);
              observer.unobserve(target);
            }
          }
        );
      },
      {
        threshold: 0.1,
        rootMargin: '0px 0px -50px 0px',
      }
    );

    root
      .querySelectorAll('.web-reveal:not(.is-visible)')
      .forEach((element) => observer.observe(element));

    return () => {
      timers.forEach(clearTimeout);
      observer.disconnect();

      root
        .querySelectorAll(
          '.web-reveal.is-queued:not(.is-visible)'
        )
        .forEach((element) => {
          element.classList.remove('is-queued');
        });
    };
  }, [rootRef, dependency]);
}

/**
 * @param {{
 *   project: {
 *     id: number;
 *     title: string;
 *     category: string;
 *     href: string;
 *     image: string;
 *     filter?: string;
 reloadDocument?: boolean;
 *   };
 * }} props
 */
function PortfolioPreview({ project }) {
  return (
    <span className="portfolio-card__media">
      <iframe
        src={project.href}
        title={`${project.title} live website preview`}
        loading="lazy"
        tabIndex={-1}
        aria-hidden="true"
      />

      <span className="portfolio-card__preview-badge">
        LIVE PREVIEW / {padNumber(project.id)}
      </span>
    </span>
  );
}

/**
 * @param {{
 *   project: {
 *     id: number;
 *     title: string;
 *     category: string;
 *     href: string;
 *     image: string;
 *     filter?: string;
 *     reloadDocument?: boolean;
 *   };
 *   revealIndex: number;
 *   mosaic?: boolean;
 * }} props
 */
function PortfolioCard({
  project,
  revealIndex,
  mosaic = false,
}) {
  const external = isExternalLink(project.href);

  const CardLink = external || project.reloadDocument ? 'a' : Link;

  const destinationProps = external
    ? {
        href: project.href,
        target: '_blank',
        rel: 'noopener noreferrer',
      }
    : project.reloadDocument
      ? {
          href: project.href,
        }
    : {
        to: project.href,
      };

  return (
    <CardLink
      {...destinationProps}
      className={`portfolio-card portfolio-card--live web-reveal${
        mosaic ? ' portfolio-card--mosaic' : ''
      }`}
      data-reveal-index={revealIndex}
      aria-label={`${external ? 'Open' : 'View'} ${project.title}${
        external ? ' in a new tab' : ''
      }`}
    >
      <PortfolioPreview project={project} />

      <span className="portfolio-card__body">
        <span className="portfolio-card__meta">
          {project.category}
        </span>

        <span className="portfolio-card__title">
          {project.title}
        </span>

        <span className="portfolio-card__link">
          {external ? 'Open Site' : 'View Project'}
          <span aria-hidden="true">→</span>
        </span>
      </span>
    </CardLink>
  );
}

/**
 * @param {{
 *   eyebrow: string;
 *   title: string;
 *   copy?: string;
 * }} props
 */
function SectionHeading({
  eyebrow,
  title,
  copy,
}) {
  return (
    <div
      className="web-services-editorial-heading web-reveal"
      data-reveal-index="0"
    >
      <span className="web-services-eyebrow">
        {eyebrow}
      </span>

      <h2 className="web-services-section-title">
        {title}
      </h2>

      {copy && (
        <p className="web-services-section-copy">
          {copy}
        </p>
      )}
    </div>
  );
}

export default function WebStudioServicesPage() {
  const { hash } = useLocation();

  const [activeService, setActiveService] = useState('all');

  const pageRef = useRef(null);
  const titleRef = useRef(null);
  const kickerRef = useRef(null);
  const copyRef = useRef(null);

  const filteredProjects = CLIENT_PROJECTS.filter(
    (project) =>
      activeService === 'all' ||
      project.services?.includes(activeService)
  );

  useHeroIntro({
    titleRef,
    kickerRef,
    copyRef,
  });

  useScrollReveal(pageRef, activeService);

  useEffect(() => {
    if (hash) {
      document
        .getElementById(hash.slice(1))
        ?.scrollIntoView({
          block: 'start',
        });
    }
  }, [hash]);

  return (
    <div
      ref={pageRef}
      className="web-studio-page min-h-screen"
    >
      <Navbar />

      {/* =====================================================
          HERO
      ====================================================== */}

      <section className="web-services-hero">
        <div className="web-services-hero-inner">

          <p
            className="web-services-kicker"
            ref={kickerRef}
          >
            Digital products &amp; platforms
          </p>

          <h1
            className="web-services-title"
            aria-label="Alden's Web Studio"
            ref={titleRef}
          >
            {HERO_TITLE_WORDS.map(
              ({ text, className }) => (
                <span
                  key={text}
                  className={`web-services-word ${className}`}
                >
                  {[...text].map(
                    (letter, index) => (
                      <span
                        key={`${letter}-${index}`}
                        className="web-services-letter"
                      >
                        {letter === ' '
                          ? '\u00a0'
                          : letter}
                      </span>
                    )
                  )}
                </span>
              )
            )}
          </h1>

          <div
            className="web-services-hero-copy"
            ref={copyRef}
          >
            <p>
              Digital experiences built to move
              ambitious businesses forward.
            </p>

            <div className="web-services-hero-actions">
              <a href="#portfolio">
                Explore selected work
                <span aria-hidden="true">
                  ↓
                </span>
              </a>
              <Link
                to="/studios/web-studio/packages"
                className="web-services-solid-link web-services-solid-link--primary"
              >
                View packages & pricing
                <span aria-hidden="true">
                  ↗
                </span>
              </Link>
            </div>
          </div>

          <div className="web-services-hero-meta">
            <span>ALDEN / WEB STUDIO</span>
            <span>INDEPENDENT STUDIO · JAMAICA</span>
          </div>

        </div>
      </section>

      {/* =====================================================
          SELECTED WORK
      ====================================================== */}

      <section
        id="portfolio"
        className="web-services-section web-services-portfolio-section"
      >
        <div className="web-services-wide-shell">

          <SectionHeading
            eyebrow="Selected Work"
            title="Built for real life."
            copy="Websites, platforms, and digital tools made to solve real problems."
          />

          <div
            className="portfolio-filter-row web-reveal"
            data-reveal-index="1"
            aria-label="Filter selected work by service"
          >
            {[
              { title: 'All services' },
              ...WEB_STUDIO_SERVICES,
            ].map(
              (service) => {
                const filter = service.title === 'All services' ? 'all' : service.title;
                return (
                <button
                  key={filter}
                  type="button"
                  onClick={() => setActiveService(filter)}
                  className={`portfolio-filter-button ${
                    activeService === filter
                      ? 'is-active'
                      : ''
                  }`}
                  aria-pressed={
                    activeService === filter
                  }
                >
                  {service.title}
                </button>
                );
              }
            )}
          </div>

          <div
            className="portfolio-card-grid portfolio-card-grid--mosaic"
            aria-label="Selected web projects"
          >
            {filteredProjects.map(
              (project, index) => (
                <PortfolioCard
                  key={project.id}
                  project={project}
                  revealIndex={index + 2}
                  mosaic
                />
              )
            )}
            {filteredProjects.length === 0 && (
              <p className="portfolio-empty-state">
                No selected work is tagged for this service yet.
              </p>
            )}
          </div>

        </div>
      </section>

      {/* =====================================================
          STUDIO STATEMENT
      ====================================================== */}

      <section className="studio-statement">
        <div className="web-services-wide-shell">

          <span className="studio-statement__eyebrow">
            The ALDEN approach
          </span>

          <h2 className="studio-statement__title">
            We build digital systems
            <span>that actually work.</span>
          </h2>

          <div className="studio-statement__footer">
            <p>
              Strategy, design, and engineering
              brought together to create useful
              digital experiences.
            </p>

            <div className="studio-pricing-preview">
              <span>Website builds start at</span>
              <strong>$900 USD</strong>
              <Link
                to="/studios/web-studio/packages"
                className="studio-pricing-link"
              >
                View all packages
                <span aria-hidden="true">↗</span>
              </Link>
            </div>

            <span className="studio-statement__mark">
              ALDEN / 01
            </span>
          </div>

        </div>
      </section>

      <section className="studio-pricing-standout">
        <div className="web-services-wide-shell">
          <div className="studio-pricing-standout-inner">
            <span>Start your project today</span>
            <h2>
              Website builds from
              <br />
              <strong>$900 USD</strong>
            </h2>
            <Link
              to="/studios/web-studio/packages"
              className="studio-pricing-cta"
            >
              View packages
              <span aria-hidden="true">↗</span>
            </Link>
          </div>
        </div>
      </section>

      {/* =====================================================
          SERVICES
      ====================================================== */}

      <section
        id="services"
        className="web-services-section web-services-grid-section"
      >
        <div className="web-services-wide-shell">

          <SectionHeading
            eyebrow="What We Do"
            title="Web services"
            copy="From first strategy to the systems that keep your business moving."
          />

          <div className="web-service-grid">
            {WEB_STUDIO_SERVICES.map(
              (service, index) => (
                <article
                  key={service.title}
                  className="web-service-card web-reveal"
                  data-reveal-index={index + 1}
                >
                  <span className="web-service-card__number">
                    {padNumber(index + 1)}
                  </span>

                  <h3 className="web-service-card__title">
                    {service.title}
                  </h3>

                  <p className="web-service-card__description">
                    {service.description}
                  </p>

                  <div className="web-service-card__features">
                    {service.features.map(
                      (feature) => (
                        <span key={feature}>
                          <span aria-hidden="true">
                            +
                          </span>
                          {feature}
                        </span>
                      )
                    )}
                  </div>

                  <a
                    className="web-service-card__link"
                    href="/contact"
                  >
                    Discuss this service
                    <span aria-hidden="true">
                      ↗
                    </span>
                  </a>
                </article>
              )
            )}
          </div>

        </div>
      </section>

      {/* =====================================================
          ALDEN VENTURES
      ====================================================== */}

      <section
        id="alden-builds"
        className="web-services-section web-services-builds-section"
      >
        <div className="web-services-wide-shell">

          <SectionHeading
            //eyebrow="ALDEN"
            title="Our Ventures"
            copy="Our own ventures are designed and developed from the ground up."
          />

          <div
            className="alden-builds-layout"
            aria-label="ALDEN venture projects"
          >
            <div className="alden-builds-index">
              <span>ALDEN / VENTURES</span>
              <span>
                {String(
                  ALDEN_VENTURE_PROJECTS.length
                ).padStart(2, '0')}{' '}
                PROJECTS
              </span>
            </div>

            <div className="portfolio-card-grid alden-builds-grid">
              {ALDEN_VENTURE_PROJECTS.map(
                (project, index) => (
                  <PortfolioCard
                    key={project.id}
                    project={project}
                    revealIndex={index + 1}
                  />
                )
              )}
            </div>
          </div>

        </div>
      </section>

      {/* =====================================================
          PROCESS
      ====================================================== */}

      <section className="web-services-section web-services-process-section">
        <div className="web-services-wide-shell">

          <SectionHeading
            eyebrow="Process"
            title="How we work"
          />

          <div className="process-track">
            {PROCESS_STEPS.map(
              (step, index) => (
                <article
                  key={step.title}
                  className="process-card web-reveal"
                  data-reveal-index={index + 1}
                >
                  <span className="process-card__number">
                    {padNumber(index + 1)}
                  </span>

                  <div className="process-card__content">
                    <h3>{step.title}</h3>

                    <p>
                      {step.description}
                    </p>
                  </div>
                </article>
              )
            )}
          </div>

        </div>
      </section>

      {/* =====================================================
          CTA
      ====================================================== */}

      <section className="web-services-section web-services-cta-section">
        <div className="web-services-wide-shell">

          <div
            className="web-services-cta web-reveal"
            data-reveal-index="0"
          >
            <span className="web-services-eyebrow">
              Start a Project
            </span>

            <h2 className="web-services-section-title">
              Let&apos;s build something
              that works.
            </h2>

            <div className="web-services-cta-footer">
              <p className="web-services-section-copy">
                Tell us what you are trying to
                make better. We will help you find
                the right next step.
              </p>

              <div className="web-services-actions">
                <Link
                  to="/studios/web-studio/packages"
                  className="web-services-solid-link"
                >
                  View packages
                  <span aria-hidden="true">
                    ↗
                  </span>
                </Link>

                <a
                  href="#portfolio"
                  className="web-services-pill-link"
                >
                  View Our Work
                </a>
              </div>
            </div>

          </div>

        </div>
      </section>

      <Footer showContactCta={false} />
    </div>
  );
}
