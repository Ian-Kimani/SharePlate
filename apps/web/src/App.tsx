import { Link, Route, Routes } from 'react-router-dom';

function HomePage() {
  return (
    <section className="hero" aria-labelledby="home-title">
      <p className="eyebrow">A little less waste. A little more care.</p>
      <h1 id="home-title">Good food deserves to be shared.</h1>
      <p className="hero-copy">
        SharePlate connects people and organizations with surplus food to nearby communities that
        can use it.
      </p>
      <div className="hero-actions">
        <Link className="primary-link" to="/about">
          How SharePlate works
        </Link>
        <a className="secondary-link" href="https://sdgs.un.org/goals/goal12">
          Why reducing food waste matters
        </a>
      </div>
    </section>
  );
}

function AboutPage() {
  return (
    <section className="content-panel" aria-labelledby="about-title">
      <p className="eyebrow">Our purpose</p>
      <h1 id="about-title">Share surplus. Reduce waste. Feed communities.</h1>
      <p>
        Donors will be able to publish available surplus food. Recipients will be able to discover
        nearby listings, reserve available quantities, and coordinate collection.
      </p>
      <p className="notice">
        SharePlate is being developed. Food safety remains the responsibility of donors and
        recipients, and the platform does not certify food or arrange delivery.
      </p>
      <Link className="secondary-link" to="/">
        Back to home
      </Link>
    </section>
  );
}

export default function App() {
  return (
    <div className="app-shell">
      <header className="site-header">
        <Link className="brand" to="/" aria-label="SharePlate home">
          <span className="brand-mark" aria-hidden="true">S</span>
          <span>SharePlate</span>
        </Link>
        <nav aria-label="Main navigation">
          <Link to="/">Home</Link>
          <Link to="/about">About</Link>
        </nav>
      </header>
      <main>
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/about" element={<AboutPage />} />
          <Route path="*" element={<HomePage />} />
        </Routes>
      </main>
      <footer>
        <span>SharePlate</span>
        <span>Supporting SDG 2 and SDG 12</span>
      </footer>
    </div>
  );
}
