export type CountryOption = {
  value: string;
  label: string;
  currencyCode: string;
  currencyName: string;
};

export const countryOptions: CountryOption[] = [
  { value: "India", label: "India", currencyCode: "INR", currencyName: "Indian Rupee" },
  { value: "United States", label: "United States", currencyCode: "USD", currencyName: "US Dollar" },
  { value: "United Kingdom", label: "United Kingdom", currencyCode: "GBP", currencyName: "British Pound" },
  { value: "Canada", label: "Canada", currencyCode: "CAD", currencyName: "Canadian Dollar" },
  { value: "Australia", label: "Australia", currencyCode: "AUD", currencyName: "Australian Dollar" },
  { value: "Singapore", label: "Singapore", currencyCode: "SGD", currencyName: "Singapore Dollar" },
  { value: "United Arab Emirates", label: "United Arab Emirates", currencyCode: "AED", currencyName: "UAE Dirham" },
  { value: "Saudi Arabia", label: "Saudi Arabia", currencyCode: "SAR", currencyName: "Saudi Riyal" },
  { value: "Germany", label: "Germany", currencyCode: "EUR", currencyName: "Euro" },
  { value: "France", label: "France", currencyCode: "EUR", currencyName: "Euro" },
  { value: "Italy", label: "Italy", currencyCode: "EUR", currencyName: "Euro" },
  { value: "Spain", label: "Spain", currencyCode: "EUR", currencyName: "Euro" },
  { value: "Netherlands", label: "Netherlands", currencyCode: "EUR", currencyName: "Euro" },
  { value: "Ireland", label: "Ireland", currencyCode: "EUR", currencyName: "Euro" },
  { value: "Japan", label: "Japan", currencyCode: "JPY", currencyName: "Japanese Yen" },
];

const countryMap = new Map(countryOptions.map((option) => [option.value, option]));

export function getCountryOption(country: string | null | undefined) {
  if (!country) {
    return null;
  }

  return countryMap.get(country) ?? null;
}

export function isSupportedCountry(country: string | null | undefined) {
  return getCountryOption(country) !== null;
}

export function getCurrencyForCountry(country: string | null | undefined) {
  return getCountryOption(country) ?? countryMap.get("United States")!;
}

export function formatCurrencyLabel(currencyCode: string | null | undefined, country: string | null | undefined) {
  const countryOption = getCountryOption(country);
  if (countryOption && countryOption.currencyCode === currencyCode) {
    return `${countryOption.currencyCode} - ${countryOption.currencyName}`;
  }

  if (currencyCode) {
    return currencyCode;
  }

  const fallback = getCurrencyForCountry(country);
  return `${fallback.currencyCode} - ${fallback.currencyName}`;
}
