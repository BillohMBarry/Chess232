# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

- **Primary users:** Sierra Leonean chess players competing on Chess.com—both players living in Sierra Leone (Freetown, Bo, Kenema, Makeni, and nationwide) and Sierra Leoneans across the global diaspora.
- **Situation & job:** Players already play rated Rapid, Blitz, and Bullet games on Chess.com and visit Chess232 to claim their handle, see where they stand nationally against fellow Sierra Leoneans, track rating progression and recent form, and discover other players in the community.

## Product Purpose

Chess232 ("Salone Chess") provides a unified national chess leaderboard, verified player directory, and performance hub for Sierra Leonean players worldwide. Success right now means growing verified local and diaspora player registrations and making Chess232's national rankings the daily reference board for Sierra Leonean chess players.

## Positioning

Chess232 is an independent, community-run Sierra Leone chess hub (`+232`) built around Chess.com rather than competing with it. Players keep playing rated games on Chess.com, prove handle ownership once using a temporary `CHESS232-XXXXXX` code in their Chess.com Location field, and receive unified national Rapid, Blitz, and Bullet rankings synchronized from Chess.com's official read-only Published Data API—with no Chess.com passwords requested and honest `Last synced` transparency on every table.

## Operating Context

- **Primary usage environment:** Mobile-first web usage, including users on lower-bandwidth or mobile-data connections in Sierra Leone, alongside desktop browsing for leaderboard tables and profile analytics.
- **Player rituals & workflows:**
  - Discovering rankings across `Rapid`, `Blitz`, and `Bullet` on `/` and `/leaderboard` (search, region, and rating filters).
  - Browsing verified peers in `/players` and inspecting individual stats, rating progression charts, and imported games on `/players/[username]`.
  - Onboarding via `/join`: authenticating with Clerk, submitting full name, local city or diaspora location, and Chess.com username, placing a temporary verification code in Chess.com's Location field, and verifying ownership.
  - Managing profile details and triggering a manual rating refresh on `/account`.
  - Checking eligibility rules and FAQs on `/about#guidelines` and Phase 2 updates on `/tournaments`.

## Capabilities and Constraints

- **Confirmed live capabilities:** Homepage community overview and featured top-five leaderboards (`/`), paginated national leaderboards (`/leaderboard`), verified player directory (`/players`), player profile analytics and recent games (`/players/[username]`), self-serve account verification wizard (`/join`), authenticated profile editing and manual sync (`/account`), community guidelines (`/about#guidelines`), and Phase 2 roadmap page (`/tournaments`).
- **Eligibility & fair-play rules:** Every player verifies Chess.com ownership via the temporary Location code (removable immediately afterward); one active Chess.com account per person; accounts closed by Chess.com for fair play violations are ineligible; both Sierra Leone residents and diaspora players are welcome.
- **Technical & API constraints:**
  - Data comes from Chess.com's read-only Published Data API (PubAPI)—no scraping and never requesting Chess.com login credentials.
  - Chess.com periodically caches public profiles and stats, and parallel requests risk rate limiting; synchronization runs serially on a recurring schedule, so the product must display an explicit `Last synced` GMT timestamp and never promise instant real-time updates.
  - Mobile-first performance and payload discipline are required so pages remain usable on lower-bandwidth Sierra Leone connections.
- **Terminology standards:** Refer to ratings explicitly by Chess.com time control (`Rapid`, `Blitz`, `Bullet`), display ratings as integers, prefix rating deltas with `+` or `-`, display player handles with `@` or exact Chess.com username, and state clearly that games are played on Chess.com while Chess232 tracks Sierra Leone community rankings.
- **Explicitly undecided / future scope:** Phase 2 community tournaments (online arenas, Swiss championships), Players of the Month honors (Highest Rated, Most Improved, Most Active, Best Winning Streak, Rising Player), a potential separate Sierra Leone community rating alongside Chess.com Elo, administrative moderation tooling, and support for chess platforms beyond Chess.com.

## Brand Commitments

- **Identity:** Named **Chess232** after Sierra Leone's `+232` international calling code, also referred to as **Salone Chess**, with taglines *"The Home of Sierra Leone Chess"* and *"Chess is better together."*
- **Organizational status (binding):** Independent community-run platform—**not** officially affiliated with, sanctioned by, or partnered with the Sierra Leone Chess Federation (SLCF) or FIDE. Copy and badges must never imply official federation or FIDE endorsement.
- **Voice:** Authoritative, welcoming, and plain-spoken.

## Evidence on Hand

- **Local media & font assets:** `public/images/hero-chess-knight.jpg` (chess knight photograph) and `app/fonts/Satoshi-Variable.woff2`.
- **Data backing:** Supabase Postgres tables and views (`players`, `ratings`, `games`, `sync_logs`, `national_leaderboard_view`) populated from Chess.com PubAPI, with a development preview fallback (`lib/data/sampleCommunityData.ts`) flagged via `isSampleData: true` when database credentials are absent.
- **Absences future work must not fabricate:** No verified player testimonials, press mentions, club partnerships, official tournament histories, or federation seals exist yet. The knight emblem in `components/shared/ChessKnightMark.tsx` currently references an external `icons8.com` PNG rather than a finalized owned logo file.

## Product Principles

1. **Meet players where they play:** Never force players off Chess.com or fragment their match history onto a separate game engine.
2. **Verify once, protect leaderboard trust:** Keep national standings credible through handle ownership verification, one-account-per-player limits, and strict fair-play eligibility.
3. **Radical honesty about data and authority:** Always surface real synchronization timestamps and preview states; never claim instant real-time sync or official federation affiliation.
4. **Fast and welcoming from Freetown to the diaspora:** Keep every workflow lightweight on mobile and constrained connections while representing Sierra Leoneans everywhere equally.

## Accessibility & Inclusion

- Design mobile-first for small screens and lower-bandwidth connections across Sierra Leone.
- Maintain keyboard navigability, visible focus indicators, `prefers-reduced-motion` support, `forced-colors` legibility, and non-color cues (`+`/`-` signs and directional indicators) so color is never the sole carrier of meaning.
