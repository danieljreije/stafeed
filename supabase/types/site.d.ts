// Parts of the page the job uses too. They are plain JavaScript; this tells `tsc` their shape.
declare module '*/site/zones.js' {
  export const COUNTRIES: readonly string[];
}
declare module '*/site/catalog.js' {
  export const digitsOf: (currency: string) => number;
  export const isMedia: (url: unknown) => boolean;
}
declare module '*/site/film.js' {
  export const PLAYER: string;
  export const filmOf: (url: unknown) => string | null;
}
