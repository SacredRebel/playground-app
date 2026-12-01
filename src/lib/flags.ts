// Wallet and Trading show everywhere by default (Paul's call, 2026-12-01). They run on demo data and devnet only:
// no real purchases, swaps or transfers until legal approval and Paul's go. Set VITE_ENABLE_FINANCE_PAGES=false to hide them.
export const FINANCE_PAGES = import.meta.env.VITE_ENABLE_FINANCE_PAGES !== "false";
