import { CountryCode, parsePhoneNumberFromString } from "libphonenumber-js/max";

export const normalizePhoneNumber = (phone: string) => {
  const trimmed = phone.trim();
  const withInternationalPrefix = trimmed.startsWith("00") ? `+${trimmed.slice(2)}` : trimmed;
  const digits = withInternationalPrefix.replace(/\D/g, "");
  return withInternationalPrefix.startsWith("+") ? `+${digits}` : digits;
};

export const toInternationalPhoneNumber = (phone: string, countryCode?: string) => {
  const trimmed = phone.trim();
  const internationalInput = trimmed.startsWith("+") || trimmed.startsWith("00");
  const parsed = parsePhoneNumberFromString(
    internationalInput ? normalizePhoneNumber(trimmed) : trimmed,
    internationalInput ? undefined : countryCode as CountryCode | undefined,
  );
  return parsed?.number ?? normalizePhoneNumber(trimmed);
};

export const isValidPhoneNumber = (phone: string, countryCode?: string) => {
  const trimmed = phone.trim();
  const internationalInput = trimmed.startsWith("+") || trimmed.startsWith("00");
  const parsed = parsePhoneNumberFromString(
    internationalInput ? normalizePhoneNumber(trimmed) : trimmed,
    internationalInput ? undefined : countryCode as CountryCode | undefined,
  );
  return Boolean(parsed?.isValid());
};
