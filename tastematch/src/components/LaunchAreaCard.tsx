import React, { useState } from 'react';
import type { Restaurant } from '../types/restaurant';
import {
  LAUNCH_AREA_CONFIG,
  computeAreaCompleteness,
  getLeastCompleteWorklist,
} from '../config/launchArea';

interface LaunchAreaCardProps {
  places: Restaurant[];
  onSelectRestaurant?: (restaurant: Restaurant) => void;
}

export const LaunchAreaCard: React.FC<LaunchAreaCardProps> = ({ places, onSelectRestaurant }) => {
  const [showWorklist, setShowWorklist] = useState(false);

  // Filter places to the launch area
  const areaTarget = (LAUNCH_AREA_CONFIG.neighbourhood || LAUNCH_AREA_CONFIG.city).toLowerCase();
  const areaPlaces = places.filter(p => {
    const locality = (p.locality || '').toLowerCase();
    const address = (p.address || '').toLowerCase();
    const name = (p.name || '').toLowerCase();
    const city = (p.city || '').toLowerCase();
    return locality.includes(areaTarget) || address.includes(areaTarget) || name.includes(areaTarget) || city === areaTarget;
  });

  if (areaPlaces.length === 0) {
    return null;
  }

  const metrics = computeAreaCompleteness(areaPlaces);
  const worklist = getLeastCompleteWorklist(areaPlaces, 20);

  const areaName = LAUNCH_AREA_CONFIG.neighbourhood
    ? `${LAUNCH_AREA_CONFIG.neighbourhood}, ${LAUNCH_AREA_CONFIG.city}`
    : LAUNCH_AREA_CONFIG.city;

  const breakdown = [
    { label: 'Cuisine', pct: metrics.pctWithCuisine, count: metrics.placesWithCuisine },
    { label: 'Hours', pct: metrics.pctWithHours, count: metrics.placesWithHours },
    { label: 'Phone', pct: metrics.pctWithPhone, count: metrics.placesWithPhone },
    { label: 'WhatsApp', pct: metrics.pctWithWhatsApp, count: metrics.placesWithWhatsApp },
    { label: 'Location', pct: metrics.pctWithLocation, count: metrics.placesWithLocation },
  ];

  return (
    <div
      className="card-enter"
      style={{
        background: 'var(--surface)',
        border: '1px solid var(--border)',
        borderRadius: 16,
        padding: 20,
        marginBottom: 8,
        boxShadow: 'var(--shadow-sm)',
        position: 'relative',
        overflow: 'hidden',
      }}
    >
      {/* Top lime hairline accent */}
      <div
        aria-hidden="true"
        style={{
          position: 'absolute',
          top: 0,
          left: 0,
          right: 0,
          height: 3,
          background: 'linear-gradient(90deg, var(--accent) 0%, #10b981 100%)',
        }}
      />

      <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 12, marginBottom: 14 }}>
        <div style={{ minWidth: 0, flex: 1 }}>
          <div
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 6,
              padding: '3px 10px',
              borderRadius: 999,
              fontSize: 11,
              fontWeight: 700,
              background: 'var(--accent-soft)',
              color: 'var(--accent-deep)',
              border: '1px solid rgba(200, 240, 60, 0.28)',
              textTransform: 'uppercase',
              letterSpacing: '0.05em',
              marginBottom: 6,
            }}
          >
            <span
              style={{
                width: 7,
                height: 7,
                borderRadius: '50%',
                background: 'var(--accent-deep)',
                boxShadow: '0 0 8px var(--accent-glow)',
              }}
            />
            Launch Area Focus
          </div>
          <h2
            style={{
              margin: 0,
              fontFamily: "'Space Grotesk', system-ui, sans-serif",
              fontSize: 19,
              fontWeight: 700,
              color: 'var(--text)',
              letterSpacing: '-0.02em',
            }}
          >
            {areaName}
          </h2>
          <p style={{ margin: '3px 0 0', fontSize: 13, color: 'var(--text-muted)', lineHeight: '19px' }}>
            One dense, complete neighbourhood beats a thin map. Help diners and owners by completing missing details.
          </p>
        </div>

        <div style={{ textAlign: 'right', flexShrink: 0 }}>
          <span
            className="tabular-nums"
            style={{
              fontFamily: "'Space Grotesk', system-ui, sans-serif",
              fontSize: 30,
              fontWeight: 700,
              color: 'var(--accent-deep)',
              lineHeight: 1,
            }}
          >
            {metrics.overallCompletenessPct}%
          </span>
          <span style={{ display: 'block', fontSize: 11, fontWeight: 500, color: 'var(--text-muted)', marginTop: 3 }}>
            Completeness
          </span>
        </div>
      </div>

      {/* Progress Bar */}
      <div
        style={{
          width: '100%',
          height: 8,
          borderRadius: 999,
          background: 'var(--surface-2)',
          border: '1px solid var(--border)',
          marginBottom: 14,
          overflow: 'hidden',
        }}
      >
        <div
          style={{
            height: '100%',
            width: `${metrics.overallCompletenessPct}%`,
            borderRadius: 999,
            background: 'linear-gradient(90deg, var(--accent) 0%, #10b981 100%)',
            transition: 'width 500ms var(--ease-spring)',
          }}
        />
      </div>

      {/* 5 Field Breakdown Grid */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(92px, 1fr))',
          gap: 8,
          marginBottom: 14,
          textAlign: 'center',
        }}
      >
        {breakdown.map(item => (
          <div
            key={item.label}
            style={{
              background: 'var(--surface-2)',
              border: '1px solid var(--border)',
              borderRadius: 10,
              padding: '8px 6px',
            }}
          >
            <span style={{ display: 'block', fontSize: 11, fontWeight: 500, color: 'var(--text-muted)' }}>
              {item.label}
            </span>
            <span
              className="tabular-nums"
              style={{
                display: 'block',
                fontFamily: "'Space Grotesk', system-ui, sans-serif",
                fontSize: 14,
                fontWeight: 700,
                color: 'var(--text)',
                marginTop: 2,
              }}
            >
              {item.pct}%
            </span>
            <span className="tabular-nums" style={{ display: 'block', fontSize: 10.5, color: 'var(--text-muted)' }}>
              {item.count}/{metrics.totalPlaces}
            </span>
          </div>
        ))}
      </div>

      {/* Toggle Worklist Button */}
      <button
        type="button"
        onClick={() => setShowWorklist(!showWorklist)}
        className="tm-pill"
        style={{
          width: '100%',
          padding: '9px 14px',
          borderRadius: 10,
          border: '1px solid var(--border)',
          background: showWorklist ? 'var(--accent-soft)' : 'var(--surface-2)',
          color: showWorklist ? 'var(--accent-deep)' : 'var(--text)',
          fontSize: 13,
          fontWeight: 600,
          cursor: 'pointer',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          gap: 8,
        }}
      >
        <span>{showWorklist ? 'Hide Completion Worklist' : 'Show 20 Least-Complete Places to Fix'}</span>
        <span
          className="tabular-nums"
          style={{
            background: 'var(--accent)',
            color: 'var(--accent-ink)',
            fontSize: 11,
            fontWeight: 700,
            padding: '1px 8px',
            borderRadius: 999,
          }}
        >
          {worklist.length}
        </span>
      </button>

      {/* 20 Least-Complete Places Worklist */}
      {showWorklist && (
        <div
          className="tm-panel-reveal"
          style={{ marginTop: 14, borderTop: '1px solid var(--border)', paddingTop: 14 }}
        >
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 10 }}>
            <h3 style={{ margin: 0, fontSize: 13, fontWeight: 700, color: 'var(--text)', fontFamily: "'Space Grotesk', sans-serif" }}>
              Priority Worklist ({worklist.length} places)
            </h3>
            <span style={{ fontSize: 11.5, color: 'var(--text-muted)' }}>Ranked by missing fields</span>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8, maxHeight: 360, overflowY: 'auto', paddingRight: 4 }}>
            {worklist.map(({ restaurant, missingFields, completenessScore }) => (
              <div
                key={restaurant.uid || restaurant.restaurant_id}
                onClick={() => onSelectRestaurant && onSelectRestaurant(restaurant)}
                className="tm-list-row"
                style={{
                  padding: '10px 12px',
                  borderRadius: 10,
                  border: '1px solid var(--border)',
                  background: 'var(--surface-2)',
                  cursor: 'pointer',
                  display: 'flex',
                  flexWrap: 'wrap',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: 8,
                }}
              >
                <div style={{ minWidth: 0 }}>
                  <h4 style={{ margin: 0, fontSize: 13.5, fontWeight: 600, color: 'var(--text)' }}>
                    {restaurant.name || restaurant.restaurant_name}
                  </h4>
                  <p style={{ margin: '2px 0 0', fontSize: 11.5, color: 'var(--text-muted)' }}>
                    {restaurant.locality || restaurant.address || 'Address not listed'}
                  </p>
                </div>
                <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 6 }}>
                  <span
                    style={{
                      fontSize: 11,
                      fontWeight: 600,
                      padding: '2px 8px',
                      borderRadius: 999,
                      background: 'rgba(255, 184, 77, 0.14)',
                      color: 'var(--warn)',
                      border: '1px solid rgba(255, 184, 77, 0.3)',
                    }}
                  >
                    {completenessScore}/5 complete
                  </span>
                  {missingFields.slice(0, 2).map(f => (
                    <span
                      key={f}
                      style={{
                        fontSize: 10.5,
                        padding: '2px 7px',
                        borderRadius: 6,
                        background: 'var(--surface)',
                        color: 'var(--text-muted)',
                        border: '1px solid var(--border)',
                      }}
                    >
                      Need {f}
                    </span>
                  ))}
                  {missingFields.length > 2 && (
                    <span style={{ fontSize: 10.5, color: 'var(--text-muted)' }}>
                      +{missingFields.length - 2} more
                    </span>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
