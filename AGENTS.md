# Architecture rules
- Trade result previews and exports use the same TradeCard component and generateTradeImage utility, isolating text from animated hero-theme CSS to keep PNG output faithful.
- Trade result sharing reuses the existing token-based share_links system; only the selected trade's result is exposed by default.