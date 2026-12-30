import React, { useState, useMemo } from 'react';
import type { Restaurant } from '../types/restaurant';
import { evaluatePlaceCompleteness } from '../config/launchArea';
import { ExternalLink, CheckCircle, AlertCircle, Phone, Clock, Utensils, MessageSquare } from 'lucide-react';

interface GapsViewProps {
  city: string;
  places: Restaurant[];
  onSelectRestaurant?: (restaurant: Restaurant) => void;
  onClaimRestaurant?: (restaurant: Restaurant) => void;
}

type GapFilter = 'all-gaps' | 'missing-hours' | 'missing-phone' | 'missing-cuisine' | 'missing-whatsapp';

export const GapsView: React.FC<GapsViewProps> = ({
  city,
  places,
  onSelectRestaurant,
  onClaimRestaurant,
}) => {
  const [filter, setFilter] = useState<GapFilter>('all-gaps');

  // Evaluate completeness for all places in this city
  const evaluatedPlaces = useMemo(() => {
    return places.map(p => evaluatePlaceCompleteness(p));
  }, [places]);

  const filtered = useMemo(() => {
    switch (filter) {
      case 'missing-hours':
        return evaluatedPlaces.filter(p => p.missingFields.includes('Opening Hours'));
      case 'missing-phone':
        return evaluatedPlaces.filter(p => p.missingFields.includes('Phone Number'));
      case 'missing-cuisine':
        return evaluatedPlaces.filter(p => p.missingFields.includes('Cuisine'));
      case 'missing-whatsapp':
        return evaluatedPlaces.filter(p => p.missingFields.includes('Order on WhatsApp'));
      case 'all-gaps':
      default:
        // Any place missing at least one field, sorted by least complete first
        return [...evaluatedPlaces]
          .filter(p => p.missingFields.length > 0)
          .sort((a, b) => a.completenessScore - b.completenessScore);
    }
  }, [evaluatedPlaces, filter]);

  // Builds official OpenStreetMap edit URL
  const getOsmEditUrl = (p: Restaurant) => {
    const lat = p.latitude;
    const lon = p.longitude;
    const osmId = p.osm_id || p.source_id;
    const osmType = p.osm_type || 'node';

    if (osmId) {
      const cleanId = String(osmId).replace(/^[a-z]+\//i, '');
      if (lat && lon) {
        return `https://www.openstreetmap.org/edit?${osmType}=${cleanId}#map=19/${lat}/${lon}`;
      }
      return `https://www.openstreetmap.org/edit?${osmType}=${cleanId}`;
    }
    if (lat && lon) {
      return `https://www.openstreetmap.org/edit#map=19/${lat}/${lon}`;
    }
    return `https://www.openstreetmap.org/search?query=${encodeURIComponent(`${p.name || p.restaurant_name} ${city} Nigeria`)}`;
  };

  const tabs: Array<{ id: GapFilter; label: string; count: number }> = [
    { id: 'all-gaps', label: 'All Gaps', count: evaluatedPlaces.filter(p => p.missingFields.length > 0).length },
    { id: 'missing-hours', label: 'Missing Hours', count: evaluatedPlaces.filter(p => p.missingFields.includes('Opening Hours')).length },
    { id: 'missing-phone', label: 'Missing Phone', count: evaluatedPlaces.filter(p => p.missingFields.includes('Phone Number')).length },
    { id: 'missing-cuisine', label: 'Missing Cuisine', count: evaluatedPlaces.filter(p => p.missingFields.includes('Cuisine')).length },
    { id: 'missing-whatsapp', label: 'Missing WhatsApp', count: evaluatedPlaces.filter(p => p.missingFields.includes('Order on WhatsApp')).length },
  ];

  return (
    <div
      className="card-enter"
      style={{
        background: 'var(--surface)',
        border: '1px solid var(--border)',
        borderRadius: 16,
        padding: 20,
        marginBottom: 16,
        boxShadow: 'var(--shadow-sm)',
      }}
    >
      <div style={{ marginBottom: 16 }}>
        <div
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: 6,
            padding: '3px 10px',
            borderRadius: 999,
            fontSize: 11,
            fontWeight: 700,
            background: 'rgba(255, 184, 77, 0.14)',
            color: 'var(--warn)',
            border: '1px solid rgba(255, 184, 77, 0.3)',
            textTransform: 'uppercase',
            letterSpacing: '0.05em',
            marginBottom: 6,
          }}
        >
          <AlertCircle size={13} />
          <span>Data Quality & Coverage Gaps</span>
        </div>
        <h2
          style={{
            margin: 0,
            fontFamily: "'Space Grotesk', system-ui, sans-serif",
            fontSize: 20,
            fontWeight: 700,
            color: 'var(--text)',
            letterSpacing: '-0.02em',
          }}
        >
          {city} Gaps Explorer
        </h2>
        <p style={{ margin: '4px 0 0', fontSize: 13, color: 'var(--text-muted)' }}>
          Real data from OpenStreetMap and community contributors. Help complete missing information below.
        </p>
      </div>

      {/* Filter Tabs */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 6, overflowX: 'auto', paddingBottom: 8, marginBottom: 14 }}>
        {tabs.map(tab => {
          const isActive = filter === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setFilter(tab.id)}
              className={`tm-pill${isActive ? ' is-active' : ''}`}
              style={{
                padding: '6px 12px',
                borderRadius: 999,
                fontSize: 12,
                fontWeight: isActive ? 600 : 500,
                whiteSpace: 'nowrap',
                display: 'inline-flex',
                alignItems: 'center',
                gap: 6,
                cursor: 'pointer',
                border: isActive ? '1px solid var(--accent)' : '1px solid var(--border)',
                background: isActive ? 'var(--accent)' : 'var(--surface-2)',
                color: isActive ? 'var(--accent-ink)' : 'var(--text-muted)',
              }}
            >
              <span>{tab.label}</span>
              <span
                className="tabular-nums"
                style={{
                  fontSize: 10.5,
                  padding: '1px 6px',
                  borderRadius: 999,
                  fontWeight: 700,
                  background: isActive ? 'rgba(0, 0, 0, 0.14)' : 'var(--surface)',
                  color: isActive ? 'var(--accent-ink)' : 'var(--text)',
                }}
              >
                {tab.count}
              </span>
            </button>
          );
        })}
      </div>

      {/* Listing Cards */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 10, maxHeight: 500, overflowY: 'auto', paddingRight: 4 }}>
        {filtered.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '32px 16px', color: 'var(--text-muted)', fontSize: 13 }}>
            <CheckCircle size={32} style={{ color: '#10b981', margin: '0 auto 8px', display: 'block' }} />
            No places with this gap found in {city}!
          </div>
        ) : (
          filtered.map(({ restaurant, missingFields, completenessScore }) => (
            <div
              key={restaurant.uid || restaurant.restaurant_id}
              className="tm-list-row"
              style={{
                border: '1px solid var(--border)',
                borderRadius: 12,
                padding: 14,
                background: 'var(--surface-2)',
                display: 'flex',
                flexWrap: 'wrap',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: 12,
              }}
            >
              <div
                style={{ cursor: 'pointer', flex: 1, minWidth: 200 }}
                onClick={() => onSelectRestaurant && onSelectRestaurant(restaurant)}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 4, flexWrap: 'wrap' }}>
                  <h4 style={{ margin: 0, fontWeight: 700, fontSize: 14, color: 'var(--text)', fontFamily: "'Space Grotesk', sans-serif" }}>
                    {restaurant.name || restaurant.restaurant_name}
                  </h4>
                  <span
                    style={{
                      fontSize: 11,
                      padding: '2px 8px',
                      borderRadius: 999,
                      fontWeight: 600,
                      background: 'var(--surface)',
                      color: 'var(--text-muted)',
                      border: '1px solid var(--border)',
                    }}
                  >
                    {completenessScore}/5 complete
                  </span>
                </div>
                <p style={{ margin: '0 0 8px', fontSize: 12, color: 'var(--text-muted)' }}>
                  {restaurant.locality ? `${restaurant.locality}, ` : ''}{restaurant.city}
                  {restaurant.address && restaurant.address !== restaurant.name ? ` · ${restaurant.address}` : ''}
                </p>

                {/* Missing badges */}
                <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 6 }}>
                  {missingFields.map(f => (
                    <span
                      key={f}
                      style={{
                        fontSize: 10.5,
                        fontWeight: 500,
                        padding: '2px 8px',
                        borderRadius: 6,
                        background: 'rgba(255, 184, 77, 0.12)',
                        color: 'var(--warn)',
                        border: '1px solid rgba(255, 184, 77, 0.28)',
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: 4,
                      }}
                    >
                      {f === 'Opening Hours' && <Clock size={10} />}
                      {f === 'Phone Number' && <Phone size={10} />}
                      {f === 'Cuisine' && <Utensils size={10} />}
                      {f === 'Order on WhatsApp' && <MessageSquare size={10} />}
                      Need {f}
                    </span>
                  ))}
                </div>
              </div>

              {/* Action buttons */}
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexShrink: 0 }}>
                <a
                  href={getOsmEditUrl(restaurant)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="tm-pill"
                  style={{
                    padding: '7px 12px',
                    borderRadius: 8,
                    border: '1px solid var(--border)',
                    background: 'var(--surface)',
                    color: 'var(--text)',
                    fontSize: 12,
                    fontWeight: 500,
                    textDecoration: 'none',
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 5,
                  }}
                  title="Open in OpenStreetMap editor"
                >
                  <ExternalLink size={12} />
                  <span>Edit on OSM</span>
                </a>

                {onClaimRestaurant && (
                  <button
                    type="button"
                    onClick={() => onClaimRestaurant(restaurant)}
                    className="tm-btn-primary"
                    style={{
                      padding: '7px 12px',
                      borderRadius: 8,
                      border: 'none',
                      background: 'var(--accent)',
                      color: 'var(--accent-ink)',
                      fontSize: 12,
                      fontWeight: 700,
                      cursor: 'pointer',
                    }}
                  >
                    Claim Place
                  </button>
                )}
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
};
