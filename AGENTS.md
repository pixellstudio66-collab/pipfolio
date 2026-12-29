# Architecture rules
- Trade result previews and exports use the same TradeCard component and generateTradeImage utility, isolating text from animated hero-theme CSS to keep PNG output faithful.
- Trade result sharing reuses the existing token-based share_links system; only the selected trade's result is exposed by default.
- Daily planning uses one shared DailyPlan component in the hub and dashboard, with user-and-local-date-scoped device persistence so both views remain consistent without introducing a new backend.
- Widget materials are defined centrally through semantic liquid-glass CSS tokens and shared Card primitives, while page text opts out of hero background clipping to keep controls readable.
- All displayed brand marks import the shared brand asset from src/lib/brand.ts so navigation, authentication and trade exports cannot drift to different logos.
- Profiles use community_profiles with avatars in a private bucket served via signed URLs, keeping social data separate from private journal data.
- The selected shader is suppressed while plain light mode is active, but remains saved for dark mode so the light canvas stays clean without discarding the user's background choice.
