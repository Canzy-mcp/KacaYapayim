"use client";

import { useId, useState } from "react";
import { districtsOf, provinces } from "@/lib/marketplace/tr-locations";
import { input } from "./ui";

// İl and İlçe text inputs with <datalist> suggestions (81 provinces, districts of the typed province).
// Both stay free text. Renders two grid cells, so place it inside a grid; field names are configurable
// so the homepage and /usta-bul search forms can reuse it.
export function LocationFields({ cityName = "city", districtName = "district", defaultCity = "", defaultDistrict = "", required = true, cityLabel = "İl", districtLabel = "İlçe", cityReadOnly = false, className = input }: {
  cityName?: string; districtName?: string; defaultCity?: string; defaultDistrict?: string; required?: boolean;
  cityLabel?: string; districtLabel?: string; cityReadOnly?: boolean; className?: string;
}) {
  const id = useId();
  const [city, setCity] = useState(defaultCity);
  const options = districtsOf(city);
  return <>
    <label className="grid gap-1.5 text-sm font-medium">{cityLabel}
      <input className={className} name={cityName} list={`${id}-il`} autoComplete="address-level1" required={required} minLength={required ? 2 : undefined} maxLength={80}
        defaultValue={defaultCity} readOnly={cityReadOnly} onChange={(event) => setCity(event.target.value)} />
      <datalist id={`${id}-il`}>{provinces.map((name) => <option key={name} value={name} />)}</datalist>
    </label>
    <label className="grid gap-1.5 text-sm font-medium">{districtLabel}
      <input className={className} name={districtName} list={`${id}-ilce`} autoComplete="address-level2" required={required} minLength={required ? 2 : undefined} maxLength={80} defaultValue={defaultDistrict} />
      <datalist id={`${id}-ilce`}>{options.map((name) => <option key={name} value={name} />)}</datalist>
    </label>
  </>;
}
