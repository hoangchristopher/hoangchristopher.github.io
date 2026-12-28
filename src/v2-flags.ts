// Feature flags for the v2 pages. A flagged page still builds, but its tab only shows when the flag is on:
// always under `astro dev`, and in a build only with the env var set (e.g. PUBLIC_V2_CITIES=true pnpm build).
export const V2_CITIES = import.meta.env.DEV || import.meta.env.PUBLIC_V2_CITIES === 'true';
// Projects list search box (and its "No projects match" line): PUBLIC_V2_SEARCH=true.
export const V2_SEARCH = import.meta.env.DEV || import.meta.env.PUBLIC_V2_SEARCH === 'true';
