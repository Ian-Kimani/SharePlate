import { Link, Navigate, Route, Routes } from 'react-router-dom';
import ProtectedRoute from './components/ProtectedRoute';
import { useAuth } from './context/AuthContext';
import { LoginPage, RegisterPage } from './pages/AuthPages';
import BrowsePage from './pages/BrowsePage';
import DonorDashboardPage from './pages/DonorDashboardPage';
import RecipientDashboardPage from './pages/RecipientDashboardPage';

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
        <Link className="primary-link" to="/browse">Explore available food</Link>
        <Link className="secondary-link" to="/register">Join SharePlate</Link>
      </div>
      <div className="impact-strip">
        <div><strong>Share</strong><span>surplus food</span></div>
        <div><strong>Connect</strong><span>local communities</span></div>
        <div><strong>Reduce</strong><span>avoidable waste</span></div>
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
        Donors publish surplus food. Recipients discover available listings, reserve whole
        quantities, and coordinate collection with the donor.
      </p>
      <p>
        SharePlate supports SDG 2 (Zero Hunger), SDG 12 (Responsible Consumption and Production),
        and SDG 11 (Sustainable Cities and Communities).
      </p>
      <p className="notice">
        SharePlate coordinates discovery and collection; it does not certify food as safe or
        arrange delivery. Donors must provide clear allergen and collection information.
      </p>
      <Link className="secondary-link" to="/browse">Browse available food</Link>
    </section>
  );
}

function NotFoundPage() {
  return <section className="empty-state"><h1>Page not found</h1><Link to="/">Return home</Link></section>;
}

export default function App() {
  const { user, logout, isLoading } = useAuth();
  const dashboardPath = user?.role === 'DONOR' ? '/donor' : user?.role === 'RECIPIENT' ? '/recipient' : '/browse';

  return (
    <div className="app-shell">
      <header className="site-header">
        <Link className="brand" to="/" aria-label="SharePlate home">
          <span className="brand-mark" aria-hidden="true">S</span>
          <span>SharePlate</span>
        </Link>
        <nav aria-label="Main navigation">
          <Link to="/browse">Find food</Link>
          <Link to="/about">About</Link>
          {!isLoading && user && <Link to={dashboardPath}>Dashboard</Link>}
        </nav>
        <div className="header-account">
          {isLoading ? <span className="field-hint">Loading…</span> : user ? (
            <>
              <span className="account-name">{user.name}</span>
              <button className="text-button" onClick={logout}>Sign out</button>
            </>
          ) : (
            <>
              <Link className="text-button" to="/login">Sign in</Link>
              <Link className="small-primary-link" to="/register">Join</Link>
            </>
          )}
        </div>
      </header>
      <main>
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/about" element={<AboutPage />} />
          <Route path="/browse" element={<BrowsePage />} />
          <Route path="/login" element={user ? <Navigate to={dashboardPath} replace /> : <LoginPage />} />
          <Route path="/register" element={user ? <Navigate to={dashboardPath} replace /> : <RegisterPage />} />
          <Route element={<ProtectedRoute roles={['DONOR']} />}>
            <Route path="/donor" element={<DonorDashboardPage />} />
          </Route>
          <Route element={<ProtectedRoute roles={['RECIPIENT']} />}>
            <Route path="/recipient" element={<RecipientDashboardPage />} />
          </Route>
          <Route path="*" element={<NotFoundPage />} />
        </Routes>
      </main>
      <footer>
        <span>SharePlate</span>
        <span>Supporting SDG 2, SDG 11 and SDG 12</span>
      </footer>
    </div>
  );
}
