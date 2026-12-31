'use client'

import { useEffect, useState } from 'react'
import { SteadySelect } from '@/components/steady-select'
import { Label } from '@/components/ui/label'
import { COUNTRIES, countryOf } from '@/lib/countries'
import { CURRENCIES } from '@/lib/currencies'
import { TIMEZONES, countryOfZone, deviceTimeZone, zoneName, zonesOf } from '@/lib/timezones'
import { selectClass } from '@/lib/ui'

/**
 * Where the party is: country, time zone and (when editing) budget currency. Picking a country
 * moves the other two along with it. A new party starts from the host's own device.
 */
export function PlaceFields({
  country: savedCountry = '',
  timezone: savedZone = '',
  currency: savedCurrency,
  className,
}: {
  country?: string
  timezone?: string
  currency?: string
  className?: string
}) {
  const [country, setCountry] = useState(savedCountry)
  const [zone, setZone] = useState(savedZone)
  const [currency, setCurrency] = useState(savedCurrency ?? '')

  // Only the browser knows the device's time zone, so a new party's defaults arrive after load.
  const isNew = !savedCountry && !savedZone
  useEffect(() => {
    if (!isNew) return
    const here = deviceTimeZone()
    if (!here) return
    setZone((z) => z || here)
    setCountry((c) => c || (countryOfZone(here) ?? ''))
  }, [isNew])

  const pickCountry = (next: string) => {
    if (currency && currency === countryOf(country).currency) setCurrency(countryOf(next).currency)
    const local = zonesOf(next)
    if (local.length && !local.includes(zone)) {
      const here = deviceTimeZone()
      setZone(local.includes(here) ? here : local[0])
    }
    setCountry(next)
  }

  const local = zonesOf(country)
  const zoneOption = (z: string) => (
    <option key={z} value={z}>
      {zoneName(z)}
    </option>
  )

  return (
    <>
      <div className={`flex flex-col gap-2 ${className ?? ''}`}>
        <Label htmlFor="country">Country</Label>
        <SteadySelect id="country" name="country" required value={country} onChange={(e) => pickCountry(e.target.value)} className={selectClass}>
          {!country && (
            <option value="" disabled>
              Pick a country
            </option>
          )}
          {COUNTRIES.map((c) => (
            <option key={c.code} value={c.code}>
              {c.name}
            </option>
          ))}
        </SteadySelect>
      </div>
      <div className={`flex flex-col gap-2 ${className ?? ''}`}>
        <Label htmlFor="timezone">Time zone</Label>
        <SteadySelect id="timezone" name="timezone" required value={zone} onChange={(e) => setZone(e.target.value)} className={selectClass}>
          {!zone && (
            <option value="" disabled>
              Pick a time zone
            </option>
          )}
          {local.length > 0 && <optgroup label={countryOf(country).name}>{local.map(zoneOption)}</optgroup>}
          <optgroup label="Everywhere else">{TIMEZONES.filter((z) => !local.includes(z)).map(zoneOption)}</optgroup>
        </SteadySelect>
      </div>
      {savedCurrency && (
        <div className={`flex flex-col gap-2 ${className ?? ''}`}>
          <Label htmlFor="currency">Budget currency</Label>
          <SteadySelect id="currency" name="currency" value={currency} onChange={(e) => setCurrency(e.target.value)} className={selectClass}>
            {Object.entries(CURRENCIES).map(([code, name]) => (
              <option key={code} value={code}>
                {name} ({code})
              </option>
            ))}
          </SteadySelect>
        </div>
      )}
    </>
  )
}
