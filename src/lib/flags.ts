// Wallet and Trading are in development. They show in local dev and preview deploys, and stay hidden on the
// production deploy until legal approval and Paul's go (set VITE_ENABLE_FINANCE_PAGES=true there to show them).
export const FINANCE_PAGES = import.meta.env.DEV || import.meta.env.VITE_ENABLE_FINANCE_PAGES === "true";
