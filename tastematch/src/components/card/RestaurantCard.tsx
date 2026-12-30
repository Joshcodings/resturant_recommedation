import {
  Heart,
  Utensils,
  Bike,
  Sparkles,
  GitCompare,
  Share2,
  MapPin,
  Target,
  Search,
  Banknote,
  CreditCard,
  Smartphone,
  Snowflake,
  Wind,
  Zap,
  AlertTriangle,
  ExternalLink,
} from 'lucide-react';
import CuisineIcon from '@/components/common/CuisineIcon';
import { formatVotes, isFewVotes } from '@/lib/formatters';
import { useShortlist } from '@/context/ShortlistContext';
import { useCurrency } from '@/context/CurrencyContext';
import { PRICE_TIERS } from '@/lib/currency';
import type { ScoredRestaurant } from '@/types/recommendation';

function RatingBar({ value }: { value: number }) {
  return (
    <div className="rating-bar-track" style={{ width: '100%', marginTop: 4 }}>
      <div className="rating-bar-fill" style={{ width: `${(value / 5) * 100}%` }} />
    </div>
  );
}

// ─── Restaurant Card ──────────────────────────────────────────────────────────

interface Props {
  r: ScoredRestaurant;
  isHovered: boolean;
  isActive: boolean;  // drawer open
  onHover: () => void;
  onHoverEnd: () => void;
  onOpen: () => void;
  onSimilar: () => void;
  onFoodRun?: () => void;
  delay?: number;     // stagger delay in ms
  distanceFromLandmark?: { landmarkName: string; distanceKm: number };
}

export default function RestaurantCard({
  r,
  isHovered,
  isActive,
  onHover,
  onHoverEnd,
  onOpen,
  onSimilar,
  onFoodRun,
  delay = 0,
  distanceFromLandmark,
}: Props) {
  const {
    addToShortlist,
    removeFromShortlist,
    isInShortlist,
    addToCompare,
    removeFromCompare,
    isInCompare,
  } = useShortlist();
  const { formatDual } = useCurrency();

  const saved = isInShortlist(r.uid);
  const compared = isInCompare(r.uid);

  const chips = r.cuisineList.slice(0, 3);
  const extra = r.cuisineList.length - 3;
  const rankStr = String(r.rank).padStart(2, '0');

  const borderColor = isActive ? 'var(--accent)' : isHovered ? 'var(--border-hover)' : 'var(--border)';

  const tier = r.hasPrice && r.price_range ? PRICE_TIERS[r.price_range as 1 | 2 | 3 | 4] : null;
  const costInfo = formatDual(r.average_cost_for_two, r.currency);

  const tierTooltip = tier ? `${tier.name}: ${costInfo.display} for two in ${r.country}${
    costInfo.listed ? ` (${costInfo.listed})` : ''
  }` : 'Price unavailable';

  return (
    <article
      className="card-enter tm-card"
      style={{
        background: 'var(--surface)',
        border: `1px solid ${borderColor}`,
        borderRadius: 16,
        padding: 22,
        display: 'flex',
        flexDirection: 'column',
        gap: 14,
        cursor: 'pointer',
        transform: isHovered ? 'translateY(-3px)' : undefined,
        boxShadow: isActive ? '0 0 0 2px var(--accent-glow), var(--shadow-md)' : isHovered ? 'var(--shadow-md)' : 'var(--shadow-sm)',
        animationDelay: `${delay}ms`,
      }}
      onMouseEnter={onHover}
      onMouseLeave={onHoverEnd}
      onClick={onOpen}
      role="button"
      tabIndex={0}
      onKeyDown={e => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onOpen();
        }
      }}
      aria-label={`${r.restaurant_name} — press Enter to view details`}
    >
      {/* Row 1: emoji tile + rank + heart */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
        <div
          style={{
            width: 42,
            height: 42,
            background: 'var(--surface-2)',
            border: '1px solid var(--border)',
            borderRadius: 12,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            flexShrink: 0,
          }}
          aria-hidden="true"
        >
          <CuisineIcon cuisineList={r.cuisineList} size={20} color="var(--accent-deep)" />
        </div>
        <div style={{ flex: 1 }} />
        {(r.isLocalCommunity || r.uid?.startsWith('local:')) && (
          <span
            style={{
              padding: '2px 8px',
              borderRadius: 4,
              fontSize: 10,
              fontWeight: 700,
              background: 'rgba(16, 185, 129, 0.15)',
              border: '1px solid #10b981',
              color: '#10b981',
              fontFamily: 'Inter, sans-serif',
              marginRight: 8,
            }}
            title="Locally added by you — stored in browser"
          >
            Added by you (local)
          </span>
        )}
        {r.data_source === 'OpenStreetMap' && !r.isLocalCommunity && !r.uid?.startsWith('local:') && (
          <span
            style={{
              padding: '2px 6px',
              borderRadius: 4,
              fontSize: 10,
              fontWeight: 600,
              background: 'var(--surface-2)',
              border: '1px solid var(--border)',
              color: 'var(--text-muted)',
              fontFamily: 'Inter, sans-serif',
              marginRight: 8,
            }}
            title="Data from OpenStreetMap"
          >
            OSM
          </span>
        )}
        <span
          style={{
            fontFamily: "'Space Grotesk', system-ui, sans-serif",
            fontSize: 14,
            fontWeight: 500,
            color: 'var(--text-muted)',
            fontVariantNumeric: 'tabular-nums',
          }}
        >
          {rankStr}
        </span>
        <button
          aria-label={saved ? 'Remove from shortlist' : 'Save to shortlist'}
          title={saved ? 'Remove from shortlist' : 'Save to shortlist'}
          onClick={e => {
            e.stopPropagation();
            if (saved) {
              removeFromShortlist(r.uid);
            } else {
              addToShortlist(r);
            }
          }}
          style={{
            width: 32,
            height: 32,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            background: 'transparent',
            border: 'none',
            color: saved ? 'var(--accent-deep)' : 'var(--text-muted)',
            cursor: 'pointer',
            borderRadius: 6,
            flexShrink: 0,
          }}
        >
          <Heart size={16} strokeWidth={1.5} fill={saved ? 'var(--accent)' : 'none'} />
        </button>
      </div>

      {/* Name + locality */}
      <div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
          <h3
            style={{
              margin: 0,
              fontFamily: "'Space Grotesk', system-ui, sans-serif",
              fontSize: 20,
              fontWeight: 600,
              lineHeight: '28px',
              color: 'var(--text)',
            }}
          >
            {r.restaurant_name}
          </h3>
          {r.matchReason && (
            <span
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 4,
                padding: '2px 8px',
                borderRadius: 999,
                background: 'rgba(200, 240, 60, 0.15)',
                color: 'var(--accent-deep)',
                fontSize: 11,
                fontWeight: 600,
                border: '1px solid var(--accent)',
              }}
            >
              {r.matchReason.startsWith('cuisine tag') ? <Target size={11} className="inline mr-1" /> : <Search size={11} className="inline mr-1" />}
              <span>{r.matchReason}</span>
            </span>
          )}
        </div>
        <p
          style={{
            margin: '2px 0 0',
            fontSize: 14,
            color: 'var(--text-muted)',
            fontFamily: 'Inter, system-ui, sans-serif',
          }}
        >
          {r.locality || r.city} {r.locality ? `· ${r.city}` : ''}
        </p>
        {distanceFromLandmark && (
          <div style={{ marginTop: 4 }}>
            <span
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 4,
                padding: '2px 8px',
                borderRadius: 999,
                background: 'rgba(59, 130, 246, 0.1)',
                color: 'rgb(37, 99, 235)',
                fontSize: 12,
                fontWeight: 500,
                border: '1px solid rgba(59, 130, 246, 0.3)',
              }}
            >
              <MapPin size={12} />
              <span>{distanceFromLandmark.distanceKm < 1 ? `${Math.round(distanceFromLandmark.distanceKm * 1000)}m` : `${distanceFromLandmark.distanceKm.toFixed(1)} km`} from {distanceFromLandmark.landmarkName}</span>
            </span>
          </div>
        )}
      </div>

      {/* Cuisine chips */}
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
        {chips.map(c => (
          <span
            key={c}
            style={{
              height: 24,
              padding: '0 8px',
              display: 'inline-flex',
              alignItems: 'center',
              border: '1px solid var(--border)',
              borderRadius: 999,
              fontSize: 12,
              color: 'var(--text-muted)',
              fontFamily: 'Inter, system-ui, sans-serif',
            }}
          >
            {c}
          </span>
        ))}
        {extra > 0 && (
          <span
            style={{
              height: 24,
              padding: '0 8px',
              display: 'inline-flex',
              alignItems: 'center',
              border: '1px solid var(--border)',
              borderRadius: 999,
              fontSize: 12,
              color: 'var(--text-muted)',
              fontFamily: 'Inter, system-ui, sans-serif',
            }}
          >
            +{extra}
          </span>
        )}
      </div>

      {/* Stat row: Rating, Votes, Cost for two */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 8 }}>
        {/* Rating */}
        <div style={{ minWidth: 0 }}>
          <div
            className="count-up"
            style={{
              fontFamily: "'Space Grotesk', system-ui, sans-serif",
              fontSize: r.hasRating ? 28 : 16,
              fontWeight: 600,
              lineHeight: r.hasRating ? '34px' : '34px',
              color: r.hasRating ? 'var(--text)' : 'var(--text-muted)',
              fontVariantNumeric: 'tabular-nums',
            }}
          >
            {r.hasRating ? r.aggregate_rating!.toFixed(1) : 'Unrated'}
          </div>
          {r.hasRating && <RatingBar value={r.aggregate_rating!} />}
        </div>

        {/* Votes */}
        <div style={{ paddingTop: 6, minWidth: 0 }}>
          {r.hasRating && (
            <>
              <div
                style={{
                  fontSize: 14,
                  color: 'var(--text-muted)',
                  fontFamily: 'Inter, system-ui, sans-serif',
                  fontVariantNumeric: 'tabular-nums',
                  whiteSpace: 'nowrap',
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                }}
              >
                {formatVotes(r.votes)} votes
              </div>
              {isFewVotes(r.votes) && (
                <span
                  style={{
                    display: 'inline-block',
                    marginTop: 2,
                    padding: '0 6px',
                    height: 18,
                    lineHeight: '18px',
                    border: '1px solid var(--border)',
                    borderRadius: 999,
                    fontSize: 10,
                    color: 'var(--text-muted)',
                    fontFamily: 'Inter, system-ui, sans-serif',
                  }}
                >
                  few votes
                </span>
              )}
            </>
          )}
        </div>

        {/* Cost cell (Requirement 7) */}
        <div style={{ paddingTop: 4, minWidth: 0 }}>
          <div
            style={{
              fontFamily: 'Inter, system-ui, sans-serif',
              fontSize: 16,
              fontWeight: 600,
              color: 'var(--text)',
              fontVariantNumeric: 'tabular-nums',
              lineHeight: '20px',
            }}
            title={costInfo.isConverted ? `Converted at live indicative exchange rate` : undefined}
          >
            {costInfo.display === 'n/a' ? 'Cost unlisted' : `${costInfo.display} for two`}
          </div>
          {costInfo.listed ? (
            <div
              style={{
                fontSize: 12,
                color: 'var(--text-muted)',
                fontFamily: 'Inter, system-ui, sans-serif',
                marginTop: 2,
              }}
            >
              {costInfo.listed}
            </div>
          ) : costInfo.display !== 'n/a' ? (
            <div
              style={{
                fontSize: 11,
                color: 'var(--text-muted)',
                fontFamily: 'Inter, system-ui, sans-serif',
                marginTop: 2,
              }}
            >
              listed cost
            </div>
          ) : null}
        </div>
      </div>

      {/* Price Tier Chip (Requirement 1 & 7) + Service badges */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
        {tier && (
          <span
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              padding: '3px 9px',
              borderRadius: 999,
              background: 'var(--surface-2)',
              border: '1px solid var(--border)',
              fontSize: 12,
              fontFamily: 'Inter, system-ui, sans-serif',
              color: 'var(--text)',
              fontWeight: 500,
            }}
            title={tierTooltip}
            aria-label={tierTooltip}
          >
            {tier.name} {tier.dots}
          </span>
        )}

        {/* Distance Badge if available */}
        {r.distanceKm !== undefined && (
          <span
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              padding: '3px 8px',
              borderRadius: 999,
              background: 'var(--surface-2)',
              border: '1px solid var(--border)',
              fontSize: 11,
              fontFamily: 'Inter, system-ui, sans-serif',
              color: 'var(--text-muted)',
              fontWeight: 500,
            }}
            title={r.distanceSource === 'gps' || r.distanceSource === 'pin' ? `Approx. ${r.distanceKm.toFixed(1)} km from you` : `Approx. ${r.distanceKm.toFixed(1)} km from city center`}
          >
            <MapPin size={11} style={{ marginRight: 3, flexShrink: 0 }} />
            {r.distanceKm < 1 ? `${Math.round(r.distanceKm * 1000)}m` : `${r.distanceKm.toFixed(1)}km`} {r.distanceSource === 'gps' || r.distanceSource === 'pin' ? 'from you' : 'from centre'}
          </span>
        )}

        {r.has_table_booking === 1 && (
          <span
            aria-label="Table booking available"
            title="Table booking"
            style={{ color: 'var(--text-muted)', display: 'flex', alignItems: 'center' }}
          >
            <Utensils size={14} strokeWidth={1.5} />
          </span>
        )}
        {r.has_online_delivery === 1 && (
          <span
            aria-label="Online delivery available"
            title="Online delivery"
            style={{ color: 'var(--text-muted)', display: 'flex', alignItems: 'center' }}
          >
            <Bike size={14} strokeWidth={1.5} />
          </span>
        )}

        {/* Real payment method badges from payment:* tags only (Rule: no tag = show nothing, not "cash only") */}
        {r.payment_methods?.cash && (
          <span
            title="Accepts cash"
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 4,
              padding: '2px 8px',
              borderRadius: 999,
              background: 'var(--surface-2)',
              border: '1px solid var(--border)',
              fontSize: 11,
              fontFamily: 'Inter, system-ui, sans-serif',
              color: 'var(--text-muted)',
            }}
          >
            <Banknote size={12} strokeWidth={1.6} /> Cash
          </span>
        )}
        {(r.payment_methods?.cards || r.payment_methods?.debit_cards || r.payment_methods?.credit_cards) && (
          <span
            title="Accepts cards"
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 4,
              padding: '2px 8px',
              borderRadius: 999,
              background: 'var(--surface-2)',
              border: '1px solid var(--border)',
              fontSize: 11,
              fontFamily: 'Inter, system-ui, sans-serif',
              color: 'var(--text-muted)',
            }}
          >
            <CreditCard size={12} strokeWidth={1.6} /> Cards
          </span>
        )}
        {(r.payment_methods?.mobile_payment || r.payment_methods?.bank_transfer || r.payment_methods?.pos) && (
          <span
            title="Accepts mobile payment / bank transfer"
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 4,
              padding: '2px 8px',
              borderRadius: 999,
              background: 'var(--surface-2)',
              border: '1px solid var(--border)',
              fontSize: 11,
              fontFamily: 'Inter, system-ui, sans-serif',
              color: 'var(--text-muted)',
            }}
          >
            <Smartphone size={12} strokeWidth={1.6} /> Mobile
          </span>
        )}

        {/* Power & Breeze badges (F5: Real tags only, no tag = show nothing) */}
        {r.amenities?.air_conditioning && (
          <span
            title="Air conditioning"
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 4,
              padding: '2px 8px',
              borderRadius: 999,
              background: 'var(--surface-2)',
              border: '1px solid var(--border)',
              fontSize: 11,
              fontFamily: 'Inter, system-ui, sans-serif',
              color: 'var(--text-muted)',
            }}
          >
            <Snowflake size={12} strokeWidth={1.6} /> AC
          </span>
        )}
        {r.amenities?.outdoor_seating && (
          <span
            title="Outdoor seating (breeze when hot/no power)"
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 4,
              padding: '2px 8px',
              borderRadius: 999,
              background: 'var(--surface-2)',
              border: '1px solid var(--border)',
              fontSize: 11,
              fontFamily: 'Inter, system-ui, sans-serif',
              color: 'var(--text-muted)',
            }}
          >
            <Wind size={12} strokeWidth={1.6} /> Outdoor Breeze
          </span>
        )}
        {(r.amenities?.generator || r.amenities?.backup_generator || r.amenities?.['generator:source'] || (r as any).generator) && (
          <span
            title="Backup generator tagged"
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 4,
              padding: '2px 8px',
              borderRadius: 999,
              background: 'var(--surface-2)',
              border: '1px solid var(--border)',
              fontSize: 11,
              fontFamily: 'Inter, system-ui, sans-serif',
              color: 'var(--text-muted)',
            }}
          >
            <Zap size={12} strokeWidth={1.6} /> Backup Generator
          </span>
        )}
      </div>

      {/* Why this pick with Explainable AI attribution */}
      {r.whyThisPick && (
        <div
          style={{
            fontSize: 13,
            color: 'var(--text-muted)',
            fontFamily: 'Inter, system-ui, sans-serif',
            lineHeight: '19px',
            borderLeft: '2px solid var(--accent)',
            paddingLeft: 12,
            display: 'flex',
            flexDirection: 'column',
            gap: 4,
          }}
        >
          <div>{r.whyThisPick}</div>
          {r.explanation?.relaxedItems && r.explanation.relaxedItems.length > 0 && (
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4, marginTop: 2 }}>
              {r.explanation.relaxedItems.map(item => (
                <span
                  key={item}
                  style={{
                    fontSize: 10,
                    padding: '2px 6px',
                    borderRadius: 4,
                    background: 'rgba(255, 184, 77, 0.15)',
                    color: 'var(--warn)',
                    border: '1px solid rgba(255, 184, 77, 0.3)',
                    fontWeight: 500,
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 3,
                  }}
                >
                  <AlertTriangle size={11} strokeWidth={1.6} />
                  <span>{item}</span>
                </span>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Actions */}
      <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', paddingTop: 4, borderTop: '1px solid var(--border)' }} onClick={e => e.stopPropagation()}>
        <button
          onClick={onSimilar}
          className="tm-ghost-action"
          style={{
            padding: '6px 12px',
            background: 'transparent',
            border: 'none',
            color: 'var(--text-muted)',
            fontSize: 13,
            fontWeight: 500,
            fontFamily: 'Inter, sans-serif',
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            gap: 5,
            borderRadius: 8,
          }}
        >
          <Sparkles size={14} strokeWidth={1.6} />
          Similar
        </button>
        <button
          data-compare-btn="true"
          onClick={() => (compared ? removeFromCompare(r.uid) : addToCompare(r))}
          aria-pressed={compared}
          className="tm-ghost-action"
          style={{
            padding: '6px 12px',
            background: compared ? 'var(--accent-soft)' : 'transparent',
            border: compared ? '1px solid var(--accent-deep)' : '1px solid transparent',
            color: compared ? 'var(--accent-deep)' : 'var(--text-muted)',
            fontSize: 13,
            fontWeight: compared ? 600 : 500,
            fontFamily: 'Inter, sans-serif',
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            gap: 5,
            borderRadius: 8,
          }}
        >
          <GitCompare size={14} strokeWidth={1.6} />
          {compared ? 'Remove' : 'Compare'}
        </button>
        {onFoodRun && (
          <button
            onClick={onFoodRun}
            title="Organise a WhatsApp food run"
            className="tm-ghost-action"
            style={{
              padding: '6px 12px',
              background: 'transparent',
              border: 'none',
              color: 'var(--text-muted)',
              fontSize: 13,
              fontWeight: 500,
              fontFamily: 'Inter, sans-serif',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: 5,
              borderRadius: 8,
            }}
          >
            <Share2 size={14} strokeWidth={1.6} />
            Food Run
          </button>
        )}
        {r.data_source === 'OpenStreetMap' && (!r.cuisines || !r.opening_hours || !r.phone) && (
          <a
            href={`https://www.openstreetmap.org/edit?${r.source_id ? r.source_id.replace('/', '=') : 'node'}`}
            target="_blank"
            rel="noreferrer"
            onClick={e => e.stopPropagation()}
            title="Add missing info on OpenStreetMap"
            style={{
              padding: '6px 10px',
              borderRadius: 6,
              background: 'transparent',
              color: 'var(--accent-deep)',
              fontSize: 12,
              fontFamily: 'Inter, sans-serif',
              textDecoration: 'none',
              display: 'inline-flex',
              alignItems: 'center',
              gap: 4,
            }}
          >
            <ExternalLink size={12} strokeWidth={1.6} />
            Add info on OSM
          </a>
        )}
      </div>
    </article>

  );
}
