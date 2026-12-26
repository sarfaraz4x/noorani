import { useState } from "react";
import { Check, ChevronDown } from "lucide-react";
import { Command, CommandEmpty, CommandInput, CommandItem, CommandList } from "@/components/ui/command";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { COUNTRIES, type CountryOption } from "@/lib/countries";

type Props = {
  value: CountryOption;
  onChange: (country: CountryOption) => void;
  disabled?: boolean;
};

export function CountryCodePicker({ value, onChange, disabled }: Props) {
  const [open, setOpen] = useState(false);
  return <Popover open={open} onOpenChange={setOpen}>
    <PopoverTrigger asChild>
      <button type="button" disabled={disabled} aria-label={`Country code, ${value.name} ${value.callingCode}`}
        className="flex h-10 shrink-0 items-center gap-1 rounded-md border bg-background px-2 text-sm font-semibold focus-visible:ring-2 focus-visible:ring-ring">
        {value.flag} {value.callingCode}<ChevronDown size={15} />
      </button>
    </PopoverTrigger>
    <PopoverContent align="start" className="w-[min(21rem,90vw)] p-0">
      <Command filter={(name, search) => {
        const query = search.trim().toLowerCase();
        const label = name.toLowerCase();
        if (label.startsWith(query + " ") || label.endsWith(" +" + query) || label.endsWith(" " + query)) return 1;
        if (label.startsWith(query)) return 0.8;
        return label.includes(query) ? 0.4 : 0;
      }}>
        <CommandInput aria-label="Search countries" placeholder="Search country or calling code" />
        <CommandList className="max-h-[min(18rem,40dvh)]">
          <CommandEmpty>No country found</CommandEmpty>
          {COUNTRIES.map(country => <CommandItem key={country.isoCode}
            value={`${country.name} ${country.isoCode} ${country.callingCode}`}
            onSelect={() => { onChange(country); setOpen(false); }}>
            <span>{country.flag}</span><span className="mx-2 flex-1">{country.name}</span>
            {country.isoCode === value.isoCode && <Check className="mr-2 size-4" />}
            <span>{country.callingCode}</span>
          </CommandItem>)}
        </CommandList>
      </Command>
    </PopoverContent>
  </Popover>;
}
