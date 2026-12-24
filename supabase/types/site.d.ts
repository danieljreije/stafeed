// The page's list of countries is plain JavaScript; this tells `tsc` its shape.
declare module '*/site/zones.js' {
  export const COUNTRIES: readonly string[];
}
