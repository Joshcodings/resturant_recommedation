import { describe, it, expect, vi, afterEach } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { isOpenAtMealSlot } from '@/lib/openingHours';
import { generateOwnerClaimGitHubIssueUrl } from '@/lib/ownerValidation';
import { planOwambeCrawl } from '@/lib/owambeCrawlPlanner';
import type { RestaurantParsed } from '@/types/restaurant';

const distDir = path.resolve(__dirname, '../../dist');

describe('Regression Tests for Project Bug Fixes', () => {
  afterEach(() => {
    vi.restoreAllMocks();
    vi.resetModules();
  });

  it('loadRestaurants skips duplicate restaurants.json entries from manifest.json and deduplicates UIDs', async () => {
    const zomatoSample = [
      {
        restaurant_id: 101,
        restaurant_name: 'Spice Route',
        country: 'India',
        city: 'New Delhi',
        locality: 'CP',
        cuisines: 'North Indian',
        average_cost_for_two: 800,
        currency: 'INR',
        has_table_booking: 1,
        has_online_delivery: 1,
        price_range: 2,
        aggregate_rating: 4.5,
        votes: 250,
        weighted_rating: 4.4,
        latitude: 28.63,
        longitude: 77.22,
      },
    ];
    const ngSample = [
      {
        uid: 'osm:node/999',
        restaurant_id: null,
        restaurant_name: 'Lagos Suya',
        country: 'Nigeria',
        city: 'Lagos',
        locality: 'Ikeja',
        cuisines: 'Suya',
        average_cost_for_two: null,
        currency: 'NGN',
        has_table_booking: null,
        has_online_delivery: null,
        price_range: null,
        aggregate_rating: null,
        votes: null,
        weighted_rating: null,
        latitude: 6.6,
        longitude: 3.35,
      },
    ];
    const manifestSample = [
      { file: 'restaurants_ng.json' },
      { file: 'restaurants.json' },
    ];

    const fetchMock = vi.fn(async (input: RequestInfo | URL) => {
      const url = String(input);
      if (url.endsWith('data/restaurants.json')) {
        return new Response(JSON.stringify(zomatoSample), { status: 200 });
      }
      if (url.endsWith('data/manifest.json')) {
        return new Response(JSON.stringify(manifestSample), { status: 200 });
      }
      if (url.endsWith('data/restaurants_ng.json')) {
        return new Response(JSON.stringify(ngSample), { status: 200 });
      }
      return new Response('Not Found', { status: 404 });
    });

    vi.stubGlobal('fetch', fetchMock);
    const { loadRestaurants } = await import('@/lib/dataLoader');
    const result = await loadRestaurants();

    expect(result).toHaveLength(2);
    expect(new Set(result.map((r) => r.uid)).size).toBe(2);
    const restaurantsJsonFetches = fetchMock.mock.calls.filter(([u]) =>
      String(u).endsWith('data/restaurants.json'),
    );
    expect(restaurantsJsonFetches).toHaveLength(1);
  });

  it('generateOwnerClaimGitHubIssueUrl emits headings matching restaurant_claim.yml and validator script', () => {
    const url = generateOwnerClaimGitHubIssueUrl({
      placeUid: 'osm:node/123456',
      restaurantName: 'Mama Put',
      city: 'Lagos',
      locality: 'Yaba',
      ownerName: 'Ada Obi',
      whatsappPhone: '2348012345678',
      openingHours: 'Mo-Sa 09:00-21:00',
      cuisines: ['Nigerian', 'Jollof'],
      menuUrl: 'https://example.com/menu',
      delivery: true,
      proofUrl: 'https://instagram.com/mamaput',
    });
    const decoded = decodeURIComponent(url);
    expect(decoded).toContain('### Owner / Manager Full Name');
    expect(decoded).toContain('### Owner WhatsApp Phone Number (234 Format)');
    expect(decoded).toContain('### Cuisines / Specialties');
    expect(decoded).toContain('### Do you offer delivery?');
    expect(decoded).toContain('### Proof of Ownership / Business Link');
  });

  it('isOpenAtMealSlot does not count closed previous-day schedules as open spillover', () => {
    // Sunday at 08:30 WAT (UTC+1 -> 07:30 UTC). 2026-10-18 is a Sunday.
    const sundayMorning = new Date('2026-10-18T07:30:00Z');
    expect(isOpenAtMealSlot('Sa off; Su 12:00-20:00', 'morning', sundayMorning)).toBe(false);
    // Saturday overnight 20:00-09:00 spills into Sunday morning 08:30 even if Su is off
    expect(isOpenAtMealSlot('Sa 20:00-09:00; Su off', 'morning', sundayMorning)).toBe(true);
  });

  it('planOwambeCrawl prioritizes bar/pub/cafe for stop 4 instead of matching everything equally', () => {
    const makePlace = (uid: string, name: string, placeType: string, lat: number): RestaurantParsed => ({
      uid,
      restaurant_id: null,
      restaurant_name: name,
      country: 'Nigeria',
      city: 'Lagos',
      locality: 'Ikeja',
      cuisines: 'Nigerian',
      cuisineList: ['Nigerian'],
      place_type: placeType,
      average_cost_for_two: null,
      currency: 'NGN',
      has_table_booking: null,
      has_online_delivery: null,
      price_range: null,
      aggregate_rating: null,
      votes: null,
      weighted_rating: null,
      latitude: lat,
      longitude: 3.35,
      hasCoords: true,
      hasRating: false,
      hasPrice: false,
    });

    const places = [
      makePlace('osm:node/1', 'Suya Spot', 'fast_food', 6.600),
      makePlace('osm:node/2', 'Main Buka', 'restaurant', 6.601),
      makePlace('osm:node/3', 'Sky Lounge', 'bar', 6.602),
      makePlace('osm:node/4', 'Plain Diner', 'restaurant', 6.6021),
      makePlace('osm:node/5', 'Nightcap Pub', 'pub', 6.605),
    ];

    const plan = planOwambeCrawl(places, 'Lagos', { stopsCount: 4 });
    expect(plan).not.toBeNull();
    expect(plan!.stops).toHaveLength(4);
    expect(plan!.stops[3].restaurant.uid).toBe('osm:node/5');
  });

  it('prerendered pages emit single og:title and og:image tags without homepage duplicates', () => {
    const lagosPath = path.join(distDir, 'ng', 'lagos', 'index.html');
    expect(fs.existsSync(lagosPath)).toBe(true);
    const html = fs.readFileSync(lagosPath, 'utf-8');
    expect(html.match(/property="og:title"/g)?.length).toBe(1);
    expect(html.match(/property="og:image"/g)?.length).toBe(1);
    expect(html.match(/name="twitter:title"/g)?.length).toBe(1);
  });
});
