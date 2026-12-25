import { lazy, Suspense, useEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';

import Navbar from '../components/home/Navbar';
import Footer from '../components/home/Footer';

import './BuildPage.css';

const BuildScene = lazy(() => import('./BuildScene'));

const CONSTRUCTION_VIDEO =
  '/videos/14194634_3840_2160_30fps.mp4';

const CONSTRUCTION_SERVICES = [
  {
    number: '01',
    scene: 'frame',
    title: 'Steel Frame Homes',
    description:
      'One-bedroom steel-frame homes, with layouts available up to three bedrooms.',
    price: 'From J$12,000 / sq ft',
    size: '1–3 BR · 440 sq ft base',
    timeline: '3–4 months',
    features: [
      'Earthquake resistant',
      'Energy efficient',
      'Low maintenance',
      'Customizable designs',
    ],
    status: 'Coming Soon',
  },
  {
    number: '02',
    scene: 'container',
    title: 'Container Homes',
    description:
      'A compact 20-foot home with one bedroom, kitchen, and bath. Larger layouts are available.',
    price: 'From J$12,000 / sq ft',
    size: 'Studio–2 BR · 160 sq ft base',
    timeline: '2–3 months',
    features: [
      'Sustainable materials',
      'Quick construction',
      'Portable design',
      'Modern finishes',
    ],
    status: 'Coming Soon',
  },
  {
    number: '03',
    scene: 'plans',
    title: 'Blueprint Packages',
    description:
      'Build-ready plans with materials lists and a step-by-step construction guide.',
    price: '1.5% of build cost',
    size: 'Plans up to 1,000 sq ft',
    timeline: 'DIY',
    features: [
      'Detailed plans',
      'Material lists',
      'Construction guide',
      'Support consultation',
    ],
    status: 'Available',
  },
];

const WAITLIST_BENEFITS = [
  'Early-bird pricing discounts',
  'Priority access to first homes',
  'Exclusive design previews',
  'Regular construction updates',
  'Invitation to launch events',
];

const PROJECT_TIMELINE = [
  {
    scene: 'site',
    number: '01',
    title: 'Consultation',
    description:
      'Discuss your site, budget, lifestyle, and preferred home configuration.',
  },
  {
    scene: 'blueprint',
    number: '02',
    title: 'Design',
    description:
      'Develop the floor plan, finishes, materials, and overall direction.',
  },
  {
    scene: 'frame',
    number: '03',
    title: 'Planning',
    description:
      'Finalize specifications, costs, procurement, and construction planning.',
  },
  {
    scene: 'home',
    number: '04',
    title: 'Build',
    description:
      'Construction begins with progress tracked from foundation to completion.',
  },
];

const BUILD_PRINCIPLES = [
  {
    number: '01',
    title: 'Designed for real life',
    description: 'Thoughtful layouts make room for the routines, people, and plans that turn a house into a home.',
  },
  {
    number: '02',
    title: 'Practical by design',
    description: 'Engineering, materials, and construction planning work together from the first conversation.',
  },
  {
    number: '03',
    title: 'Clear from day one',
    description: 'Each project starts with a clear scope, a considered timeline, and decisions made with you.',
  },
];

const BUILD_FAQ = [
  {
    question: 'What can I enquire about now?',
    answer: 'You can register interest in steel frame homes, container homes, or the blueprint packages that are currently available.',
  },
  {
    question: 'When will the homes be available?',
    answer: 'Steel frame and container homes are marked as coming soon. Join the early access list for launch timing, designs, and pricing updates.',
  },
  {
    question: 'Can a home be tailored to my needs?',
    answer: 'Yes. The first conversation covers your site, budget, preferred layout, and timeline so the right starting point can be scoped.',
  },
  {
    question: 'What happens after I enquire?',
    answer: 'The process begins with a consultation, then moves through design, planning, and a build plan with clear next steps.',
  },
];

function createContactMailto(subject, data) {
  const body = [
    `Name: ${data.name || ''}`,
    `Email: ${data.email || ''}`,
    `Phone: ${data.phone || ''}`,
    `Home Type: ${data.homeType || ''}`,
    `Timeline: ${data.timeline || ''}`,
    '',
    'Message:',
    data.message || '',
  ].join('\n');

  return `mailto:hello@alden-one.vercel.app?subject=${encodeURIComponent(
    subject
  )}&body=${encodeURIComponent(body)}`;
}

function HomeTypeRow({ service }) {
  return (
    <li className="build-option" data-scene={service.scene} data-lit="off">
      <span className="build-option-fill" aria-hidden="true" />
      <div className="build-option-main">
        <span className={`home-type-status ${service.status === 'Available' ? 'is-available' : ''}`}>{service.status}</span>
        <h3>{service.title}</h3>
        <p className="home-type-description">{service.description}</p>
      </div>
      <dl className="build-option-specs">
        <div><dt>Price</dt><dd>{service.price}</dd></div>
        <div><dt>Size</dt><dd>{service.size}</dd></div>
        <div><dt>Timeline</dt><dd>{service.timeline}</dd></div>
      </dl>
      <ul className="build-option-features">
        {service.features.map((feature) => (
          <li key={feature}><span>+</span>{feature}</li>
        ))}
      </ul>
    </li>
  );
}

function ContainerImportCalculator() {
  const [factoryPrice, setFactoryPrice] = useState(5000);
  const [freight, setFreight] = useState(3650);
  const [dutyRate, setDutyRate] = useState(0);

  const cif = factoryPrice + freight;
  const duty = cif * (dutyRate / 100);
  const taxAllowance = cif * 0.21;
  const landedUsd = cif + duty + taxAllowance;
  const landedJmd = landedUsd * 159;

  const formatUsd = (value) => new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    maximumFractionDigits: 0,
  }).format(value);

  const formatJmd = (value) => `J$${new Intl.NumberFormat('en-US', {
    maximumFractionDigits: 0,
  }).format(value)}`;

  const updateNumber = (setter, max = Infinity) => (event) => {
    setter(Math.min(max, Math.max(0, Number(event.target.value) || 0)));
  };

  return (
    <div className="container-import-calculator">
      <div className="container-import-calculator__head">
        <span>Rough landed-cost calculator</span>
        <p>Planning estimate only. Confirm duty, fees, freight and the exact HS code with a licensed customs broker.</p>
      </div>

      <div className="container-import-calculator__fields">
        <label htmlFor="container-factory">
          Factory price (USD)
          <input
            id="container-factory"
            type="number"
            min="0"
            step="100"
            value={factoryPrice}
            onChange={updateNumber(setFactoryPrice)}
          />
        </label>
        <label htmlFor="container-freight">
          Sea freight (USD)
          <input
            id="container-freight"
            type="number"
            min="0"
            step="100"
            value={freight}
            onChange={updateNumber(setFreight)}
          />
        </label>
        <label htmlFor="container-duty">
          Duty rate (%)
          <input
            id="container-duty"
            type="number"
            min="0"
            max="100"
            step="0.5"
            value={dutyRate}
            onChange={updateNumber(setDutyRate, 100)}
          />
        </label>
      </div>

      <dl className="container-import-calculator__results" aria-live="polite">
        <div><dt>CIF shell</dt><dd>{formatUsd(cif)}</dd></div>
        <div><dt>Duty</dt><dd>{formatUsd(duty)}</dd></div>
        <div><dt>Tax and fee allowance (21%)</dt><dd>{formatUsd(taxAllowance)}</dd></div>
        <div className="is-total"><dt>Estimated landed shell</dt><dd>{formatUsd(landedUsd)}</dd></div>
        <div><dt>Approximate JMD</dt><dd>{formatJmd(landedJmd)}</dd></div>
      </dl>

      <p className="container-import-calculator__note">
        This excludes customs administration fees, inland haulage, foundation, utilities, fit-out, permits and installation. The 21% allowance is a planning figure, not a customs ruling.
      </p>
    </div>
  );
}

export default function BuildPage() {
  // the fixed 3D background follows the page: each section or row sets the scene as it passes the middle of the screen
  const [scene, setScene] = useState('site');
  const [lit, setLit] = useState(false);
  const pageRef = useRef(null);
  useEffect(() => {
    const root = pageRef.current;
    if (!root || !('IntersectionObserver' in window)) return undefined;
    const io = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        const d = entry.target.dataset;
        if (d.scene) setScene(d.scene);
        if (d.lit) setLit(d.lit === 'on');
      });
    }, { rootMargin: '-50% 0px -50% 0px' });
    root.querySelectorAll('[data-scene],[data-lit]').forEach((node) => io.observe(node));
    return () => io.disconnect();
  }, []);

  const [formData, setFormData] = useState({
    name: '',
    email: '',
    phone: '',
    homeType: '',
    timeline: '',
    message: '',
  });

  const handleChange = (event) => {
    const { name, value } = event.target;

    setFormData((previous) => ({
      ...previous,
      [name]: value,
    }));
  };

  const handleSubmit = (event) => {
    event.preventDefault();

    window.location.href = createContactMailto(
      'ALDEN Construction Waitlist',
      formData
    );
  };

  return (
    <div className="build-page" ref={pageRef}>
      <Suspense fallback={null}><BuildScene scene={scene} lit={lit} /></Suspense>
      <Navbar />

      {/* ================================================================ */}
      {/* HERO                                                             */}
      {/* ================================================================ */}

      <section className="build-hero" data-scene="site" data-lit="off">
        <div className="build-hero-video">
          <video
            className="build-hero-video-element"
            src={CONSTRUCTION_VIDEO}
            autoPlay
            muted
            loop
            playsInline
            preload="auto"
            disablePictureInPicture
            aria-hidden="true"
          />
        </div>

        <div className="build-hero-overlay" />
        <div className="build-hero-vignette" />

        <div className="build-hero-content">
          {/* <div className="build-hero-kicker">
            <span>ALDEN</span>
            <span>CONSTRUCTION</span>
          </div> */}

          <div className="build-hero-title">
            <h1>
              BUILD
              <br />
              <span>SOMETHING</span>
              <br />
              SOLID.
            </h1>
          </div>

          <div className="build-hero-bottom">
            <p>
              Thoughtful homes.
              <br />
              Built differently.
            </p>

            <div className="build-hero-scroll">
              <span>SCROLL TO EXPLORE</span>
              <i />
            </div>
          </div>

          <a className="build-hero-cta" href="#services">
            Explore home options <span aria-hidden="true">↘</span>
          </a>
        </div>
      </section>

      {/* ================================================================ */}
      {/* INTRO                                                            */}
      {/* ================================================================ */}

      <section className="build-section build-idea" data-scene="blueprint" data-lit="off">
        <div className="build-section-inner">
          <div className="section-index">01 / A DIFFERENT APPROACH</div>

          <div className="build-idea-layout">
            <h2>
              HOMES WITH
              <br />
              <span>PURPOSE.</span>
            </h2>

            <div className="build-idea-copy">
              <p className="large-copy">
                Building should feel considered from the first sketch to the final handover.
              </p>

              <p>
                ALDEN Construction brings practical engineering, thoughtful design, and modern building methods together to create functional, adaptable homes.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* PRINCIPLES */}
      <section className="build-section build-principles" data-scene="frame" data-lit="off">
        <div className="build-section-inner">
          <div className="section-index">02 / WHAT GUIDES THE WORK</div>
          <div className="build-principles-heading">
            <h2>BUILT AROUND<br /><span>WHAT MATTERS.</span></h2>
            <p>Good homes balance how they look with how they work, age, and support everyday life.</p>
          </div>
          <ul className="build-principles-list">
            {BUILD_PRINCIPLES.map((principle) => (
              <li className="build-principle" key={principle.number}>
                <h3>{principle.title}</h3>
                <p>{principle.description}</p>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* ================================================================ */}
      {/* HOME TYPES                                                       */}
      {/* ================================================================ */}

      <section className="build-section build-home-types">
        <div className="build-section-inner">
          <div className="section-index">03 / HOME OPTIONS</div>

          <div className="home-types-heading">
            <h2>
              CHOOSE YOUR
              <br />
              <span>STARTING POINT.</span>
            </h2>

            <p>
              From complete homes to
              independent build packages,
              choose the approach that fits
              your project.
            </p>
          </div>

          <ul id="services" className="build-options">
            {CONSTRUCTION_SERVICES.map((service) => (
              <HomeTypeRow key={service.number} service={service} />
            ))}
          </ul>

          <p className="home-types-pricing-note">
            Construction is quoted from J$12,000 per sq ft; final costs vary by layout,
            site, delivery, utilities, permits, and finishes. Blueprint pricing
            excludes site-specific engineering and approval fees.
          </p>
        </div>
      </section>

      {/* ================================================================ */}
      {/* IMPORT TO ORDER                                                  */}
      {/* ================================================================ */}

      <section className="build-section build-import" data-scene="container" data-lit="off">
        <div className="build-section-inner">
          <div className="section-index">04 / IMPORT TO ORDER</div>

          <div className="container-import-layout">
            <div className="container-import-copy">
              <h2>
                IMPORT
                <br />
                <span>TO ORDER.</span>
              </h2>
              <p>
                Drop shipping is not workable for container homes. The supplier ships a shell, while the customer still needs customs clearance, a permit, foundation, utilities, fit-out and installation.
              </p>
              <p>
                Alden Build can instead manage an import-to-order package from factory selection to on-site completion.
              </p>
            </div>

            <div className="container-import-details">
              <div className="container-import-platforms">
                <span>Supplier platforms</span>
                <ul>
                  <li><strong>Alibaba</strong> Best starting point, with the widest supplier range and Trade Assurance.</li>
                  <li><strong>Global Sources</strong> Good second opinion for specialised construction suppliers.</li>
                  <li><strong>Made-in-China</strong> Useful for construction and steel, but verify whether the seller is a factory or trading company.</li>
                </ul>
              </div>

              <div className="container-import-pilot">
                <span>Pilot before scale</span>
                <ol>
                  <li>Send the same written specification to five suppliers.</li>
                  <li>Audit the top two by live factory video and buyer references.</li>
                  <li>Order one pilot through Trade Assurance with milestone payments.</li>
                  <li>Inspect before production, during production and before shipment.</li>
                  <li>Confirm customs classification, BSJ assessment and the permit.</li>
                  <li>Take deposits for more units only after the pilot clears.</li>
                </ol>
              </div>
            </div>
          </div>

          <ContainerImportCalculator />
        </div>
      </section>

      {/* PROCESS                                                          */}
      <section className="build-section build-process">
        <div className="build-section-inner">
          <div className="section-index">05 / THE PROCESS</div>

          <div className="build-process-layout">
            <div className="build-process-heading">
              <h2>
                FROM IDEA
                <br />
                <span>TO HOME.</span>
              </h2>
            </div>

            <div className="process-list">
              {PROJECT_TIMELINE.map(
                (step, index) => (
                  <motion.article
                    key={step.number}
                    className="process-item"
                    data-scene={step.scene}
                    data-lit="off"
                    initial={{
                      opacity: 0,
                      y: 24,
                    }}
                    whileInView={{
                      opacity: 1,
                      y: 0,
                    }}
                    viewport={{
                      once: true,
                      amount: 0.35,
                    }}
                    transition={{
                      duration: 0.55,
                      delay: index * 0.06,
                    }}
                  >
                    <div className="process-number">
                      {step.number}
                    </div>

                    <div className="process-copy">
                      <h3>{step.title}</h3>

                      <p>
                        {step.description}
                      </p>
                    </div>

                    <div className="process-arrow">
                      ↗
                    </div>
                  </motion.article>
                )
              )}
            </div>
          </div>
        </div>
      </section>

      {/* FAQ */}
      <section id="faq" className="build-section build-faq" data-scene="home" data-lit="off">
        <div className="build-section-inner">
          <div className="section-index">06 / GOOD TO KNOW</div>
          <div className="build-faq-layout">
            <div>
              <h2>QUESTIONS<br /><span>BEFORE YOU BUILD.</span></h2>
              <p>Quick answers about ALDEN Construction and getting started.</p>
            </div>
            <div className="build-faq-list">
              {BUILD_FAQ.map((item, index) => (
                <details className="build-faq-item" key={item.question} open={index === 0}>
                  <summary>{item.question}<span aria-hidden="true">+</span></summary>
                  <p>{item.answer}</p>
                </details>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* ================================================================ */}
      {/* WAITLIST                                                         */}
      {/* ================================================================ */}

      <section
        id="waitlist"
        className="build-section build-waitlist"
        data-scene="home"
        data-lit="on"
      >
        <div className="build-section-inner">
          <div className="section-index">07 / EARLY ACCESS</div>

          <div className="waitlist-layout">
            <div className="waitlist-intro">
              <h2>
                BE FIRST
                <br />
                <span>IN LINE.</span>
              </h2>

              <p>
                Join the ALDEN Construction
                waitlist for early access to
                upcoming homes, pricing,
                designs, and project updates.
              </p>

              <ul>
                {WAITLIST_BENEFITS.map(
                  (benefit) => (
                    <li key={benefit}>
                      <span>+</span>
                      {benefit}
                    </li>
                  )
                )}
              </ul>
            </div>

            <form
              className="waitlist-form"
              onSubmit={handleSubmit}
            >
              <div className="form-field">
                <label htmlFor="name">
                  NAME
                </label>

                <input
                  id="name"
                  name="name"
                  type="text"
                  value={formData.name}
                  onChange={handleChange}
                  placeholder="Your name"
                  required
                />
              </div>

              <div className="form-field">
                <label htmlFor="email">
                  EMAIL
                </label>

                <input
                  id="email"
                  name="email"
                  type="email"
                  value={formData.email}
                  onChange={handleChange}
                  placeholder="you@example.com"
                  required
                />
              </div>

              <div className="form-field">
                <label htmlFor="phone">
                  PHONE
                </label>

                <input
                  id="phone"
                  name="phone"
                  type="tel"
                  value={formData.phone}
                  onChange={handleChange}
                  placeholder="+1"
                />
              </div>

              <div className="form-row">
                <div className="form-field">
                  <label htmlFor="homeType">
                    HOME TYPE
                  </label>

                  <select
                    id="homeType"
                    name="homeType"
                    value={formData.homeType}
                    onChange={handleChange}
                  >
                    <option value="">
                      Select one
                    </option>

                    <option value="Steel Frame Home">
                      Steel Frame Home
                    </option>

                    <option value="Container Home">
                      Container Home
                    </option>

                    <option value="Blueprint Package">
                      Blueprint Package
                    </option>
                  </select>
                </div>

                <div className="form-field">
                  <label htmlFor="timeline">
                    TIMELINE
                  </label>

                  <select
                    id="timeline"
                    name="timeline"
                    value={formData.timeline}
                    onChange={handleChange}
                  >
                    <option value="">
                      Select one
                    </option>

                    <option value="ASAP">
                      ASAP
                    </option>

                    <option value="3–6 months">
                      3–6 months
                    </option>

                    <option value="6–12 months">
                      6–12 months
                    </option>

                    <option value="12+ months">
                      12+ months
                    </option>
                  </select>
                </div>
              </div>

              <div className="form-field">
                <label htmlFor="message">
                  MESSAGE
                </label>

                <textarea
                  id="message"
                  name="message"
                  value={formData.message}
                  onChange={handleChange}
                  placeholder="Tell us a little about your project..."
                  rows="5"
                />
              </div>

              <button
                type="submit"
                className="waitlist-submit"
              >
                <span>JOIN THE WAITLIST</span>
                <span>↗</span>
              </button>
            </form>
          </div>
        </div>
      </section>

      {/* ================================================================ */}
      {/* CTA                                                              */}
      {/* ================================================================ */}

      <section className="build-cta">
        <div className="build-cta-inner">
          <div className="section-index">
            ALDEN CONSTRUCTION
          </div>

          <h2>
            LET'S BUILD
            <br />
            <span>SOMETHING REAL.</span>
          </h2>

          <a
            href="#waitlist"
            className="build-cta-button"
          >
            START A PROJECT
            <span>↗</span>
          </a>
        </div>
      </section>

      <Footer />
    </div>
  );
}