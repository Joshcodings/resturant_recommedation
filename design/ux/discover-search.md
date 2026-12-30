# UX Spec: Discover & Search Flow

> **Status**: Draft Complete (Ready for `/ux-review`)
> **Author**: User + ux-designer
> **Last Updated**: 2026-12-30
> **Journey Phase(s)**: Primary Discovery, Filtering & Place Selection (no `design/player-journey.md` yet)
> **Platform Target**: Web Desktop (Keyboard/Mouse) + Mobile Web / PWA (Touch)
> **Template**: UX Spec

---

## Purpose & Player Need

> *Provisional assumption*: `design/player-journey.md` does not exist yet; user intent is derived from TasteMatch's production product flows and stakeholder direction.

**Core Statement**
The user arrives at the Discover & Search screen wanting to **find a real, non-sponsored restaurant or food spot that matches their craving, city, budget, or landmark in seconds — and immediately act on it via map, directions, or WhatsApp**.

**Primary User Goals**
- **Answer "Where are we eating?" fast**: Search by dish or craving (*Jollof, Suya, Amala, Shawarma*), select a city or tap *Near me*, and scan ranked picks without sponsored clutter or fabricated ratings.
- **Filter by real-world constraints**: Narrow options by neighbourhood, WAT opening hours (*Open Now*, *Late Night*, meal slots), real payment tags (Cash / Cards / Mobile Transfer), comfort tags (AC, Outdoor Breeze, Backup Generator), or distance from a known landmark.
- **Act with confidence**: Read transparent ranking explanations, inspect pins on an interactive or Data Saver schematic map, compare up to 3 finalists, save to shortlist, or launch a WhatsApp Food Run / owner order link.
- **Seamless global fallback**: Optimized first for Nigeria's 3,907 OpenStreetMap/Overture listings across 46 canonical cities (plus State Capital switcher and community gap tools), while automatically adapting to Bayesian weighted ratings, country-relative price tiers, and live currency conversion across the 15 Zomato countries.

**Failure Impact**
If Discover & Search feels cluttered, heavy on mobile data, or unclear about data provenance, users abandon before picking a venue or lose trust when incomplete open data is presented as guaranteed or rated. Fast above-the-fold filtering, low-bandwidth readiness, and explicit honesty cues are non-negotiable.

---

## Player Context on Arrival

- **When users arrive**: Discover is the primary landing screen on cold visits (`/`), PWA launches, SEO city/cuisine pages (`/ng/:citySlug`, `/ng/:citySlug/:cuisineSlug`), and shared place links (`/place/:placeSlug`, restaurant A4 QR posters, WhatsApp messages).
- **Preceding activity**: Deciding where to eat right now (solo or with a group), opening a WhatsApp link from a friend, scanning a venue's QR poster, or returning from Group/Insights.
- **Assumed emotional & network state**:
  - *Mobile / PWA*: Often hungry and time-pressured (< 30 seconds to decide), one-handed thumb navigation, potentially on patchy or metered 3G/4G networks (making Data Saver and instant client-side filtering essential).
  - *Desktop*: More comparative and exploratory (scanning cards next to the sticky map, comparing up to 3 finalists, tuning live priority sliders).
- **Arrival mode**: Voluntary direct navigation plus link-driven deep links that immediately hydrate location/cuisine filters or open `RestaurantDrawer`.

---

## Navigation Position

This screen lives at the **root top-level destination**: `App Root (/) → Discover & Search` (also owning canonical sub-routes `/ng/:citySlug`, `/ng/:citySlug/:cuisineSlug`, and `/place/:placeSlug`, plus catch-all fallback `*`). It is always reachable in one click/tap via the persistent Top Bar wordmark (`tastematch`), Desktop Nav `Discover` tab, or Mobile Bottom Nav `Discover` tab.

---

## Entry & Exit Points

| Entry Source | Trigger | User carries this context |
|---|---|---|
| Direct URL / PWA home icon | Navigate to `/` | Saved `tm-saved-country` & `tm-saved-city` from `localStorage` (defaults to Nigeria → largest mapped city, Lagos); active shortlist, currency, language, theme, Data Saver |
| SEO / shared city or cuisine link | Navigate to `/ng/:citySlug` or `/ng/:citySlug/:cuisineSlug` | Hydrates `country = Nigeria`, matched `city`, and optional `cuisines` filter |
| Shared place link / QR poster | Navigate to `/place/:placeSlug` or legacy `#/place/:slug` | Hydrates place's country & city and opens `RestaurantDrawer` directly |
| Shortlist Drawer | Click/tap any saved restaurant row | Navigates to `/place/:placeSlug`, opening `RestaurantDrawer` over Discover |
| Top Bar / Mobile Bottom Nav | Click/tap `Discover` or `tastematch` wordmark | Returns to Discover with persisted country/city |
| Back from `/group`, `/insights`, `/claim`, `/takedown`, `/privacy` | Browser Back or in-page Back button | Returns to prior Discover route |

| Exit Destination | Trigger | Notes |
|---|---|---|
| `RestaurantDrawer` (`/place/:slug`) | Click card, map pin, *Similar*, or *Surprise me* | Non-destructive overlay; closing restores `/ng/:citySlug` (Nigeria) or `/` while preserving active search filters |
| `GroupView` (`/group`) | Nav tab `Group` or crawl deep link | Non-destructive tab switch; country/city persists in `localStorage` |
| `InsightsView` (`/insights`) | Nav tab `Insights` | Non-destructive tab switch |
| Modals (`CompareModal`, `FoodRunModal`, `AddPlaceModal`, `StateCapitalSwitcher`, `AboutModal`, `ShortlistDrawer`, mobile fullscreen Map) | Action buttons / pills | Non-destructive overlays; `Esc` or backdrop click closes and restores focus |
| Claim / Takedown / Privacy (`/claim`, `/takedown`, `/privacy`) | Footer links or `GapsView` *Claim Place* | Standard navigation; Back returns to Discover |
| External apps (WhatsApp, OpenStreetMap Editor, GitHub Issue, ExchangeRate-API) | External links (`target="_blank"`) | Opens in new tab/app; Discover session remains intact |

---

## Layout Specification

### ASCII Wireframe

**Desktop (`>= 1024px`)**
```text
+------------------------------------------------------------------------------------------------+
| [*] tastematch   [Discover]  Group  Insights  About       [♥ 2] [⚡Data Saver] [EN] [NGN] [☀] |
+------------------------------------------------------------------------------------------------+
|                                                                                                |
|  Where are we eating?                                                                          |
|  Data-driven restaurant recommendations powered by OpenStreetMap data.                         |
|                                                                                                |
|  [ 🔍 Search Jollof, Suya, Amala, or place name...                                      (×) ]  |
|  DISHES: [Jollof] [Suya] [Amala] [Egusi] [Shawarma] [Pepper Soup] [Asun] [Small Chops] [Buka]  |
|  [🏛 State Capitals]                                                      [+ Add a Place]       |
|                                                                                                |
|  +-----------------------+-------------------------+-----------------------+----------------+  |
|  | LOCATION              | PRICE RANGE             | CUISINES (0)          |                |  |
|  | Lagos (Nigeria)    v  | [Any] [●] [●●] [●●●]    | All cuisines       v  |  [ 🔍 Find ]   |  |
|  +-----------------------+-------------------------+-----------------------+----------------+  |
|                                                                                                |
|  [⚙ Filters (2) v]  [Date Night] [Cheap Eats] [Hidden Gems] [✨ Surprise me]  [More options v] |
|  (i) OpenStreetMap venues in Lagos are unrated — ranked by cuisine, proximity & completeness.  |
|  [⚡ Flexible Mode]  [✓ Exact match]  [🔍 Data Gaps (312)]                                     |
|                                                                                                |
|  +-----------------------------------------------+  +---------------------------------------+  |
|  |  [Launch Area Focus: Ikeja, Lagos — 64%]      |  |                                       |  |
|  |  [=========-------]  [Show 20 Places (20)]    |  |            STICKY MAP                 |  |
|  +-----------------------------------------------+  |       (or Data Saver Schematic)       |  |
|  |  [🍴]                [OSM]  01  [♡]           |  |                                       |  |
|  |  Nok by Alara                                 |  |             (01)                      |  |
|  |  Victoria Island · Lagos                      |  |        (03)       (02)                |  |
|  |  [Nigerian] [African] [Fine Dining]           |  |                                       |  |
|  |  Unrated      |          | Cost unlisted      |  |      [Pin hover <-> Card highlight]   |  |
|  |  [Cards] [AC] [Backup Generator]              |  |                                       |  |
|  |  | Why this pick...                           |  |                                       |  |
|  |  [✨ Similar] [⇄ Compare] [↗ Food Run]        |  |                                       |  |
|  +-----------------------------------------------+  +---------------------------------------+  |
|  |  [Show more (3 of 10) v]                      |                                             |
+------------------------------------------------------------------------------------------------+
|  Compare (2/3)  [Nok by Alara ×]  [Circa NonPareil ×]                           [ Compare ]    |
+------------------------------------------------------------------------------------------------+
```

**Mobile / PWA (`< 768px`)**
```text
+------------------------------------------+
| [*] tastematch    [♥2] [⚡] [EN] [NGN][☀]|
+------------------------------------------+
| Where are we eating?                     |
| [ 🔍 Search Jollof, Suya, Amala...     ] |
| [Jollof] [Suya] [Amala] [Shawarma] ...   |
| [🏛 Capitals]           [+ Add a Place]  |
| +--------------------------------------+ |
| | LOCATION: Lagos (Nigeria)          v | |
| | PRICE: [Any][●][●●][●●●][●●●●]       | |
| | CUISINES: All cuisines             v | |
| |          [ 🔍 Find ]                 | |
| +--------------------------------------+ |
| [⚙ Filters (2) v] [✨ Surprise] [More v] |
|                                          |
| +--------------------------------------+ |
| | [🍴] Nok by Alara     [OSM]  01  [♡] | |
| | Victoria Island · Lagos              | |
| | [Nigerian] [African]                 | |
| | [Cards] [AC] [Generator]             | |
| | [Similar] [Compare] [Food Run]       | |
| +--------------------------------------+ |
|             [ 🗺 View Map (3) ]          |
+------------------------------------------+
| [🔍Discover] [👥Group] [📊Insights] [i]  |
+------------------------------------------+
```

### Layout Zones

1. **Zone 1 — Frosted Sticky Top Bar (`64px`, `z-30`)**: Translucent glass header (`backdrop-filter: blur(16px)`) housing the `tastematch` wordmark, desktop nav tabs (`Discover`, `Group`, `Insights`, `About`), and right-side utility controls (Shortlist counter, Data Saver toggle, Language, Currency, Theme). Below `768px`, nav tabs move to the Mobile Bottom Nav.
2. **Zone 2 — Compact Command Hero (`max-width: 1200px`)**: Headline (*"Where are we eating?"*), 1-line dataset subtitle, dish search input + 9 quick Nigerian dish chips, Nigeria quick toolbar (*State Capitals*, *+ Add a Place*), and the elevated 4-segment `SearchBar`.
3. **Zone 3 — Single-Line Filter Control Strip & Collapsible Filter Drawer**: Compact row combining **Filters (N active)** expander, `PresetChips`, *Surprise me*, and `MoreOptions` toggle. Expanding **Filters** reveals the Nigeria/OSM filter suite (Area, Area Food Fingerprint, Place Type, Amenities, Payment, Naija Meal Clock, Near Landmark) in a `.tm-panel-reveal` container so initial results stay high above the fold when collapsed.
4. **Zone 4 — Status & Honesty Strip**: Active mode badges (Flexible/Strict, Radius, Limited Data, Exact Match, *Data Gaps (N)* toggle) plus Unrated-city and Relaxation notices.
5. **Zone 5 — Split Results & Map Stage**:
   - *Desktop (`>= 1024px`)*: 2-column grid (`1.2fr` cards column / `1fr` sticky map column, `top: 84px`, `height: calc(100vh - 108px)`).
   - *Tablet / Mobile (`< 1024px`)*: Single-column card stack + floating `View Map (N)` pill above the Mobile Bottom Nav (`bottom: 76px`) launching a fullscreen map modal.
6. **Zone 6 — Floating Chrome & Overlays**: Bottom-docked frosted `CompareTray` (when 1–3 items selected), Mobile Bottom Nav (`< 768px`, `60px` + safe-area inset), slide-over drawers (`RestaurantDrawer`, `ShortlistDrawer`), and centered frosted modals (`CompareModal`, `FoodRunModal`, `AddPlaceModal`, `StateCapitalSwitcher`, `AboutModal`).

### Component Inventory

| Zone | Component | Type | Content | Interactive | Pattern Status |
|---|---|---|---|---|---|
| Zone 1 | `TopBar` | Sticky Glass Header | Wordmark, 4 nav links, Shortlist, Data Saver, Language, Currency, Theme | Yes | Existing (candidate for pattern library) |
| Zone 1 | `InstallPromptBanner` | Sticky Banner | PWA home-screen install prompt (visit >= 2) | Yes | Existing |
| Zone 2 | Dish Search Input | Input Shell + Chips | Dish/keyword input, Clear button, 9 Nigerian dish pills | Yes | Existing (`.tm-input-shell`, `.tm-pill`) |
| Zone 2 | Nigeria Toolbar | Action Pills | *State Capitals* modal trigger, *+ Add a Place* modal trigger | Yes | Existing |
| Zone 2 | `SearchBar` | 4-Segment Bar + Popovers | Location (City/Country/GPS/Manual), Price tiers, Cuisines, **Find** CTA | Yes | Existing (`.tm-search-shell`, `.tm-popover`) |
| Zone 3 | Filter Control Strip | Collapsible Strip | **Filters (N)** toggle, `PresetChips`, *Surprise me*, `MoreOptions` toggle | Yes | **New pattern** (collapsible secondary filter drawer) |
| Zone 3 | Secondary Filter Panel | Collapsible Panel | `AreaDropdown`, `AreaFoodFingerprint`, `PlaceTypeChips`, `AmenityChips`, `PaymentChips`, `MealClockFilter`, `LandmarkFilter` | Yes | Existing components grouped in new drawer |
| Zone 4 | Status & Honesty Strip | Badges + Banners | Mode, Radius, Limited Data, Exact Match, Data Gaps toggle, Unrated & Relaxation banners | Partially (Gaps toggle) | Existing |
| Zone 5 | `LaunchAreaCard` / `GapsView` | Feature Card | Ikeja completeness meter + 20-place worklist / City gaps explorer | Yes | Existing (Ink & Lime themed) |
| Zone 5 | `RestaurantCard` | Result Card | Rank, icon, badges, name, locality, cuisines, rating/votes/cost, tags, explanation, actions | Yes | Existing (`.tm-card`) |
| Zone 5 | `RestaurantMap` / `DataSaverSchematicMap` | Map / Schematic | Leaflet tiles + numbered rank pins (or zero-tile schematic in Data Saver) | Yes | Existing |
| Zone 6 | `CompareTray` + `MobileBottomNav` + Overlays | Fixed Chrome & Drawers | Compare pills + CTA, 4 mobile tabs, `View Map` pill, drawers & modals | Yes | Existing |

### Information Hierarchy

1. **Immediate (Above the Fold)**: Dish/craving search + 4-segment `SearchBar` (Location, Price, Cuisines, Find) + 1-line Filter/Preset strip.
2. **Primary Content (Core Task)**: Ranked `RestaurantCard` stream paired with synchronized `RestaurantMap` (interactive or Data Saver schematic).
3. **Contextual Trust & Community**: Unrated-city honesty banner, relaxation stage notice, active mode badges, and `LaunchAreaCard` / `GapsView`.
4. **Progressive / On-Demand**: Collapsible secondary filters (Area, Place Type, Amenities, Payment, Meal Clock, Landmark), `MoreOptions` (Strict/Flexible mode, radius, MMR, live priority sliders), `CompareTray`, `ShortlistDrawer`, and Top Bar preferences.

---

## States & Variants

| State / Variant | Trigger | What Changes |
|---|---|---|
| **Default (Nigeria Unrated)** | Initial load or Nigerian city selected | Unrated-city honesty banner shown; ranked by cuisine match, proximity, listing completeness, and OSM freshness; Nigeria dish chips, State Capitals, Add Place, and Launch Area card visible |
| **Default (Zomato Rated)** | Any of the 15 Zomato countries selected | Bayesian weighted rating + votes + dual-currency cost shown; price-tier medians computed per country; Nigeria-only toolbars hidden |
| **Loading** | Initial `loadRestaurants()` fetch in flight | 3 animated shimmer `.skeleton` cards rendered in results grid; controls remain mounted |
| **Dataset Load Error** | `RestaurantContext.error` non-null (e.g., offline first visit before SW cache) | Dedicated error card displays failure reason + **Retry** button that re-triggers dataset load |
| **Empty — Unmapped City** | Selected city/capital has `0` mapped records | Friendly empty card: `"{city} has 0 places mapped yet on OpenStreetMap"` with primary **Be the first to add one** (`AddPlaceModal`) and external **Map on OpenStreetMap** link |
| **Empty — Over-Filtered** | City has places, but active filters yield `0` results | Empty card explaining relaxation options + one-tap **Reset all filters** CTA restoring city defaults |
| **Relaxed / Strict Notice** | Flexible mode relaxes price or cuisine; or Strict mode returns `0` exact matches | Left-accented notice bar explains which constraint relaxed (`Relaxed: Price range ±1`, etc.) or states Strict Mode found no exact match |
| **Data Gaps Mode** | User toggles **Data Gaps (N)** pill | Cards column swaps to `GapsView` (filtered by missing hours/phone/cuisine/WhatsApp with *Edit on OSM* and *Claim Place* actions) |
| **Data Saver Mode** | User toggles `Data Saver` in Top Bar | `RestaurantMap` swaps to zero-tile `DataSaverSchematicMap`, showing estimated KB saved |
| **Draft Language Variant** | User selects Pidgin, Yoruba, Igbo, or Hausa | Top amber draft-translation disclaimer banner displays above the Top Bar |
| **GPS Coverage Honesty** | GPS fix is `> 40 km` from nearest mapped city | Frosted modal offers: (1) Browse nearest city, (2) Pick another city, (3) Add places on OSM; never silently switches city |
| **Mobile / PWA (`< 768px`)** | Narrow viewport | Desktop nav collapses to frosted Mobile Bottom Nav; `SearchBar` stacks vertically; map hides behind floating `View Map (N)` pill opening fullscreen modal |

---

## Interaction Map

> **Covered input methods**: Web Desktop (Keyboard + Mouse) and Mobile Web / PWA (Touch). Gamepad is not supported and excluded.

| Component | Action & Input | Immediate Feedback | Outcome |
|---|---|---|---|
| Dish Search Input & Dish Chips | Type / Click / Tap / Enter | Glowing accent focus ring (`.tm-input-shell`), active lime pill state | Live-filters ranked pool by `dishDictionary` cuisine tags or name match with explicit match-reason badge |
| `SearchBar` — Location Popover | Click / Tap / Enter / Esc | `.tm-popover` opens; tabs switch Cities ↔ Countries; accent-insensitive filter | Updates country/city, persists to `localStorage`, resets sub-filters, navigates `/ng/:citySlug` or `/` |
| `SearchBar` — *Near me (GPS)* | Click / Tap | Button shows *"Finding GPS position..."* → *"Refining..."* → accuracy label | Two-step session-only GPS lookup (coarse then `watchPosition`), triggers city select or Coverage Honesty modal; never stored or transmitted |
| `SearchBar` — Price & Cuisines | Click / Tap / Space / Enter | Pill pops active (`.tm-pill.is-active`); cuisine checkmarks toggle | Updates price/cuisine query; single Nigerian cuisine syncs route `/ng/:citySlug/:cuisineSlug` |
| `SearchBar` — **Find** CTA | Click / Tap / Enter | Tactile lift + press scale (`.tm-btn-primary`) | Smooth-scrolls viewport to results stage |
| **Filters (N)** & `MoreOptions` | Click / Tap / Enter | Panel opens with `.tm-panel-reveal` | Toggles secondary filter drawer or advanced engine controls (Strict/Flexible, radius, MMR, live priority sliders) |
| `PresetChips` & *Surprise me* | Click / Tap | Active lime pill glow; disabled presets show missing-capability tooltip | Applies hard preset filters or opens a random qualifying place in `RestaurantDrawer` |
| `RestaurantCard` | Hover (mouse) / Click / Tap / Enter / Space | Card lifts (`translateY(-3px)`), border highlights, matching map pin enlarges & opens popup | Navigates to `/place/:placeSlug` and opens `RestaurantDrawer` |
| Card Heart / Compare / Food Run | Click / Tap (`stopPropagation`) | Heart fills lime, Compare pill toggles lime, modal opens | Persists shortlist to `localStorage`, updates `CompareTray` (max 3), or opens `FoodRunModal` |
| `RestaurantMap` Pins | Hover / Click / Tap | Pin grows (`28px → 36px`) with lime halo + popup; linked card lifts | Opens `RestaurantDrawer` for clicked place (and closes mobile fullscreen map) |
| **Show more** | Click / Tap | Pill lift + next batch staggers in (`40ms` per card) | Expands visible slice by `+3` up to `10` venues |

---

## Data Requirements

| Data | Source System | Read / Write | Notes |
|---|---|---|---|
| Restaurant catalog (Zomato + Nigeria OSM/Overture, deduplicated by UID) | `RestaurantContext` (`dataLoader.ts`) | Read | Static JSON + manifest; real fields only (no invented ratings/prices) |
| Local user-added places | `CommunityContext` (`localStorage: tm-community-places`) | Read / Write | Prepended to `data` with `"Added by you (local)"` badge; browser-only |
| Verified owner profiles | `OwnerContext` (`owners_ng.json`) | Read / Write (staged) | Distinct layer; never overwrites OSM fields |
| City capabilities (`hasRatings`, `hasPrices`, `hasBooking`, `hasDelivery`) | `RestaurantContext.getCityCapabilities` | Read | Derived per city; disables inapplicable presets/sliders |
| Landmarks per Nigerian city | `fetchLandmarks()` (`landmarks_ng.json`) | Read | Real OSM landmarks only |
| Live / fallback exchange rates & selected currency | `CurrencyContext` (`currency.ts`) | Read / Write (`tm-selected-currency`) | 12h cache + offline `rates-fallback.json`; approximate conversion disclaimer |
| Shortlist & Compare tray | `ShortlistContext` | Read / Write (`tm_shortlist` persisted; compare in-memory) | Max 3 in compare tray |
| Session GPS / manual pin location | `LocationContext` | Read / Write (session memory only) | Never persisted to storage or transmitted over network |
| Saved country/city, theme, language, Data Saver | `DiscoverView`, `ThemeContext`, `LanguageContext`, `DataSaverContext` | Read / Write (`localStorage`) | Restored on return visit |

---

## Events Fired

> Strictly constrained to the 11-event privacy allowlist in `src/lib/analytics.ts` (cookie-less GoatCounter; zero PII, zero coordinates).

| User Action | Event Fired | Payload / Data | Persistent State Change |
|---|---|---|---|
| Route change to Discover / city / place | `page_view` | `{ path, title }` | None |
| Click **Find** in `SearchBar` | `search` | `{ city, cuisine? }` | None |
| Type dish query (`600ms` debounce) or tap dish chip | `dish_search` | `{ queryLength?, cuisineTag? }` | None |
| Click *Near me (GPS)* | `near_me_click` | *(empty — explicitly zero coords)* | Session memory only (`LocationContext`) |
| Open `RestaurantDrawer` | `place_opened` | `{ placeUid }` | None |
| Submit `AddPlaceModal` | `add_place_submitted` | `{ city }` | **Yes** — writes local community place to `localStorage` (`tm-community-places`) |
| Save / remove shortlist heart | *none* (deliberate privacy choice) | — | **Yes** — writes `localStorage` (`tm_shortlist`) |
| Change country / city / currency / theme / language / Data Saver | *none* (deliberate privacy choice) | — | **Yes** — writes respective `localStorage` preference keys |
| Toggle Compare, Presets, Sliders, Map Hover | *none* | — | In-memory UI state only |

---

## Transitions & Animations

- **Screen / Content Enter**: Result cards enter with staggered `cardEnter` (`320ms`, `--ease-spring`, `40ms` stagger per card, `translateY(10px) → 0` + opacity); ratings animate with `countUp` (`420ms`).
- **Overlays & Popovers**:
  - `SearchBar` popovers open with `popoverIn` (`180ms`, `--ease-spring`, `scale(0.98) + translateY(-6px)`).
  - Drawers (`RestaurantDrawer`, `ShortlistDrawer`) slide from right (`300ms`, `--ease-spring`) over a `6px` frosted backdrop fade (`150ms`).
  - Modals (`AboutModal`, `CompareModal`, `FoodRunModal`, `AddPlaceModal`, `WhatsAppShareModal`, `ClaimRestaurantModal`) enter with `modalIn` (`240ms`, `--ease-spring`) over an `8px` frosted backdrop.
  - Collapsible panels (`Filters`, `MoreOptions`, `CompareTray`, `LaunchAreaCard` worklist) reveal with `panelReveal` (`220ms`, `--ease-spring`).
- **Interactive Feedback**: Tactile press (`scale(0.97)`) and hover lift (`translateY(-1px)` on pills/buttons, `-3px` on cards) using `--ease-spring`.
- **Reduced Motion**: Global `@media (prefers-reduced-motion: reduce)` rule clamps all animation/transition durations to `0.01ms` and disables smooth scrolling so motion-sensitive users experience crisp instant transitions.

---

## Input Method Completeness Checklist

> **Supported**: Keyboard, Mouse, Touch (Mobile Web / PWA). **Not supported**: Gamepad (dropped).

**Keyboard**
- [x] Visible focus indicator (`:focus-visible` 2px `--accent-deep` outline across all controls)
- [x] `RestaurantCard` supports `tabIndex={0}`, `Enter`, and `Space` to open drawer
- [x] `Esc` closes `RestaurantDrawer` and `ShortlistDrawer` and restores focus to trigger element
- [x] `SearchBar` Location & Cuisine popovers operable via semantic `<button>` triggers (`Enter`/`Space` open, `Esc` dismiss)
- [ ] Focus trap inside centered modals (`AboutModal`, `CompareModal`, `FoodRunModal`, `AddPlaceModal`, `StateCapitalSwitcher`) — *tracked in Open Questions*

**Mouse**
- [x] Hover states on cards, pins, buttons, pills, and list rows with cursor affordances
- [x] Bidirectional hover sync between `RestaurantCard` and `RestaurantMap` pins
- [x] Outside-click dismisses `SearchBar` popovers and modal/drawer backdrops

**Touch (Mobile Web / PWA)**
- [x] Primary CTAs and nav buttons meet `>= 36–46px` touch height; Mobile Bottom Nav respects `env(safe-area-inset-bottom)`
- [x] Single-tap card/pin opens drawer; floating `View Map (N)` pill opens fullscreen map modal
- [x] Data Saver mode eliminates map tile downloads on metered mobile connections
- [ ] Compact dish chips (`padding: 4px 10px`) and card badge rows audit for `>= 44×44px` tap target padding on small screens — *tracked in Open Questions*

---

## Accessibility

- **Baseline target**: WCAG 2.1 AA (provisional until `design/accessibility-requirements.md` is authored).
- **Contrast & Color Independence**: High-contrast dark (`#F4F3EF` on `#13151B`) and light (`#101216` on `#FFFFFF`) surfaces; light mode uses `--accent-deep: #465C00` for lime text/icons on white. Status is never conveyed by color alone (paired with icons + explicit labels such as *Unrated*, *Few votes*, *Limited coverage*, *Relaxed*).
- **Keyboard & Screen Reader Semantics**: Landmark regions (`<header>`, `<nav aria-label>`, `<main>`, `<footer>`), `role="dialog" aria-modal="true"` on drawers/modals, `aria-label` on icon-only buttons and cards, `aria-pressed` on Compare toggle.
- **Reduced Motion**: Global `@media (prefers-reduced-motion: reduce)` disables all animations, hover lifts, and smooth scroll.

---

## Localization Considerations

- **Active Languages**: English (production) + Nigerian Pidgin, Yoruba, Igbo, Hausa (draft translations displaying top disclaimer banner).
- **HIGH PRIORITY 40% Text-Expansion Hotspots**:
  - **Mobile Bottom Nav labels** (`Discover`, `Group`, `Insights`, `About` at `11px` across 4 columns — max ~10 chars before wrapping/clipping).
  - **Top Bar Data Saver pill & Desktop Nav pills** (single-line pill widths on 768px–1024px tablets).
  - **4-segment `SearchBar` Price Tier buttons** (`Moderate ●● · ≈ ₦12,000` — wraps onto 2 rows when translated or formatted in long currencies).
  - **`RestaurantCard` action row** (*Similar*, *Compare*, *Food Run*, *Add info on OSM* — uses `flexWrap: wrap` to avoid horizontal overflow).
- **Locale-Sensitive Formatting**: Currency amounts via `Intl.NumberFormat` (0 decimals for `NGN`, `IDR`, `LKR`, etc.), country names via `Intl.DisplayNames`, opening hours explicitly evaluated in `Africa/Lagos` (WAT, UTC+1), and accent-insensitive NFD normalization for Yoruba/Igbo/Hausa search queries.

---

## Acceptance Criteria

- [ ] **Performance**: Discover renders initial restaurant cards from cached/local JSON within `<= 500ms` of data load and filters live on keystroke/chip click in `< 50ms` without blocking input.
- [ ] **Core Purpose & Honesty**: Selecting any Nigerian city displays unrated OSM/Overture listings with an explicit unrated notice, real-tag-only payment/AC/generator badges, and zero invented ratings or prices; selecting a Zomato city displays Bayesian weighted ratings and dual-currency cost estimates.
- [ ] **Navigation & Deep Links**: Navigating directly to `/ng/lagos`, `/ng/lagos/nigerian`, or `/place/<slug>` hydrates the corresponding city/cuisine or opens `RestaurantDrawer`, and closing the drawer returns cleanly to `/ng/<city>` without clearing filters.
- [ ] **Empty & Error States**: Selecting an unmapped Nigerian capital shows the 0-places empty state with *Be the first to add one* and OSM edit links; over-filtering shows a one-tap *Reset all filters* button; a failed dataset fetch shows an error banner with a working *Retry* action.
- [ ] **Collapsible Secondary Filters (Option A)**: Initial load keeps Dish Search, `SearchBar`, and the 1-line Filter/Preset strip compact so the first restaurant card and map are visible above the fold on `1280×800` desktop; expanding **Filters (N)** smoothly reveals Area, Place Type, Amenities, Payment, Meal Clock, and Landmark controls.
- [ ] **Accessibility & Reduced Motion**: All primary controls show `:focus-visible` outlines, `RestaurantDrawer` closes on `Esc` and restores focus, `Data Saver` swaps the map to the zero-tile schematic without errors, and enabling `prefers-reduced-motion: reduce` disables all animations.

---

## Open Questions

1. **Player / User Journey Map**: Player journey map not yet created (`design/player-journey.md`). Author it from the template to validate emotional context and cross-screen handoffs.
2. **Accessibility Tier Commitment**: Accessibility tier not yet defined — consider WCAG-AA as a baseline. Run `/ux-design accessibility` to create `design/accessibility-requirements.md`.
3. **Remaining Implementation Follow-Ups**:
   - Add focus traps to centered modals (`AboutModal`, `CompareModal`, `FoodRunModal`, `AddPlaceModal`, `StateCapitalSwitcher`).
   - Audit mobile dish chips for `44×44px` minimum touch hit targets.
   - *(Completed in code: Option A collapsible `Filters (N)` drawer, 0-match `Reset all filters` CTA, `Retry` dataset error card, and semantic `<button>` + `Esc` keyboard support on `SearchBar` popovers.)*
