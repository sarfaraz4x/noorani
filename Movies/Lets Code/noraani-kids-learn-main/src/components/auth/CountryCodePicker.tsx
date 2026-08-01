import type { CountryOption } from "@/lib/countries";
import { COUNTRIES } from "@/lib/countries";

export function CountryCodePicker({ value, onChange }: { value: CountryOption; onChange: (country: CountryOption) => void }) {
  return <select
    aria-label="Country code"
    className="h-10 max-w-36 bg-transparent text-sm font-semibold outline-none"
    value={value.isoCode}
    onChange={(event) => {
      const selected = COUNTRIES.find((country) => country.isoCode === event.target.value);
      if (selected) onChange(selected);
    }}
  >
    {COUNTRIES.map((country) => <option key={country.isoCode} value={country.isoCode}>
      {country.flag} {country.callingCode} · {country.name}
    </option>)}
  </select>;
}
