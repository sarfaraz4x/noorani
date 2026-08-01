import { all } from "country-codes-list";

export type CountryOption = {
  name: string;
  isoCode: string;
  callingCode: string;
  flag: string;
};

export const COUNTRIES: CountryOption[] = all()
  .filter((country) => Boolean(country.countryCallingCode))
  .map((country) => ({
    name: country.countryNameEn,
    isoCode: country.countryCode,
    callingCode: `+${country.countryCallingCode}`,
    flag: country.flag,
  }))
  .sort((a, b) => a.name.localeCompare(b.name));

export const DEFAULT_COUNTRY =
  COUNTRIES.find((country) => country.isoCode === "IN") ?? COUNTRIES[0];
