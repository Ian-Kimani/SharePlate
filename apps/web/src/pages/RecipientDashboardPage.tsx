import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { apiRequest } from '../lib/api';
import { useAuth } from '../context/AuthContext';

interface Reservation {
  id: string;
  quantity: number;
  status: string;
  reservationCode: string;
  reservedAt: string;
  listing: {
    title: string;
    quantityUnit: string;
    pickupArea: string;
    collectionDeadline: string;
    privatePickupInstructions: string;
    donor: { name: string };
  };
}

export default function RecipientDashboardPage() {
  const { accessToken, user } = useAuth();
  const [reservations, setReservations] = useState<Reservation[]>([]);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    const result = await apiRequest<Reservation[]>('/v1/reservations/mine', undefined, accessToken);
    setReservations(result);
  }, [accessToken]);

  useEffect(() => {
    load().catch((cause) => setError(cause instanceof Error ? cause.message : 'Could not load reservations.'));
  }, [load]);

  async function cancel(id: string) {
    setError('');
    try {
      await apiRequest(`/v1/reservations/${id}/cancel`, { method: 'PATCH' }, accessToken);
      await load();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Could not cancel reservation.');
    }
  }

  return (
    <section className="content-page">
      <div className="page-heading"><div><p className="eyebrow">Recipient workspace</p><h1>Your reservations.</h1><p>Welcome, {user?.name}. Keep track of what you have reserved and where to collect it.</p></div><Link className="primary-link" to="/browse">Find more food</Link></div>
      {error && <p className="form-error" role="alert">{error}</p>}
      {reservations.length === 0 ? <div className="empty-state"><h2>No reservations yet</h2><p>Explore food shared by your community and reserve what you can collect.</p><Link className="primary-link" to="/browse">Browse available food</Link></div> : (
        <div className="reservation-list">
          {reservations.map((reservation) => (
            <article className="reservation-card" key={reservation.id}>
              <div className="reservation-card-head"><div><span className="status-pill">{reservation.status.toLowerCase()}</span><h2>{reservation.listing.title}</h2></div><strong>{reservation.quantity} {reservation.listing.quantityUnit}</strong></div>
              <p>Shared by {reservation.listing.donor.name} · Pickup area: {reservation.listing.pickupArea}</p>
              <p>Collect by {new Date(reservation.listing.collectionDeadline).toLocaleString()}</p>
              {reservation.status === 'CONFIRMED' && <div className="pickup-instructions"><strong>Private pickup instructions</strong><p>{reservation.listing.privatePickupInstructions}</p></div>}
              <p className="field-hint">Reservation reference: {reservation.reservationCode}</p>
              {reservation.status === 'CONFIRMED' && <button className="small-button danger-button" onClick={() => void cancel(reservation.id)}>Cancel reservation</button>}
            </article>
          ))}
        </div>
      )}
    </section>
  );
}
