import { useCallback, useEffect, useState } from 'react';
import type { FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { apiRequest } from '../lib/api';
import { useAuth } from '../context/AuthContext';

interface Category {
  id: string;
  name: string;
}

interface FoodListing {
  id: string;
  title: string;
  description: string;
  quantityAvailable: number;
  quantityUnit: string;
  collectionDeadline: string;
  pickupArea: string;
  status: string;
  allergenInfoStatus: string;
  allergens: string[];
  donor: { name: string };
  category: { name: string };
  distanceKm?: number | null;
}

export default function BrowsePage() {
  const { user, accessToken } = useAuth();
  const [categories, setCategories] = useState<Category[]>([]);
  const [listings, setListings] = useState<FoodListing[]>([]);
  const [query, setQuery] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  const loadListings = useCallback(async (search: string, category: string) => {
    setLoading(true);
    setError('');
    try {
      const params = new URLSearchParams();
      if (search.trim()) params.set('q', search.trim());
      if (category) params.set('categoryId', category);
      params.set('page', '1');
      params.set('limit', '24');
      const result = await apiRequest<{ data: FoodListing[] }>(`/v1/food-listings?${params.toString()}`);
      setListings(result.data);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Could not load available food.');
    } finally {
      setLoading(false);
    }
  }, [query, categoryId]);

  useEffect(() => {
    apiRequest<Category[]>('/v1/categories').then(setCategories).catch(() => setCategories([]));
    void loadListings('', '');
  }, [loadListings]);

  async function search(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    await loadListings(query, categoryId);
  }

  async function reserve(listingId: string, quantity: number) {
    if (!accessToken) {
      setError('Sign in as a recipient to reserve food.');
      return;
    }
    try {
      await apiRequest('/v1/reservations', {
        method: 'POST',
        body: JSON.stringify({ listingId, quantity }),
      }, accessToken);
      await loadListings(query, categoryId);
      window.alert('Reservation confirmed. View your reservation for pickup details.');
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Could not reserve this listing.');
    }
  }

  return (
    <section className="content-page">
      <div className="page-heading">
        <div>
          <p className="eyebrow">Community food board</p>
          <h1>Find good food nearby.</h1>
          <p>Browse surplus shared by local donors. Check quantities, collection deadlines and allergen information before reserving.</p>
        </div>
      </div>
      <form className="search-bar" onSubmit={search}>
        <input aria-label="Search food" placeholder="Search food or description…" value={query} onChange={(event) => setQuery(event.target.value)} />
        <select aria-label="Filter by category" value={categoryId} onChange={(event) => setCategoryId(event.target.value)}>
          <option value="">All categories</option>
          {categories.map((category) => <option key={category.id} value={category.id}>{category.name}</option>)}
        </select>
        <button className="primary-button" type="submit">Search</button>
      </form>
      {error && <p className="form-error" role="alert">{error}</p>}
      {loading ? <p className="page-state">Finding available food…</p> : listings.length === 0 ? (
        <div className="empty-state"><h2>No listings found</h2><p>Try another search or check back later. New food is shared by the community.</p></div>
      ) : (
        <div className="listing-grid">
          {listings.map((listing) => <ListingCard key={listing.id} listing={listing} role={user?.role} onReserve={reserve} />)}
        </div>
      )}
    </section>
  );
}

function ListingCard({
  listing,
  role,
  onReserve,
}: {
  listing: FoodListing;
  role?: string;
  onReserve: (id: string, quantity: number) => Promise<void>;
}) {
  const [quantity, setQuantity] = useState(1);
  return (
    <article className="listing-card">
      <div className="listing-card-top">
        <span className="category-pill">{listing.category.name}</span>
        <span className="quantity-pill">{listing.quantityAvailable} {listing.quantityUnit} left</span>
      </div>
      <h2>{listing.title}</h2>
      <p>{listing.description}</p>
      <dl className="listing-meta">
        <div><dt>Shared by</dt><dd>{listing.donor.name}</dd></div>
        <div><dt>Pickup area</dt><dd>{listing.pickupArea}</dd></div>
        <div><dt>Collect by</dt><dd>{new Date(listing.collectionDeadline).toLocaleString()}</dd></div>
      </dl>
      <p className="allergen-note">
        Allergen information: {listing.allergenInfoStatus === 'DECLARED' ? listing.allergens.join(', ') : listing.allergenInfoStatus.toLowerCase().replace('_', ' ')}
      </p>
      {role === 'RECIPIENT' ? (
        <div className="reserve-row">
          <input aria-label={`Quantity for ${listing.title}`} type="number" min={1} max={listing.quantityAvailable} value={quantity} onChange={(event) => setQuantity(Number(event.target.value))} />
          <button className="primary-button" disabled={quantity < 1 || quantity > listing.quantityAvailable} onClick={() => void onReserve(listing.id, quantity)}>Reserve</button>
        </div>
      ) : role === 'DONOR' ? (
        <p className="field-hint">Donor accounts cannot reserve food.</p>
      ) : (
        <Link className="secondary-link" to="/login">Sign in to reserve</Link>
      )}
    </article>
  );
}
