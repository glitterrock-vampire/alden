import Navbar from '@/components/home/Navbar';
import Footer from '@/components/home/Footer';
import './LegalPage.css';

const LEGAL_CONTENT = {
  privacy: {
    title: 'Privacy Policy',
    updated: '24 December 2026',
    sections: [
      ['Information we collect', 'When you submit a contact or booking request, we receive the name, email, phone number, project details, and other information you choose to provide. We also collect basic technical information needed to operate and secure this website.'],
      ['How we use information', 'We use submitted information to respond to inquiries, prepare estimates, arrange services, prevent spam, maintain records, and improve the website. We do not sell personal information.'],
      ['Sharing', 'We may share information with service providers that help us host, analyze, monitor, process payments, or communicate. Those providers may use the information only to perform services for ALDEN.'],
      ['Retention', 'We retain inquiry and booking records only as long as reasonably needed for business, legal, accounting, and dispute-resolution purposes.'],
      ['Your choices', 'You may ask to review, correct, or delete personal information by emailing aldenwebstudios@gmail.com. Some records may need to be retained where the law requires it.'],
      ['Security', 'We use reasonable safeguards, but no internet transmission or storage system can be guaranteed secure. Do not submit payment details through this website.'],
    ],
  },
  terms: {
    title: 'Terms',
    updated: '24 December 2026',
    sections: [
      ['Website use', 'You may use this website for lawful information and inquiry purposes. Do not interfere with the site, attempt unauthorized access, scrape it, or use it to transmit harmful or misleading content.'],
      ['Quotes and services', 'Prices shown on this website are planning estimates or “from” prices unless a written quote says otherwise. Final scope, taxes, permits, delivery, travel, and third-party fees may change the final price.'],
      ['Bookings and deposits', 'A project is not confirmed until scope, schedule, payment terms, and a written agreement are accepted. Deposits are non-refundable unless the written agreement says otherwise.'],
      ['Third-party services', 'This website may link to payment, analytics, hosting, social, or other third-party services. Those services have their own terms and privacy practices.'],
      ['Liability', 'To the maximum extent allowed by law, ALDEN is not liable for indirect or consequential losses arising from use of this website. Nothing in these terms limits rights that cannot legally be excluded.'],
      ['Contact', 'Questions about these terms can be sent to aldenwebstudios@gmail.com.'],
    ],
  },
};

export default function LegalPage({ type }) {
  const content = LEGAL_CONTENT[type];
  return (
    <div className="legal-page">
      <Navbar />
      <main className="legal-page__main">
        <div className="legal-page__shell">
          <p className="legal-page__eyebrow">ALDEN / Legal</p>
          <h1>{content.title}</h1>
          <p className="legal-page__updated">Updated {content.updated}</p>
          {content.sections.map(([heading, copy]) => (
            <section key={heading}>
              <h2>{heading}</h2>
              <p>{copy}</p>
            </section>
          ))}
        </div>
      </main>
      <Footer />
    </div>
  );
}
