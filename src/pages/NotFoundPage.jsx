import { Link } from 'react-router-dom';
import Navbar from '@/components/home/Navbar';
import Footer from '@/components/home/Footer';
import './LegalPage.css';

export default function NotFoundPage() {
  return (
    <div className="legal-page">
      <Navbar />
      <main className="legal-page__main">
        <div className="legal-page__shell">
          <p className="legal-page__eyebrow">404 / Page not found</p>
          <h1>Wrong turn.</h1>
          <p className="legal-page__updated">The requested page does not exist.</p>
          <Link className="contact-form__submit" to="/">Return home <span>↗</span></Link>
        </div>
      </main>
      <Footer />
    </div>
  );
}
