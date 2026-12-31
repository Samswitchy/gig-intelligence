# Local scoring assumptions

- Difficulty uses 20, 50 or 80 for low, medium or high competition. Opportunity rounds 40% demand + 40% ease + 20% momentum. Demand is volume divided by 100, ease is 100 minus difficulty, momentum is 50 plus percentage growth. Bound each factor to 0–100. With complete inputs zero demand scores zero. Incomplete volume, growth or competition yields no score. Trend is display-only. The default opportunity threshold is 60.
- The optimizer awards 10 for the opening “I will”, 15 for 20–80 title characters, 25 for a single title phrase, 20 for 50 description words, 20 for a phrase within the first 40 words and 10 for one to three description matches. Punctuation and case are ignored during phrase matching. Templates and rubric scores are editorial estimates.
- Pricing uses the arithmetic mean of each seller entry’s lowest known package price. Unknown prices do not enter the divisor. Compare equivalent service scopes. The relative difference is 100 × (your price / average − 1) for positive prices.
- Daily impressions count displays, clicks count visits, orders count purchases and revenue is the entered USD total. CTR is clicks / impressions and conversion is orders / clicks as percentages. Unknown inputs or zero denominators show a dash. Attributed purchases may follow earlier visits. Same-day ratios can exceed 100% and cannot establish causation. Charts skip missing observations.

These formulas do not measure platform rank, traffic guarantees or probability of winning an order.

## Research sample calculations

Identifiers and terms use Unicode NFKC normalization, lowercase and collapsed whitespace. Use consistent IDs within a marketplace. Each session counts the latest snapshot per listing by observed time, falling back to recorded time, with later input winning ties. No missing fields are filled from earlier entries. History keeps all snapshots. Unidentified sellers stay outside both sides of the listings-per-seller calculation.

| Indicator | Calculation |
|---|---|
| Listing frequency | One occurrence per normalized tag per unique listing |
| Keyword saturation | Listings containing the exact normalized keyword tag divided by listings with known tags |
| Seller count | Distinct known seller IDs. Unknown if none are known |
| Listings per seller | Listings with known IDs divided by distinct known sellers |
| Positive queue ratio | Listings with a positive queue divided by listings with visible queue counts |
| Review concentration | Largest listing-level review count divided by total known listing-level reviews |
| Prices | Match normalized tier and deliverable scope exactly, omit ambiguous or missing prices. Sort ascending and interpolate at (n − 1) × p for p of 0.25, 0.5 and 0.75 |
| Coverage | Known eligible values divided by unique sampled listings, displayed as counts |

Empty denominators yield unknown. When all review counts are zero, concentration is undefined. Seller and unknown-scope reviews never enter listing metrics. Related tags co-occur with the exact query tag. Lexical clusters share a word of at least two characters and may overlap. Gaps are observed terms missing from a user or competitor baseline. They are leads for investigation only.

Compare sessions in creation order only for an exact normalized marketplace, keyword, scope and sampling method match. Changes subtract prior values, using percentage points for proportions. Different positions, sample composition, missing dates, sparse coverage, unverified confidence and subjective scope descriptions limit comparisons. Delivery time and revisions are displayed for manual verification. These descriptive statistics never enter the legacy volume-based score.

Sample confidence is unknown without listings. Moderate requires at least ten distinct latest listings and at least 80% with known tags, seller ID, observation timestamp and medium or high source confidence. Other nonempty samples are limited. This heuristic describes evidence completeness and cannot measure representativeness. Opportunity ideas count co-occurring tags. CSV scores exclude mock rows. Displayed starting prices have their own quartiles independent of scoped tier prices.

Freshness counts distinct latest listings observed in the last 30 elapsed days, including the boundary. Older observations and unknown or future timestamps are separate. Recording and import dates cannot substitute for observation time. Coverage counts known zero values. Unscoped reviews, seller reviews and listing reviews have separate denominators. Freshness is descriptive and never a demand score.
