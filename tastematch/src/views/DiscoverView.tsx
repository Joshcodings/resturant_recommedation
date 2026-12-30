import { useState, useMemo, useEffect } from 'react';
import { useParams, useNavigate, useLocation } from 'react-router-dom';
import { useRestaurants } from '@/context/RestaurantContext';
import { useLocationContext } from '@/context/LocationContext';
import { slugify, getCitySlug, getCuisineSlug, getPlaceSlug, parsePlaceSlug } from '@/lib/routes';
import { trackEvent } from '@/lib/analytics';
import { recommend, liveScore, DEFAULT_WEIGHTS, type PriorityWeights } from '@/lib/recommendation';
import type { RecommendationQuery, ScoredRestaurant } from '@/types/recommendation';
import type { MoodPreset } from '@/config/presets';
import { DEFAULT_COUNTRY_NAME } from '@/config/defaults';
import { computeLargestCity } from '@/lib/dataLoader';
import SearchBar from '@/components/search/SearchBar';
import PresetChips from '@/components/search/PresetChips';
import MoreOptions from '@/components/search/MoreOptions';
import PlaceTypeChips from '@/components/search/PlaceTypeChips';
import AreaDropdown from '@/components/search/AreaDropdown';
import AmenityChips, { AMENITY_FILTERS } from '@/components/search/AmenityChips';
import PaymentChips, { type PaymentFilterType, PAYMENT_FILTERS } from '@/components/search/PaymentChips';
import MealClockFilter from '@/components/search/MealClockFilter';
import LandmarkFilter from '@/components/search/LandmarkFilter';
import { isOpenNow, isOpenLate, isOpenAtMealSlot, type MealSlot } from '@/lib/openingHours';
import { fetchLandmarks, getLandmarksForCity, filterAndSortByLandmark } from '@/lib/landmarks';
import type { Landmark, Restaurant } from '@/types/restaurant';
import { matchDishOrKeyword } from '@/lib/dishSearch';
import RestaurantCard from '@/components/card/RestaurantCard';
import RestaurantMap from '@/components/map/RestaurantMap';
import RestaurantDrawer from '@/components/drawer/RestaurantDrawer';
import FoodRunModal from '@/components/modals/FoodRunModal';
import AddPlaceModal from '@/components/modals/AddPlaceModal';
import StateCapitalSwitcher from '@/components/search/StateCapitalSwitcher';
import { NIGERIAN_STATE_CAPITALS } from '@/config/nigerianCapitals';
import { CompareTray, CompareModal } from '@/components/compare/CompareComponents';
import AreaFoodFingerprint from '@/components/search/AreaFoodFingerprint';
import { LaunchAreaCard } from '@/components/LaunchAreaCard';
import { GapsView } from '@/components/GapsView';
import {
  AlertTriangle,
  Info,
  Map,
  ChevronDown,
  ChevronUp,
  CheckCircle2,
  Search,
  Building2,
  PlusCircle,
  ExternalLink,
  Lock,
  Zap,
  MapPin,
  UtensilsCrossed,
  SlidersHorizontal,
  RotateCcw,
} from 'lucide-react';
import { useLanguage } from '@/context/LanguageContext';

export default function DiscoverView() {
  const { data, loading, error, retry, countryCityIndex, getCityCapabilities, getCuisines } = useRestaurants();
  const { location } = useLocationContext();
  const { t } = useLanguage();
  const { citySlug, cuisineSlug, placeSlug } = useParams<{ citySlug?: string; cuisineSlug?: string; placeSlug?: string }>();
  const navigate = useNavigate();
  const locationState = useLocation();

  // Feature 9 & 10 Modal states
  const [isAddPlaceOpen, setIsAddPlaceOpen] = useState(false);
  const [isCapitalsOpen, setIsCapitalsOpen] = useState(false);
  const [showGapsOnly, setShowGapsOnly] = useState(false);
  const [isFiltersOpen, setIsFiltersOpen] = useState(false);


  // Selected filters
  const [country, setCountry] = useState<string>(() => {
    try {
      return localStorage.getItem('tm-saved-country') || DEFAULT_COUNTRY_NAME;
    } catch {
      return DEFAULT_COUNTRY_NAME;
    }
  });
  const [city, setCity] = useState<string>(() => {
    try {
      return localStorage.getItem('tm-saved-city') || '';
    } catch {
      return '';
    }
  });
  const [priceRange, setPriceRange] = useState<(1 | 2 | 3 | 4) | null>(null);
  const [cuisines, setCuisines] = useState<string[]>([]);
  const [needsTableBooking, setNeedsTableBooking] = useState(false);
  const [needsOnlineDelivery, setNeedsOnlineDelivery] = useState(false);
  const [activePreset, setActivePreset] = useState<MoodPreset | null>(null);
  const [selectedPlaceType, setSelectedPlaceType] = useState<string | null>(null);
  const [selectedArea, setSelectedArea] = useState<string | null>(null);
  const [selectedAmenities, setSelectedAmenities] = useState<string[]>([]);
  const [selectedPayment, setSelectedPayment] = useState<PaymentFilterType | null>(null);
  const [dishQuery, setDishQuery] = useState('');

  // Feature 3: Naija Meal Clock states
  const [openNowOnly, setOpenNowOnly] = useState(false);
  const [openLateOnly, setOpenLateOnly] = useState(false);
  const [selectedMealSlot, setSelectedMealSlot] = useState<MealSlot | null>(null);

  // Feature 4: Near a Landmark states
  const [allLandmarks, setAllLandmarks] = useState<Landmark[]>([]);
  const [selectedLandmark, setSelectedLandmark] = useState<Landmark | null>(null);
  const [selectedLandmarkRadiusKm, setSelectedLandmarkRadiusKm] = useState<number>(2.0);

  // Engine controls: Mode, Proximity Radius, Diversification
  const [mode, setMode] = useState<'strict' | 'flexible'>('flexible');
  const [radiusKm, setRadiusKm] = useState<number | null>(null);
  const [diversificationLambda, setDiversificationLambda] = useState(0.85);

  // Live priority sliders
  const [weights, setWeights] = useState<PriorityWeights>(DEFAULT_WEIGHTS);

  // Pagination / topN
  const [topN, setTopN] = useState(3);

  // Interactive sync states
  const [hoveredId, setHoveredId] = useState<string | number | null>(null);
  const [drawerRestaurant, setDrawerRestaurant] = useState<ScoredRestaurant | null>(null);
  const [isCompareOpen, setIsCompareOpen] = useState(false);
  const [isMobileMapOpen, setIsMobileMapOpen] = useState(false);
  const [foodRunRestaurant, setFoodRunRestaurant] = useState<ScoredRestaurant | null>(null);
  const [isFoodRunOpen, setIsFoodRunOpen] = useState(false);

  // Phase 4: Track dish_search when dish query changes (debounced, no PII/coords)
  useEffect(() => {
    const trimmed = dishQuery.trim();
    if (!trimmed) return;
    const timer = setTimeout(() => {
      trackEvent({
        type: 'dish_search',
        queryLength: trimmed.length,
        cuisineTag: trimmed.slice(0, 30),
      });
    }, 600);
    return () => clearTimeout(timer);
  }, [dishQuery]);

  // Ensure default country & city match when index loads (first visit dynamically chooses largest city)
  useEffect(() => {
    if (Object.keys(countryCityIndex).length > 0) {
      if (!countryCityIndex[country]) {
        const firstC = Object.keys(countryCityIndex)[0];
        setCountry(firstC);
        const largest = computeLargestCity(data, firstC) || countryCityIndex[firstC]?.[0] || '';
        setCity(largest);
      } else if (!city) {
        const savedCity = typeof window !== 'undefined' ? localStorage.getItem('tm-saved-city') : null;
        if (savedCity && countryCityIndex[country].includes(savedCity)) {
          setCity(savedCity);
        } else {
          const largest = computeLargestCity(data, country) || countryCityIndex[country]?.[0] || '';
          setCity(largest);
        }
      } else {
        const isKnownCapital = country === 'Nigeria' && NIGERIAN_STATE_CAPITALS.some(sc => sc.capital.toLowerCase() === city.toLowerCase());
        if (!countryCityIndex[country].includes(city) && !isKnownCapital) {
          const largest = computeLargestCity(data, country) || countryCityIndex[country]?.[0] || '';
          setCity(largest);
        }
      }
    }
  }, [countryCityIndex, data, country, city]);

  // Sync URL route params: /ng/:citySlug, /ng/:citySlug/:cuisineSlug, /place/:placeSlug
  useEffect(() => {
    if (citySlug && countryCityIndex['Nigeria']) {
      const matchedCity = countryCityIndex['Nigeria'].find(c => slugify(c) === citySlug.toLowerCase());
      if (matchedCity) {
        setCountry('Nigeria');
        setCity(matchedCity);
        if (cuisineSlug) {
          const available = getCuisines(matchedCity);
          const matchedCuisine = available.find(cu => slugify(cu) === cuisineSlug.toLowerCase());
          if (matchedCuisine) {
            setCuisines([matchedCuisine]);
          }
        }
      }
    } else if (placeSlug && data.length > 0) {
      const parsedUid = parsePlaceSlug(placeSlug);
      const place = data.find(r =>
        (parsedUid && r.uid === parsedUid) ||
        getPlaceSlug(r) === placeSlug ||
        r.uid.replace(/[:/]/g, '-').toLowerCase() === placeSlug.toLowerCase()
      );
      if (place) {
        if (place.country) setCountry(place.country);
        if (place.city) setCity(place.city);
        setDrawerRestaurant({
          ...place,
          cuisineMatch: 1.0,
          score: place.hasRating ? (place.weighted_rating || 0) : 1.0,
          rank: 1,
          whyThisPick: 'Opened directly from URL',
          distanceKm: undefined,
        });
      }
    } else if (!placeSlug) {
      setDrawerRestaurant(null);
    }
  }, [citySlug, cuisineSlug, placeSlug, countryCityIndex, data, getCuisines]);

  // Persist selected country & city in localStorage
  useEffect(() => {
    if (country) {
      try {
        localStorage.setItem('tm-saved-country', country);
      } catch {}
    }
  }, [country]);

  useEffect(() => {
    if (city) {
      try {
        localStorage.setItem('tm-saved-city', city);
      } catch {}
    }
  }, [city]);

  const handleOpenRestaurant = (r: ScoredRestaurant) => {
    setDrawerRestaurant(r);
    navigate(`/place/${getPlaceSlug(r)}`);
  };

  const handleOpenPlace = (p: Restaurant) => {
    const scored: ScoredRestaurant = {
      ...(p as any),
      cuisineList: p.cuisines ? p.cuisines.split(',').map((s: string) => s.trim()).filter(Boolean) : [],
      hasCoords: !!(p.latitude && p.longitude),
      hasRating: p.aggregate_rating !== null && p.aggregate_rating !== undefined,
      hasPrice: p.price_range !== null && p.price_range !== undefined,
      score: 1.0,
      rank: 1,
      whyThisPick: '',
    };
    handleOpenRestaurant(scored);
  };

  const handleCloseDrawer = () => {
    setDrawerRestaurant(null);
    if (locationState.pathname.startsWith('/place/')) {
      if (country === 'Nigeria' && city) {
        navigate(`/ng/${getCitySlug(city)}`, { replace: true });
      } else {
        navigate('/', { replace: true });
      }
    }
  };

  const caps = getCityCapabilities(city);

  // Handle active preset overriding price selection
  const effectivePriceRange = useMemo(() => {
    if (activePreset?.minPriceRange && activePreset?.maxPriceRange && activePreset.minPriceRange === activePreset.maxPriceRange) {
      return activePreset.minPriceRange;
    }
    return priceRange;
  }, [activePreset, priceRange]);

  // Run Recommendation Engine
  const recommendation = useMemo(() => {
    if (data.length === 0 || !country || !city) return null;

    const query: RecommendationQuery = {
      country,
      city,
      priceRange: effectivePriceRange,
      cuisines,
      needsTableBooking,
      needsOnlineDelivery,
      topN: 3,
      mode,
      radiusKm,
      diversificationLambda,
      userLocation: location
        ? { latitude: location.lat, longitude: location.lon, source: location.source }
        : undefined,
    };

    return recommend(data, query, activePreset);
  }, [
    data,
    country,
    city,
    effectivePriceRange,
    cuisines,
    needsTableBooking,
    needsOnlineDelivery,
    activePreset,
    mode,
    radiusKm,
    diversificationLambda,
    location,
  ]);

  // Live re-ranking over qualifyingPool using priority sliders (amendment 1)
  const rankedRestaurants = useMemo(() => {
    if (!recommendation) return [];

    const pool = recommendation.qualifyingPool.map(r => ({
      ...r,
      _liveScore: liveScore(r, weights),
    }));

    const isRatedCity = recommendation.scoringMode === 'rated';

    pool.sort((a, b) => {
      const scoreDiff = isRatedCity ? b._liveScore - a._liveScore : b.score - a.score;
      if (Math.abs(scoreDiff) > 1e-6) return scoreDiff;
      if (isRatedCity) {
        const vDiff = (b.votes || 0) - (a.votes || 0);
        if (vDiff !== 0) return vDiff;
      }
      return String(a.uid ?? a.restaurant_id ?? '').localeCompare(String(b.uid ?? b.restaurant_id ?? ''));
    });

    return pool.map((r, i) => ({
      ...r,
      rank: i + 1,
    }));
  }, [recommendation, weights]);

  // Places in current city for locality / place_type options
  const cityRestaurants = useMemo(() => {
    return data.filter(r => r.country === country && r.city === city);
  }, [data, country, city]);

  const localityCounts = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const r of cityRestaurants) {
      if (r.locality) {
        counts[r.locality] = (counts[r.locality] || 0) + 1;
      }
    }
    return Object.entries(counts)
      .map(([name, count]) => ({ name, count }))
      .sort((a, b) => b.count - a.count);
  }, [cityRestaurants]);

  const placeTypeCounts = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const r of cityRestaurants) {
      if (r.place_type) {
        counts[r.place_type] = (counts[r.place_type] || 0) + 1;
      }
    }
    return counts;
  }, [cityRestaurants]);

  const hasOsmData = useMemo(() => {
    return cityRestaurants.some(r => r.data_source === 'OpenStreetMap');
  }, [cityRestaurants]);

  // Load real OpenStreetMap landmarks on mount
  useEffect(() => {
    fetchLandmarks().then(lms => setAllLandmarks(lms));
  }, []);

  // Filter landmarks for current city
  const cityLandmarks = useMemo(() => {
    return getLandmarksForCity(allLandmarks, city);
  }, [allLandmarks, city]);

  const unlistedHoursCount = useMemo(() => {
    return cityRestaurants.filter(r => !r.opening_hours).length;
  }, [cityRestaurants]);

  // Feature 8: Count places missing core details (cuisine, hours, or phone)
  const gapsCount = useMemo(() => {
    return cityRestaurants.filter(
      r => r.data_source === 'OpenStreetMap' && (!r.cuisines || !r.opening_hours || !r.phone)
    ).length;
  }, [cityRestaurants]);

  // Filter ranked pool by dish/text search, payment, area, place type, amenities, meal clock & landmarks
  const filteredRankedRestaurants = useMemo(() => {
    let pool = rankedRestaurants;

    // Feature 8: Map Gaps filter
    if (showGapsOnly) {
      pool = pool.filter(
        r => r.data_source === 'OpenStreetMap' && (!r.cuisines || !r.opening_hours || !r.phone)
      );
    }

    // Feature 1: Dish-first search (Nigerian food dictionary + text match)
    if (dishQuery.trim()) {
      const matchedPool: typeof pool = [];
      for (const r of pool) {
        const match = matchDishOrKeyword(r, dishQuery);
        if (match) {
          matchedPool.push({
            ...r,
            matchReason: match.text,
          });
        }
      }
      pool = matchedPool;
    }


    // Feature 2: Pay-how filter from real payment:* tags only
    if (selectedPayment) {
      const payDef = PAYMENT_FILTERS.find(p => p.id === selectedPayment);
      if (payDef) {
        pool = pool.filter(r => payDef.check(r));
      }
    }

    if (selectedPlaceType) {
      pool = pool.filter(r => r.place_type === selectedPlaceType);
    }
    if (selectedArea) {
      pool = pool.filter(r => r.locality === selectedArea);
    }
    if (selectedAmenities.length > 0) {
      pool = pool.filter(r => {
        return selectedAmenities.every(aId => {
          const def = AMENITY_FILTERS.find(d => d.id === aId);
          return def ? def.check(r) : true;
        });
      });
    }

    // Feature 3: Naija Meal Clock filter in Africa/Lagos time (WAT)
    if (openNowOnly) {
      pool = pool.filter(r => r.opening_hours && isOpenNow(r.opening_hours) === true);
    }
    if (openLateOnly) {
      pool = pool.filter(r => r.opening_hours && isOpenLate(r.opening_hours) === true);
    }
    if (selectedMealSlot) {
      if (selectedMealSlot === 'morning') {
        pool = pool.filter(
          r => r.place_type === 'cafe' || r.place_type === 'bakery' || (r.opening_hours && isOpenAtMealSlot(r.opening_hours, 'morning') === true)
        );
      } else if (selectedMealSlot === 'late-night') {
        pool = pool.filter(
          r => r.place_type === 'bar' || r.place_type === 'pub' || r.place_type === 'fast_food' || (r.opening_hours && isOpenAtMealSlot(r.opening_hours, 'late-night') === true)
        );
      } else if (selectedMealSlot === 'afternoon') {
        pool = pool.filter(
          r => (r.opening_hours ? isOpenAtMealSlot(r.opening_hours, 'afternoon') === true : true)
        );
      } else if (selectedMealSlot === 'evening') {
        pool = pool.filter(
          r => (r.opening_hours ? isOpenAtMealSlot(r.opening_hours, 'evening') === true : true)
        );
      }
    }

    // Feature 4: Near a landmark
    if (selectedLandmark) {
      const landmarkFiltered = filterAndSortByLandmark(pool, selectedLandmark, selectedLandmarkRadiusKm);
      pool = landmarkFiltered.map(({ place, distanceKm }, idx) => ({
        ...place,
        rank: idx + 1,
        distanceFromLandmark: {
          landmarkName: selectedLandmark.name,
          distanceKm,
        },
      }));
    }

    return pool;
  }, [
    rankedRestaurants,
    dishQuery,
    selectedPayment,
    selectedPlaceType,
    selectedArea,
    selectedAmenities,
    openNowOnly,
    openLateOnly,
    selectedMealSlot,
    selectedLandmark,
    selectedLandmarkRadiusKm,
    showGapsOnly,
  ]);


  // Sliced for display
  const displayedRestaurants = useMemo(() => {
    return filteredRankedRestaurants.slice(0, topN);
  }, [filteredRankedRestaurants, topN]);

  // Surprise Me Handler
  const handleSurpriseMe = () => {
    if (filteredRankedRestaurants.length === 0) return;
    const randomIdx = Math.floor(Math.random() * filteredRankedRestaurants.length);
    setDrawerRestaurant(filteredRankedRestaurants[randomIdx]);
  };

  const handleShowMore = () => {
    setTopN(prev => Math.min(prev + 3, 10, filteredRankedRestaurants.length));
  };

  const activeSecondaryFilterCount =
    (selectedArea ? 1 : 0) +
    (selectedPlaceType ? 1 : 0) +
    selectedAmenities.length +
    (selectedPayment ? 1 : 0) +
    (openNowOnly ? 1 : 0) +
    (openLateOnly ? 1 : 0) +
    (selectedMealSlot ? 1 : 0) +
    (selectedLandmark ? 1 : 0);

  const handleResetAllFilters = () => {
    setDishQuery('');
    setPriceRange(null);
    setCuisines([]);
    setActivePreset(null);
    setSelectedPlaceType(null);
    setSelectedArea(null);
    setSelectedAmenities([]);
    setSelectedPayment(null);
    setOpenNowOnly(false);
    setOpenLateOnly(false);
    setSelectedMealSlot(null);
    setSelectedLandmark(null);
    setNeedsTableBooking(false);
    setNeedsOnlineDelivery(false);
    setRadiusKm(null);
    setMode('flexible');
    setShowGapsOnly(false);
    if (country === 'Nigeria' && city && locationState.pathname.startsWith('/ng/')) {
      navigate(`/ng/${getCitySlug(city)}`, { replace: true });
    }
  };

  return (
    <div className="page-container">
      {/* Hero Section */}
      <section style={{ paddingTop: 64, paddingBottom: 28 }}>
        <h1
          style={{
            fontFamily: "'Space Grotesk', system-ui, sans-serif",
            fontWeight: 700,
            fontSize: 'clamp(38px, 6.5vw, 68px)',
            lineHeight: 1.02,
            letterSpacing: '-0.035em',
            color: 'var(--text)',
            margin: 0,
          }}
        >
          Where are we eating?
        </h1>
        <p
          style={{
            fontSize: 16,
            lineHeight: '25px',
            color: 'var(--text-muted)',
            fontFamily: 'Inter, sans-serif',
            marginTop: 12,
            maxWidth: 640,
          }}
        >
          {country === 'Nigeria' 
            ? 'Data-driven restaurant recommendations powered by OpenStreetMap data. '
            : 'Data-driven restaurant recommendations powered by Kaggle’s Zomato dataset. '}
          Choose your city, set your preferences, or tune priorities live.
        </p>

        {/* Dish-First Search Box (Feature 1) */}
        <div style={{ marginTop: 24, maxWidth: 640 }}>
          <div
            className="tm-input-shell"
            style={{
              display: 'flex',
              alignItems: 'center',
              background: 'var(--surface)',
              border: '1px solid var(--border)',
              borderRadius: 12,
              padding: '0 14px',
              gap: 10,
            }}
          >
            <Search size={17} color="var(--accent-deep)" style={{ flexShrink: 0 }} />
            <input
              type="text"
              placeholder={t('search_placeholder')}
              value={dishQuery}
              onChange={e => setDishQuery(e.target.value)}

              style={{
                width: '100%',
                height: 46,
                background: 'transparent',
                border: 'none',
                outline: 'none',
                fontSize: 14.5,
                color: 'var(--text)',
                fontFamily: 'Inter, system-ui, sans-serif',
              }}
            />
            {dishQuery && (
              <button
                type="button"
                className="tm-ghost-action"
                onClick={() => setDishQuery('')}
                style={{
                  background: 'transparent',
                  border: 'none',
                  borderRadius: 6,
                  color: 'var(--text-muted)',
                  fontSize: 12,
                  fontWeight: 500,
                  cursor: 'pointer',
                  padding: '4px 8px',
                }}
              >
                Clear
              </button>
            )}
          </div>

          {/* Quick Dish Suggestion Chips (Nigerian specialties) */}
          {country === 'Nigeria' && (
            <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginTop: 10, alignItems: 'center' }}>
              <span style={{ fontSize: 11, color: 'var(--text-muted)', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                Dishes:
              </span>
              {['Jollof', 'Suya', 'Amala', 'Egusi', 'Shawarma', 'Pepper Soup', 'Asun', 'Small Chops', 'Buka'].map(dish => {
                const isActive = dishQuery.toLowerCase() === dish.toLowerCase();
                return (
                  <button
                    key={dish}
                    type="button"
                    className={`tm-pill${isActive ? ' is-active' : ''}`}
                    onClick={() => {
                      if (!isActive) {
                        trackEvent({ type: 'dish_search', cuisineTag: dish });
                      }
                      setDishQuery(isActive ? '' : dish);
                    }}
                    style={{
                      padding: '4px 10px',
                      borderRadius: 999,
                      fontSize: 11.5,
                      border: isActive ? '1px solid var(--accent)' : '1px solid var(--border)',
                      background: isActive ? 'var(--accent)' : 'var(--surface)',
                      color: isActive ? 'var(--accent-ink)' : 'var(--text-muted)',
                      cursor: 'pointer',
                      fontWeight: isActive ? 600 : 500,
                    }}
                  >
                    {dish}
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Feature 10 & 9: State Capitals Switcher & Add a Place toolbar */}
        {country === 'Nigeria' && (
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: 10,
              marginTop: 18,
              flexWrap: 'wrap',
            }}
          >
            <button
              type="button"
              className="tm-pill"
              onClick={() => setIsCapitalsOpen(true)}
              style={{
                height: 36,
                padding: '0 14px',
                borderRadius: 10,
                background: 'var(--surface)',
                border: '1px solid var(--border)',
                color: 'var(--text)',
                fontSize: 12.5,
                fontWeight: 600,
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                gap: 7,
              }}
            >
              <Building2 size={14} color="var(--accent-deep)" />
              <span>{t('state_capitals_title')}</span>
            </button>

            <button
              type="button"
              className="tm-pill"
              onClick={() => setIsAddPlaceOpen(true)}
              style={{
                height: 36,
                padding: '0 14px',
                borderRadius: 10,
                background: 'var(--accent-soft)',
                border: '1px solid var(--accent-deep)',
                color: 'var(--accent-deep)',
                fontSize: 12.5,
                fontWeight: 600,
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                gap: 7,
              }}
            >
              <PlusCircle size={14} />
              <span>+ {t('btn_add_place')}</span>
            </button>

          </div>
        )}

        {/* Search Bar */}
        <div style={{ marginTop: country === 'Nigeria' ? 12 : 20 }}>
          <SearchBar
            selectedCountry={country}
            onCountryChange={c => {
              setCountry(c);
              setCuisines([]);
              setSelectedPlaceType(null);
              setSelectedArea(null);
              setSelectedAmenities([]);
              setSelectedPayment(null);
              setDishQuery('');
              setSelectedLandmark(null);
              setOpenNowOnly(false);
              setOpenLateOnly(false);
              setSelectedMealSlot(null);
              if (c !== 'Nigeria' && locationState.pathname.startsWith('/ng/')) {
                navigate('/', { replace: true });
              }
            }}
            selectedCity={city}
            onCityChange={c => {
              setCity(c);
              setCuisines([]);
              setSelectedPlaceType(null);
              setSelectedArea(null);
              setSelectedAmenities([]);
              setSelectedPayment(null);
              setDishQuery('');
              setSelectedLandmark(null);
              setOpenNowOnly(false);
              setOpenLateOnly(false);
              setSelectedMealSlot(null);
              if (country === 'Nigeria' && c) {
                navigate(`/ng/${getCitySlug(c)}`);
              } else if (locationState.pathname.startsWith('/ng/')) {
                navigate('/', { replace: true });
              }
            }}
            selectedPrice={priceRange}
            onPriceChange={val => {
              setPriceRange(val);
              if (activePreset) {
                setActivePreset(null);
              }
            }}
            isPriceOverriddenByPreset={Boolean(activePreset?.priceRangeOverride)}
            selectedCuisines={cuisines}
            onCuisinesChange={newCuisines => {
              setCuisines(newCuisines);
              if (country === 'Nigeria' && city && newCuisines.length === 1) {
                navigate(`/ng/${getCitySlug(city)}/${getCuisineSlug(newCuisines[0])}`);
              } else if (country === 'Nigeria' && city && newCuisines.length === 0) {
                navigate(`/ng/${getCitySlug(city)}`);
              }
            }}
            onFind={() => {
              // Smooth scroll to results
              window.scrollTo({ top: 380, behavior: 'smooth' });
            }}
          />

          {/* Option A: Compact Collapsible Secondary Filters Trigger + Drawer */}
          <div style={{ marginTop: 14 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
              <button
                type="button"
                aria-expanded={isFiltersOpen}
                onClick={() => setIsFiltersOpen(prev => !prev)}
                className={`tm-pill${activeSecondaryFilterCount > 0 ? ' is-active' : ''}`}
                style={{
                  height: 36,
                  padding: '0 14px',
                  borderRadius: 999,
                  border: activeSecondaryFilterCount > 0 || isFiltersOpen ? '1px solid var(--accent-deep)' : '1px solid var(--border)',
                  background: activeSecondaryFilterCount > 0 ? 'var(--accent-soft)' : 'var(--surface)',
                  color: activeSecondaryFilterCount > 0 ? 'var(--accent-deep)' : 'var(--text)',
                  fontSize: 13,
                  fontWeight: 600,
                  cursor: 'pointer',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 7,
                }}
              >
                <SlidersHorizontal size={14} strokeWidth={1.8} />
                <span>
                  Filters{activeSecondaryFilterCount > 0 ? ` (${activeSecondaryFilterCount})` : ''}
                </span>
                {isFiltersOpen ? <ChevronUp size={14} strokeWidth={1.8} /> : <ChevronDown size={14} strokeWidth={1.8} />}
              </button>

              {activeSecondaryFilterCount > 0 && (
                <button
                  type="button"
                  onClick={handleResetAllFilters}
                  className="tm-ghost-action"
                  style={{
                    height: 32,
                    padding: '0 10px',
                    borderRadius: 999,
                    border: '1px solid var(--border)',
                    background: 'transparent',
                    color: 'var(--text-muted)',
                    fontSize: 12,
                    fontWeight: 500,
                    cursor: 'pointer',
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 5,
                  }}
                >
                  <RotateCcw size={12} />
                  <span>Reset filters</span>
                </button>
              )}
            </div>

            {isFiltersOpen && (
              <div
                className="tm-panel-reveal"
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 10,
                  marginTop: 10,
                  padding: 16,
                  background: 'var(--surface)',
                  border: '1px solid var(--border)',
                  borderRadius: 14,
                  boxShadow: 'var(--shadow-sm)',
                }}
              >
                {(localityCounts.filter(l => l.count >= 5).length >= 3 || hasOsmData) && (
                  <div style={{ display: 'flex', alignItems: 'center', gap: 16, flexWrap: 'wrap' }}>
                    <AreaDropdown
                      localities={localityCounts}
                      selectedArea={selectedArea}
                      onSelectArea={setSelectedArea}
                    />
                    {hasOsmData && (
                      <PlaceTypeChips
                        selectedType={selectedPlaceType}
                        onSelectType={setSelectedPlaceType}
                        counts={placeTypeCounts}
                      />
                    )}
                  </div>
                )}

                {selectedArea && (
                  <AreaFoodFingerprint
                    areaName={selectedArea}
                    restaurants={cityRestaurants}
                  />
                )}

                <AmenityChips
                  cityRestaurants={cityRestaurants}
                  selectedAmenities={selectedAmenities}
                  onToggleAmenity={id => {
                    setSelectedAmenities(prev =>
                      prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id]
                    );
                  }}
                />

                {/* Feature 2: Pay-How Filter Chips from real payment:* tags only */}
                <PaymentChips
                  cityRestaurants={cityRestaurants}
                  selectedPayment={selectedPayment}
                  onSelectPayment={setSelectedPayment}
                />

                {/* Feature 3: Naija Meal Clock Filter */}
                {hasOsmData && (
                  <MealClockFilter
                    openNowOnly={openNowOnly}
                    onToggleOpenNow={setOpenNowOnly}
                    openLateOnly={openLateOnly}
                    onToggleOpenLate={setOpenLateOnly}
                    selectedMealSlot={selectedMealSlot}
                    onSelectMealSlot={setSelectedMealSlot}
                    unlistedHoursCount={unlistedHoursCount}
                  />
                )}

                {/* Feature 4: Near a Landmark */}
                {hasOsmData && cityLandmarks.length > 0 && (
                  <LandmarkFilter
                    cityName={city}
                    landmarks={cityLandmarks}
                    selectedLandmark={selectedLandmark}
                    selectedRadiusKm={selectedLandmarkRadiusKm}
                    onSelectLandmark={setSelectedLandmark}
                    onSelectRadiusKm={setSelectedLandmarkRadiusKm}
                  />
                )}
              </div>
            )}
          </div>

          {/* Preset Chips */}
          <PresetChips
            activePreset={activePreset}
            onSelectPreset={p => {
              setActivePreset(p);
              if (p?.requireTableBooking) setNeedsTableBooking(true);
              if (p?.requireOnlineDelivery) setNeedsOnlineDelivery(true);
            }}
            onSurpriseMe={handleSurpriseMe}
            caps={caps}
          />

          {/* More Options & Priority Sliders */}
          <MoreOptions
            needsTableBooking={needsTableBooking}
            onTableBookingChange={setNeedsTableBooking}
            needsOnlineDelivery={needsOnlineDelivery}
            onOnlineDeliveryChange={setNeedsOnlineDelivery}
            weights={weights}
            onWeightsChange={setWeights}
            mode={mode}
            onModeChange={setMode}
            radiusKm={radiusKm}
            onRadiusChange={setRadiusKm}
            diversificationLambda={diversificationLambda}
            onDiversificationChange={setDiversificationLambda}
            caps={caps}
          />
        </div>
      </section>

      {/* Main Results View */}
      <section style={{ marginTop: 24 }}>
        {/* Notices and Warnings */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10, marginBottom: 20 }}>
          
          {/* Unrated City Banner */}
          {!caps.hasRatings && (
            <div style={{
              background: 'var(--surface-2)',
              border: '1px solid var(--border)',
              borderRadius: 8,
              padding: '12px 16px',
              display: 'flex',
              gap: 12,
              alignItems: 'center',
            }}>
              <Info size={18} style={{ color: 'var(--accent-deep)' }} />
              <p style={{ margin: 0, fontSize: 13, color: 'var(--text-muted)' }}>
                {t('unrated_notice').replace('this city', city)}
              </p>
            </div>
          )}


          {/* Active Mode and Filter Status Badges */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
            <span
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 4,
                padding: '3px 10px',
                borderRadius: 999,
                fontSize: 12,
                fontWeight: 600,
                fontFamily: 'Inter, sans-serif',
                background: mode === 'strict' ? 'rgba(200, 240, 60, 0.15)' : 'var(--surface-2)',
                color: mode === 'strict' ? 'var(--accent-deep)' : 'var(--text-muted)',
                border: '1px solid var(--border)',
              }}
            >
              {mode === 'strict' ? <Lock size={12} /> : <Zap size={12} />}
              <span>{mode === 'strict' ? 'Strict Mode' : 'Flexible Mode'}</span>
            </span>

            {radiusKm !== null && (
              <span
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 4,
                  padding: '3px 10px',
                  borderRadius: 999,
                  fontSize: 12,
                  fontFamily: 'Inter, sans-serif',
                  background: 'var(--surface-2)',
                  color: 'var(--text)',
                  border: '1px solid var(--border)',
                }}
              >
                <MapPin size={12} />
                <span>Within {radiusKm} km</span>
              </span>
            )}

            {recommendation?.isLimitedData && (
              <div
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 6,
                  padding: '3px 10px',
                  borderRadius: 999,
                  border: '1px solid var(--warn)',
                  color: 'var(--warn)',
                  fontSize: 12,
                  fontFamily: 'Inter, sans-serif',
                  fontWeight: 500,
                }}
              >
                <AlertTriangle size={14} strokeWidth={1.5} />
                <span>Limited data: {recommendation.cityRestaurantCount} restaurants</span>
              </div>
            )}

            {/* Exact match label (amendment 13) */}
            {recommendation?.stage === 'exact_all' && (
              <div
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 6,
                  padding: '3px 10px',
                  borderRadius: 999,
                  border: '1px solid var(--accent)',
                  background: 'var(--surface-2)',
                  color: 'var(--accent-deep)',
                  fontSize: 12,
                  fontFamily: 'Inter, sans-serif',
                  fontWeight: 600,
                }}
              >
                <CheckCircle2 size={13} strokeWidth={2} />
                <span>Exact match</span>
              </div>
            )}

            {/* Feature 8: Map Gaps filter */}
            {hasOsmData && gapsCount > 0 && (
              <button
                type="button"
                onClick={() => setShowGapsOnly(prev => !prev)}
                title="Filter places missing cuisine, hours, or phone to contribute info"
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 6,
                  padding: '3px 10px',
                  borderRadius: 999,
                  border: showGapsOnly ? '1px solid #ff6b4a' : '1px solid var(--border)',
                  background: showGapsOnly ? 'rgba(255, 107, 74, 0.15)' : 'var(--surface-2)',
                  color: showGapsOnly ? '#ff6b4a' : 'var(--text-muted)',
                  fontSize: 12,
                  fontFamily: 'Inter, sans-serif',
                  fontWeight: 600,
                  cursor: 'pointer',
                  transition: 'all 120ms ease',
                }}
              >
                <Search size={12} />
                <span>{showGapsOnly ? 'Data Gaps Only' : 'Data Gaps'} ({gapsCount})</span>
              </button>
            )}
          </div>

          {/* Stage notices */}
          {recommendation?.notice && (
            <div
              style={{
                display: 'flex',
                alignItems: 'flex-start',
                gap: 10,
                padding: '12px 16px',
                background: 'var(--surface-2)',
                borderLeft: '2px solid var(--accent)',
                borderRadius: '0 8px 8px 0',
              }}
            >
              <Info size={16} strokeWidth={1.5} color="var(--accent-deep)" style={{ flexShrink: 0, marginTop: 2 }} />
              <div>
                <p
                  style={{
                    margin: 0,
                    fontSize: 14,
                    lineHeight: '20px',
                    color: 'var(--text)',
                    fontFamily: 'Inter, sans-serif',
                  }}
                >
                  {recommendation.notice}
                </p>
                {recommendation.relaxedCriteria && recommendation.relaxedCriteria.length > 0 && (
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginTop: 6 }}>
                    {recommendation.relaxedCriteria.map(item => (
                      <span
                        key={item}
                        style={{
                          fontSize: 11,
                          padding: '2px 8px',
                          borderRadius: 4,
                          background: 'rgba(255, 184, 77, 0.15)',
                          color: 'var(--warn)',
                          border: '1px solid rgba(255, 184, 77, 0.3)',
                          fontWeight: 500,
                          fontFamily: 'Inter, sans-serif',
                        }}
                      >
                        Relaxed: {item}
                      </span>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}
        </div>

        {/* Loading skeleton / Dataset error / Empty / Split View */}
        {loading ? (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: 16 }}>
            {[1, 2, 3].map(n => (
              <div
                key={n}
                style={{
                  background: 'var(--surface)',
                  border: '1px solid var(--border)',
                  borderRadius: 16,
                  padding: 20,
                  height: 240,
                }}
              >
                <div className="skeleton" style={{ width: 40, height: 40, borderRadius: 10, marginBottom: 12 }} />
                <div className="skeleton" style={{ width: '60%', height: 20, borderRadius: 4, marginBottom: 8 }} />
                <div className="skeleton" style={{ width: '40%', height: 14, borderRadius: 4 }} />
              </div>
            ))}
          </div>
        ) : error && data.length === 0 ? (
          /* Dataset Load Error State with Retry */
          <div
            role="alert"
            className="card-enter"
            style={{
              padding: '56px 24px',
              textAlign: 'center',
              background: 'var(--surface)',
              border: '1px solid var(--danger)',
              borderRadius: 16,
              maxWidth: 540,
              margin: '0 auto',
              boxShadow: 'var(--shadow-sm)',
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'center', marginBottom: 14 }}>
              <AlertTriangle size={42} strokeWidth={1.6} color="var(--danger)" />
            </div>
            <h3 style={{ fontFamily: "'Space Grotesk', sans-serif", fontSize: 19, fontWeight: 700, color: 'var(--text)', margin: '0 0 8px' }}>
              Could not load restaurant catalog
            </h3>
            <p style={{ fontSize: 14, color: 'var(--text-muted)', fontFamily: 'Inter, sans-serif', maxWidth: 420, margin: '0 auto 20px', lineHeight: 1.5 }}>
              {error}. Check your connection and try again.
            </p>
            <button
              type="button"
              onClick={retry}
              className="tm-btn-primary"
              style={{
                height: 40,
                padding: '0 20px',
                borderRadius: 10,
                background: 'var(--accent)',
                color: 'var(--accent-ink)',
                border: 'none',
                fontSize: 13.5,
                fontWeight: 700,
                cursor: 'pointer',
                display: 'inline-flex',
                alignItems: 'center',
                gap: 7,
                fontFamily: "'Space Grotesk', sans-serif",
              }}
            >
              <RotateCcw size={15} />
              <span>Retry</span>
            </button>
          </div>
        ) : displayedRestaurants.length === 0 ? (
          (recommendation?.cityRestaurantCount === 0 || !data.some(r => r.city.toLowerCase() === city.toLowerCase())) ? (
            /* Friendly Empty State for Unmapped State Capitals / Cities */
            <div
              style={{
                padding: '56px 24px',
                textAlign: 'center',
                background: 'var(--surface)',
                border: '1px solid var(--border)',
                borderRadius: 16,
                maxWidth: 580,
                margin: '0 auto',
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'center', marginBottom: 16 }}>
                <Map size={48} strokeWidth={1.5} color="var(--accent-deep)" />
              </div>
              <h3
                style={{
                  fontFamily: "'Space Grotesk', sans-serif",
                  fontSize: 20,
                  fontWeight: 600,
                  color: 'var(--text)',
                  margin: '0 0 8px',
                }}
              >
                {city} has 0 places mapped yet on OpenStreetMap
              </h3>
              <p
                style={{
                  fontSize: 14,
                  color: 'var(--text-muted)',
                  fontFamily: 'Inter, sans-serif',
                  lineHeight: 1.5,
                  maxWidth: 440,
                  margin: '0 auto 24px',
                }}
              >
                No restaurants or food spots have been mapped for {city} in our OpenStreetMap extract yet.
                Be the first to add one locally, or contribute upstream to OpenStreetMap!
              </p>

              <div style={{ display: 'flex', justifyContent: 'center', gap: 12, flexWrap: 'wrap' }}>
                <button
                  type="button"
                  onClick={() => setIsAddPlaceOpen(true)}
                  style={{
                    height: 40,
                    padding: '0 18px',
                    borderRadius: 8,
                    background: 'var(--accent)',
                    color: 'var(--accent-ink)',
                    border: 'none',
                    fontSize: 13,
                    fontWeight: 600,
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    gap: 6,
                    fontFamily: "'Space Grotesk', sans-serif",
                  }}
                >
                  <PlusCircle size={15} /> Be the first to add one
                </button>

                <a
                  href={`https://www.openstreetmap.org/search?query=${encodeURIComponent(city + ', Nigeria')}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  style={{
                    height: 40,
                    padding: '0 18px',
                    borderRadius: 8,
                    background: 'var(--surface-2)',
                    color: 'var(--text)',
                    border: '1px solid var(--border)',
                    fontSize: 13,
                    fontWeight: 500,
                    textDecoration: 'none',
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 6,
                  }}
                >
                  <span>Map {city} on OpenStreetMap</span>
                  <ExternalLink size={14} />
                </a>
              </div>
            </div>
          ) : (
            /* Standard Filter Empty State with one-tap Reset CTA */
            <div
              className="card-enter"
              style={{
                padding: '56px 24px',
                textAlign: 'center',
                background: 'var(--surface)',
                border: '1px solid var(--border)',
                borderRadius: 16,
                maxWidth: 540,
                margin: '0 auto',
                boxShadow: 'var(--shadow-sm)',
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'center', marginBottom: 16 }}>
                <UtensilsCrossed size={44} strokeWidth={1.5} color="var(--text-muted)" />
              </div>
              <h3 style={{ fontFamily: "'Space Grotesk', sans-serif", fontSize: 19, fontWeight: 700, color: 'var(--text)', margin: '0 0 8px' }}>
                No matching restaurants found
              </h3>
              <p style={{ fontSize: 14, color: 'var(--text-muted)', fontFamily: 'Inter, sans-serif', maxWidth: 420, margin: '0 auto 20px', lineHeight: 1.5 }}>
                Try selecting "Any price", clearing cuisine filters, or relaxing table booking and delivery needs.
              </p>
              <button
                type="button"
                onClick={handleResetAllFilters}
                className="tm-btn-primary"
                style={{
                  height: 40,
                  padding: '0 20px',
                  borderRadius: 10,
                  background: 'var(--accent)',
                  color: 'var(--accent-ink)',
                  border: 'none',
                  fontSize: 13.5,
                  fontWeight: 700,
                  cursor: 'pointer',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 7,
                  fontFamily: "'Space Grotesk', sans-serif",
                }}
              >
                <RotateCcw size={15} />
                <span>Reset all filters</span>
              </button>
            </div>
          )
        ) : (
          /* 2-Column Split View (Cards 55%, Map 45% sticky) */
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'minmax(0, 1.2fr) minmax(0, 1fr)',
              gap: 24,
              alignItems: 'start',
            }}
            className="split-view-container"
          >
            {/* Cards List Column */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
              {country === 'Nigeria' && (
                <LaunchAreaCard
                  places={data}
                  onSelectRestaurant={handleOpenPlace}
                />
              )}

              {showGapsOnly ? (
                <GapsView
                  city={city}
                  places={data.filter(p => p.city.toLowerCase() === city.toLowerCase())}
                  onSelectRestaurant={handleOpenPlace}
                  onClaimRestaurant={(r) => navigate(`/claim/${getPlaceSlug(r)}`)}
                />
              ) : (
                displayedRestaurants.map((r, i) => (
                <RestaurantCard
                  key={r.uid}
                  r={r}
                  isHovered={hoveredId === r.uid || (r.restaurant_id !== undefined && hoveredId === r.restaurant_id)}
                  isActive={drawerRestaurant?.uid === r.uid}
                  onHover={() => setHoveredId(r.uid)}
                  onHoverEnd={() => setHoveredId(null)}
                  onOpen={() => handleOpenRestaurant(r)}
                  onSimilar={() => handleOpenRestaurant(r)}
                  onFoodRun={() => {
                    setFoodRunRestaurant(r);
                    setIsFoodRunOpen(true);
                  }}
                  delay={i * 40}
                  distanceFromLandmark={r.distanceFromLandmark}
                />
              )))}

              {/* Show more button (up to 10) (amendment 1) */}
              {displayedRestaurants.length < filteredRankedRestaurants.length && displayedRestaurants.length < 10 && (
                <button
                  onClick={handleShowMore}
                  className="tm-pill"
                  style={{
                    height: 46,
                    background: 'var(--surface)',
                    border: '1px solid var(--border)',
                    borderRadius: 12,
                    color: 'var(--text)',
                    fontFamily: 'Inter, sans-serif',
                    fontSize: 14,
                    fontWeight: 600,
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: 6,
                    marginTop: 8,
                    boxShadow: 'var(--shadow-sm)',
                  }}
                >
                  <span>Show more ({displayedRestaurants.length} of {Math.min(10, filteredRankedRestaurants.length)})</span>
                  <ChevronDown size={16} strokeWidth={1.75} />
                </button>
              )}
            </div>

            {/* Sticky Map Column (Desktop) */}
            <div
              style={{
                position: 'sticky',
                top: 84,
                height: 'calc(100vh - 108px)',
                borderRadius: 16,
                border: '1px solid var(--border)',
                boxShadow: 'var(--shadow-md)',
                overflow: 'hidden',
              }}
              className="desktop-map-container"
            >
              <RestaurantMap
                restaurants={displayedRestaurants}
                hoveredId={hoveredId}
                onPinHover={id => setHoveredId(id)}
                onPinHoverEnd={() => setHoveredId(null)}
                onPinClick={r => handleOpenRestaurant(r)}
              />
            </div>
          </div>
        )}
      </section>

      {/* Floating Map Pill Button (Mobile Only) */}
      <div
        className="mobile-map-button"
        style={{
          position: 'fixed',
          bottom: 24,
          left: '50%',
          transform: 'translateX(-50%)',
          zIndex: 30,
        }}
      >
        <button
          onClick={() => setIsMobileMapOpen(true)}
          className="tm-btn-primary"
          style={{
            height: 46,
            padding: '0 22px',
            background: 'var(--accent)',
            color: 'var(--accent-ink)',
            border: 'none',
            borderRadius: 999,
            fontFamily: "'Space Grotesk', sans-serif",
            fontWeight: 600,
            fontSize: 14,
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            gap: 8,
          }}
        >
          <Map size={16} strokeWidth={2} />
          <span>View Map ({displayedRestaurants.filter(r => r.hasCoords).length})</span>
        </button>
      </div>

      {/* Mobile Fullscreen Map Modal */}
      {isMobileMapOpen && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 60,
            background: 'var(--bg)',
            display: 'flex',
            flexDirection: 'column',
          }}
        >
          <div
            style={{
              height: 56,
              background: 'var(--surface)',
              borderBottom: '1px solid var(--border)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              padding: '0 16px',
            }}
          >
            <span style={{ fontFamily: "'Space Grotesk', sans-serif", fontWeight: 600, fontSize: 16, color: 'var(--text)' }}>
              Map View
            </span>
            <button
              onClick={() => setIsMobileMapOpen(false)}
              style={{
                height: 36,
                padding: '0 14px',
                background: 'var(--accent)',
                color: 'var(--accent-ink)',
                border: 'none',
                borderRadius: 8,
                fontSize: 13,
                fontWeight: 600,
                cursor: 'pointer',
              }}
            >
              Close
            </button>
          </div>
          <div style={{ flex: 1, position: 'relative' }}>
            <RestaurantMap
              restaurants={displayedRestaurants}
              hoveredId={hoveredId}
              onPinHover={id => setHoveredId(id)}
              onPinHoverEnd={() => setHoveredId(null)}
              onPinClick={r => {
                handleOpenRestaurant(r);
                setIsMobileMapOpen(false);
              }}
            />
          </div>
        </div>
      )}

      {/* Detail Drawer */}
      <RestaurantDrawer
        restaurant={drawerRestaurant}
        onClose={handleCloseDrawer}
        distanceFromLandmark={drawerRestaurant?.distanceFromLandmark}
        onFoodRun={r => {
          setFoodRunRestaurant(r);
          setIsFoodRunOpen(true);
        }}
        onOpenSimilar={s => {
          const scored = rankedRestaurants.find(r => r.uid === s.uid) || {
            ...s,
            cuisineMatch: 0,
            score: s.hasRating ? (s.weighted_rating || 0) : 0,
            rank: 0,
            whyThisPick: '',
          };
          handleOpenRestaurant(scored as ScoredRestaurant);
        }}
      />

      {/* Compare Tray & Modal */}
      <CompareTray onCompare={() => setIsCompareOpen(true)} />
      <CompareModal open={isCompareOpen} onClose={() => setIsCompareOpen(false)} />

      {/* Food Run Modal (F6) */}
      <FoodRunModal
        restaurant={foodRunRestaurant}
        isOpen={isFoodRunOpen}
        onClose={() => {
          setIsFoodRunOpen(false);
          setFoodRunRestaurant(null);
        }}
      />

      {/* Feature 9: Add a Food Spot Modal */}
      <AddPlaceModal
        open={isAddPlaceOpen}
        onClose={() => setIsAddPlaceOpen(false)}
        defaultCity={city}
        onPlaceAdded={newPlace => {
          setCity(newPlace.city);
        }}
      />

      {/* Feature 10: State Capital Switcher Modal */}
      <StateCapitalSwitcher
        open={isCapitalsOpen}
        onClose={() => setIsCapitalsOpen(false)}
        selectedCity={city}
        onSelectCity={c => {
          setCountry('Nigeria');
          setCity(c);
          setCuisines([]);
          setSelectedPlaceType(null);
          setSelectedArea(null);
          setSelectedAmenities([]);
          setSelectedPayment(null);
          setDishQuery('');
          setSelectedLandmark(null);
          setOpenNowOnly(false);
          setOpenLateOnly(false);
          setSelectedMealSlot(null);
          navigate(`/ng/${getCitySlug(c)}`);
        }}
      />
    </div>
  );
}
