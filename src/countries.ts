import type { CountryData } from './authTypes';

export const countries: CountryData[] = [
  { code: 'IN', name: 'India', currency: 'INR', symbol: '₹' },
  { code: 'US', name: 'United States', currency: 'USD', symbol: '$' },
  { code: 'GB', name: 'United Kingdom', currency: 'GBP', symbol: '£' },
  { code: 'EU', name: 'European Union', currency: 'EUR', symbol: '€' },
  { code: 'JP', name: 'Japan', currency: 'JPY', symbol: '¥' },
  { code: 'AU', name: 'Australia', currency: 'AUD', symbol: 'A$' },
  { code: 'CA', name: 'Canada', currency: 'CAD', symbol: 'C$' },
  { code: 'SG', name: 'Singapore', currency: 'SGD', symbol: 'S$' },
  { code: 'AE', name: 'UAE', currency: 'AED', symbol: 'د.إ' },
  { code: 'CN', name: 'China', currency: 'CNY', symbol: '¥' }
];

export function getCountryByCode(code: string): CountryData | undefined {
  return countries.find(c => c.code === code);
}

export function getCurrencySymbol(currency: string): string {
  const country = countries.find(c => c.currency === currency);
  return country?.symbol || currency;
}
