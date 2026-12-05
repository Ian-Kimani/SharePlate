import { useCallback, useEffect, useState } from 'react';
import type { FormEvent } from 'react';
import { apiRequest } from '../lib/api';
import { useAuth } from '../context/AuthContext';

interface Category { id: string; name: string; }
interface DonorListing {
  id: string;
  title: string;
  quantityAvailable: number;
  quantityUnit: string;
  status: string;
  collectionDeadline: string;
}

const tomorrow = () => new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString().slice(0, 16);

export default function DonorDashboardPage() {
  const { accessToken, user } = useAuth();
  const [categories, setCategories] = useState<Category[]>([]);
  const [listings, setListings] = useState<DonorListing[]>([]);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [quantity, setQuantity] = useState(1);
  const [unit, setUnit] = useState('portions');
  const [deadline, setDeadline] = useState(tomorrow);
  const [pickupArea, setPickupArea] = useState('');
  const [instructions, setInstructions] = useState('');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    if (!accessToken) return;
    const [categoryResult, listingResult] = await Promise.all([
      apiRequest<Category[]>('/v1/categories'),
      apiRequest<DonorListing[]>('/v1/food-listings/mine', undefined, accessToken),
    ]);
    setCategories(categoryResult);
    setListings(listingResult);
    if (!categoryId && categoryResult[0]) setCategoryId(categoryResult[0].id);
  }, [accessToken, categoryId]);

  useEffect(() => {
    load().catch((cause) => setError(cause instanceof Error ? cause.message : 'Could not load donor dashboard.'));
  }, [load]);

  async function createListing(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError('');
    setNotice('');
    try {
      await apiRequest('/v1/food-listings', {
        method: 'POST',
        body: JSON.stringify({
          title,
          description,
          categoryId,
          quantityAvailable: quantity,
          quantityUnit: unit,
          collectionDeadline: new Date(deadline).toISOString(),
          pickupArea,
          privatePickupInstructions: instructions,
          allergenInfoStatus: 'UNKNOWN',
        }),
      }, accessToken);
      setTitle('');
      setDescription('');
      setQuantity(1);
      setNotice('Your food listing is now available to the community.');
      await load();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Could not create listing.');
    } finally {
      setBusy(false);
    }
  }

  async function changeStatus(id: string, action: 'pause' | 'publish' | 'cancel') {
    setError('');
    setNotice('');
    try {
      if (action === 'cancel') {
        await apiRequest(`/v1/food-listings/${id}`, { method: 'DELETE' }, accessToken);
      } else {
        await apiRequest(`/v1/food-listings/${id}/${action}`, { method: 'POST' }, accessToken);
      }
      setNotice(`Listing ${action === 'cancel' ? 'cancelled' : action === 'pause' ? 'paused' : 'published'}.`);
      await load();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Could not update listing.');
    }
  }

  return (
    <section className="content-page">
      <div className="page-heading">
        <div><p className="eyebrow">Donor workspace</p><h1>Share your surplus.</h1><p>Welcome, {user?.name}. Create a listing and let your community know what is available.</p></div>
      </div>
      <div className="dashboard-layout">
        <form className="form-panel listing-form" onSubmit={createListing}>
          <h2>Create a food listing</h2>
          <label>Food title<input value={title} onChange={(event) => setTitle(event.target.value)} required minLength={2} maxLength={120} /></label>
          <label>Description<textarea value={description} onChange={(event) => setDescription(event.target.value)} required minLength={2} maxLength={2000} rows={3} /></label>
          <label>Category<select value={categoryId} onChange={(event) => setCategoryId(event.target.value)} required>{categories.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}</select></label>
          <div className="form-two-col">
            <label>Quantity<input type="number" min={1} step={1} value={quantity} onChange={(event) => setQuantity(Number(event.target.value))} required /></label>
            <label>Unit<input value={unit} onChange={(event) => setUnit(event.target.value)} required maxLength={40} placeholder="portions, bags…" /></label>
          </div>
          <label>Collect by<input type="datetime-local" value={deadline} onChange={(event) => setDeadline(event.target.value)} required /></label>
          <label>Approximate pickup area<input value={pickupArea} onChange={(event) => setPickupArea(event.target.value)} required maxLength={160} placeholder="e.g. Githurai, Nairobi" /></label>
          <label>Exact pickup instructions <span className="field-hint">Only confirmed recipients and you can see these.</span><textarea value={instructions} onChange={(event) => setInstructions(event.target.value)} required maxLength={1000} rows={2} /></label>
          {error && <p className="form-error" role="alert">{error}</p>}
          {notice && <p className="form-success" role="status">{notice}</p>}
          <button className="primary-button" type="submit" disabled={busy || !categoryId}>{busy ? 'Publishing…' : 'Publish listing'}</button>
        </form>
        <div className="owned-listings">
          <h2>Your listings</h2>
          {listings.length === 0 ? <p className="empty-note">You have not shared any food yet.</p> : listings.map((listing) => (
            <article className="owned-listing" key={listing.id}>
              <div><h3>{listing.title}</h3><p>{listing.quantityAvailable} {listing.quantityUnit} · Collect by {new Date(listing.collectionDeadline).toLocaleString()}</p><span className="status-pill">{listing.status.replace('_', ' ').toLowerCase()}</span></div>
              <div className="owned-actions">
                {listing.status === 'AVAILABLE' && <button className="small-button" onClick={() => void changeStatus(listing.id, 'pause')}>Pause</button>}
                {listing.status === 'PAUSED' && <button className="small-button" onClick={() => void changeStatus(listing.id, 'publish')}>Publish</button>}
                {['AVAILABLE', 'PAUSED'].includes(listing.status) && <button className="small-button danger-button" onClick={() => void changeStatus(listing.id, 'cancel')}>Cancel</button>}
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
