/** The five regions the filter offers. The data also has Polar / Antarctic ones, shown only with "All regions". */
export type Region = 'Africa' | 'Americas' | 'Asia' | 'Europe' | 'Oceania';

export interface Currency {
  code: string;
  name: string;
  symbol: string;
}

export interface Language {
  name: string;
  nativeName?: string;
}

/** Only the fields the UI reads; data.json has many more. */
export interface Country {
  name: string;
  nativeName: string;
  /** Missing for 5 places (Antarctica, Macao…). */
  capital?: string;
  /** A Region, or 'Polar' / 'Antarctic' / 'Antarctic Ocean' for 3 territories. */
  region: string;
  subregion: string;
  /** 0 for 2 uninhabited islands. */
  population: number;
  topLevelDomain: string[];
  /** Missing for Antarctica. */
  currencies?: Currency[];
  languages: Language[];
  /** Missing for 85 places with no land borders (mostly islands). */
  borders?: string[];
  alpha3Code: string;
  flags: { svg: string; png: string };
}

export interface CountriesData {
  /** All countries, in data order (alphabetical). */
  list: Country[];
  /** alpha3Code → country, for O(1) lookups (detail route, border names). */
  byCode: Map<string, Country>;
}

export type Theme = 'light' | 'dark';
