// Countries Seeya knows about: how their phone numbers, money and dates are written.
// Phone rules come from Google's libphonenumber data and currencies from ISO 4217.

// code | name | calling code | digit(s) dialled before a number inside the country |
// digits in a mobile number | currency | how English dates are written there
const ROWS = [
  'AF|Afghanistan|93|0|9|AFN|en-GB',
  'AX|Åland Islands|358|0|6-10|EUR|en-GB',
  'AL|Albania|355|0|9|ALL|en-GB-u-hc-h12',
  'DZ|Algeria|213|0|9|DZD|en-GB-u-hc-h12',
  'AS|American Samoa|1|1|10|USD|en-AS',
  'AD|Andorra|376||6|EUR|en-GB',
  'AO|Angola|244||9|AOA|en-GB',
  'AI|Anguilla|1|1|10|XCD|en-AI',
  'AG|Antigua & Barbuda|1|1|10|XCD|en-AG',
  'AR|Argentina|54|0|10-11|ARS|en-GB-u-hc-h12',
  'AM|Armenia|374|0|8|AMD|en-GB',
  'AW|Aruba|297||7|AWG|en-GB',
  'AU|Australia|61|0|9|AUD|en-AU',
  'AT|Austria|43|0|7-13|EUR|en-AT',
  'AZ|Azerbaijan|994|0|9|AZN|en-GB',
  'BS|Bahamas|1|1|10|BSD|en-BS',
  'BH|Bahrain|973||8|BHD|en-GB-u-hc-h12',
  'BD|Bangladesh|880|0|10|BDT|en-GB-u-hc-h12',
  'BB|Barbados|1|1|10|BBD|en-BB',
  'BY|Belarus|375|80|9|BYN|en-GB',
  'BE|Belgium|32|0|9|EUR|en-BE',
  'BZ|Belize|501||7|BZD|en-BZ',
  'BJ|Benin|229||10|XOF|en-GB',
  'BM|Bermuda|1|1|10|BMD|en-BM',
  'BT|Bhutan|975||8|BTN|en-GB-u-hc-h12',
  'BO|Bolivia|591|0|8|BOB|en-GB-u-hc-h12',
  'BA|Bosnia & Herzegovina|387|0|8-9|BAM|en-GB',
  'BW|Botswana|267||8|BWP|en-BW',
  'BR|Brazil|55|0|10-11|BRL|en-GB',
  'IO|British Indian Ocean Territory|246||7|USD|en-IO',
  'VG|British Virgin Islands|1|1|10|USD|en-VG',
  'BN|Brunei|673||7|BND|en-GB-u-hc-h12',
  'BG|Bulgaria|359|0|8-9|EUR|en-GB',
  'BF|Burkina Faso|226||8|XOF|en-GB',
  'BI|Burundi|257||8|BIF|en-BI',
  'KH|Cambodia|855|0|8-9|KHR|en-GB-u-hc-h12',
  'CM|Cameroon|237||9|XAF|en-CM',
  'CA|Canada|1|1|10|CAD|en-CA',
  'CV|Cape Verde|238||7|CVE|en-GB',
  'BQ|Caribbean Netherlands|599||7|USD|en-GB',
  'KY|Cayman Islands|1|1|10|KYD|en-KY',
  'CF|Central African Republic|236||8|XAF|en-GB',
  'TD|Chad|235||8|XAF|en-GB-u-hc-h12',
  'CL|Chile|56||9|CLP|en-GB-u-hc-h12',
  'CN|China|86|0|11|CNY|en-GB',
  'CX|Christmas Island|61|0|9|AUD|en-CX',
  'CC|Cocos (Keeling) Islands|61|0|9|AUD|en-CC',
  'CO|Colombia|57|0|10|COP|en-GB-u-hc-h12',
  'KM|Comoros|269||7|KMF|en-GB',
  'CD|Congo (DRC)|243|0|7-9|CDF|en-GB',
  'CG|Congo (Republic)|242||9|XAF|en-GB',
  'CK|Cook Islands|682||5|NZD|en-CK',
  'CR|Costa Rica|506||8|CRC|en-GB-u-hc-h12',
  'CI|Côte d’Ivoire|225||10|XOF|en-GB',
  'HR|Croatia|385|0|8-9|EUR|en-GB',
  'CU|Cuba|53|0|8|CUP|en-GB-u-hc-h12',
  'CW|Curaçao|599||7-8|XCG|en-GB',
  'CY|Cyprus|357||8|EUR|en-CY',
  'CZ|Czechia|420||9|CZK|en-CZ',
  'DK|Denmark|45||8|DKK|en-DK',
  'DJ|Djibouti|253||8|DJF|en-GB-u-hc-h12',
  'DM|Dominica|1|1|10|XCD|en-DM',
  'DO|Dominican Republic|1|1|10|DOP|en-GB-u-hc-h12',
  'EC|Ecuador|593|0|9|USD|en-GB-u-hc-h12',
  'EG|Egypt|20|0|10|EGP|en-GB-u-hc-h12',
  'SV|El Salvador|503||8|USD|en-GB-u-hc-h12',
  'GQ|Equatorial Guinea|240||9|XAF|en-GB',
  'ER|Eritrea|291|0|7|ERN|en-ER',
  'EE|Estonia|372||7-8|EUR|en-EE',
  'SZ|Eswatini|268||8|SZL|en-SZ',
  'ET|Ethiopia|251|0|9|ETB|en-GB-u-hc-h12',
  'FK|Falkland Islands|500||5|FKP|en-FK',
  'FO|Faroe Islands|298||6|DKK|en-GB',
  'FJ|Fiji|679||7|FJD|en-FJ',
  'FI|Finland|358|0|6-10|EUR|en-FI',
  'FR|France|33|0|9|EUR|en-FR',
  'GF|French Guiana|594|0|9|EUR|en-GB',
  'PF|French Polynesia|689||8|XPF|en-GB',
  'GA|Gabon|241||7-8|XAF|en-GB',
  'GM|Gambia|220||7-9|GMD|en-GM',
  'GE|Georgia|995|0|9|GEL|en-GE',
  'DE|Germany|49|0|10-11|EUR|en-DE',
  'GH|Ghana|233|0|9|GHS|en-GH',
  'GI|Gibraltar|350||8|GIP|en-GI',
  'GR|Greece|30||10|EUR|en-GB-u-hc-h12',
  'GL|Greenland|299||6|DKK|en-GB',
  'GD|Grenada|1|1|10|XCD|en-GD',
  'GP|Guadeloupe|590|0|9|EUR|en-GB',
  'GU|Guam|1|1|10|USD|en-GU',
  'GT|Guatemala|502||8|GTQ|en-GB-u-hc-h12',
  'GG|Guernsey|44|0|10|GBP|en-GG',
  'GN|Guinea|224||9|GNF|en-GB',
  'GW|Guinea-Bissau|245||9|XOF|en-GB',
  'GY|Guyana|592||7|GYD|en-GY',
  'HT|Haiti|509||8|HTG|en-GB',
  'HN|Honduras|504||8|HNL|en-GB-u-hc-h12',
  'HK|Hong Kong|852||8|HKD|en-HK',
  'HU|Hungary|36|06|9|HUF|en-HU',
  'IS|Iceland|354||7-9|ISK|en-GB',
  'IN|India|91|0|10|INR|en-IN',
  'ID|Indonesia|62|0|9-12|IDR|en-ID',
  'IR|Iran|98|0|10|IRR|en-GB',
  'IQ|Iraq|964|0|10|IQD|en-GB-u-hc-h12',
  'IE|Ireland|353|0|9|EUR|en-IE',
  'IM|Isle of Man|44|0|10|GBP|en-IM',
  'IL|Israel|972|0|9|ILS|en-IL',
  'IT|Italy|39||9-10|EUR|en-IT',
  'JM|Jamaica|1|1|10|JMD|en-JM',
  'JP|Japan|81|0|10|JPY|en-GB',
  'JE|Jersey|44|0|10|GBP|en-JE',
  'JO|Jordan|962|0|9|JOD|en-GB-u-hc-h12',
  'KZ|Kazakhstan|7|8|10|KZT|en-GB',
  'KE|Kenya|254|0|9|KES|en-KE',
  'KI|Kiribati|686|0|8|AUD|en-KI',
  'XK|Kosovo|383|0|8|EUR|en-GB',
  'KW|Kuwait|965||8|KWD|en-GB-u-hc-h12',
  'KG|Kyrgyzstan|996|0|9|KGS|en-GB',
  'LA|Laos|856|0|9-10|LAK|en-GB',
  'LV|Latvia|371||8|EUR|en-LV',
  'LB|Lebanon|961|0|7-8|LBP|en-GB-u-hc-h12',
  'LS|Lesotho|266||8|LSL|en-LS',
  'LR|Liberia|231|0|7-9|LRD|en-LR',
  'LY|Libya|218|0|9|LYD|en-GB-u-hc-h12',
  'LI|Liechtenstein|423|0|7-9|CHF|en-GB',
  'LT|Lithuania|370|0|8|EUR|en-LT',
  'LU|Luxembourg|352||9|EUR|en-GB',
  'MO|Macao|853||8|MOP|en-MO',
  'MG|Madagascar|261|0|9|MGA|en-MG',
  'MW|Malawi|265|0|9|MWK|en-MW',
  'MY|Malaysia|60|0|9-10|MYR|en-MY',
  'MV|Maldives|960||7|MVR|en-MV',
  'ML|Mali|223||8|XOF|en-GB',
  'MT|Malta|356||8|EUR|en-MT',
  'MH|Marshall Islands|692|1|7|USD|en-MH',
  'MQ|Martinique|596|0|9|EUR|en-GB',
  'MR|Mauritania|222||8|MRU|en-GB-u-hc-h12',
  'MU|Mauritius|230||8|MUR|en-MU',
  'YT|Mayotte|262|0|9|EUR|en-GB',
  'MX|Mexico|52||10|MXN|en-GB-u-hc-h12',
  'FM|Micronesia|691||7|USD|en-FM',
  'MD|Moldova|373|0|8|MDL|en-GB',
  'MC|Monaco|377|0|8-9|EUR|en-GB',
  'MN|Mongolia|976|0|8|MNT|en-GB',
  'ME|Montenegro|382|0|8|EUR|en-GB',
  'MS|Montserrat|1|1|10|XCD|en-MS',
  'MA|Morocco|212|0|9|MAD|en-GB',
  'MZ|Mozambique|258||9|MZN|en-GB',
  'MM|Myanmar|95|0|7-10|MMK|en-GB',
  'NA|Namibia|264|0|9|NAD|en-NA',
  'NR|Nauru|674||7|AUD|en-NR',
  'NP|Nepal|977|0|10|NPR|en-GB',
  'NL|Netherlands|31|0|9|EUR|en-NL',
  'NC|New Caledonia|687||6|XPF|en-GB',
  'NZ|New Zealand|64|0|8-10|NZD|en-NZ',
  'NI|Nicaragua|505||8|NIO|en-GB-u-hc-h12',
  'NE|Niger|227||8|XOF|en-GB',
  'NG|Nigeria|234|0|10|NGN|en-NG',
  'NU|Niue|683||4-7|NZD|en-NU',
  'NF|Norfolk Island|672||6|AUD|en-NF',
  'KP|North Korea|850|0|10|KPW|en-GB-u-hc-h12',
  'MK|North Macedonia|389|0|8|MKD|en-GB',
  'MP|Northern Mariana Islands|1|1|10|USD|en-MP',
  'NO|Norway|47||8|NOK|en-NO',
  'OM|Oman|968||8|OMR|en-GB-u-hc-h12',
  'PK|Pakistan|92|0|10|PKR|en-PK',
  'PW|Palau|680||7|USD|en-PW',
  'PS|Palestine|970|0|9|ILS|en-GB-u-hc-h12',
  'PA|Panama|507||7-8|PAB|en-GB-u-hc-h12',
  'PG|Papua New Guinea|675||8|PGK|en-PG',
  'PY|Paraguay|595|0|9|PYG|en-GB-u-hc-h12',
  'PE|Peru|51|0|9|PEN|en-GB-u-hc-h12',
  'PH|Philippines|63|0|10|PHP|en-PH',
  'PL|Poland|48||9|PLN|en-PL',
  'PT|Portugal|351||9|EUR|en-PT',
  'PR|Puerto Rico|1|1|10|USD|en-PR',
  'QA|Qatar|974||8|QAR|en-GB-u-hc-h12',
  'RE|Réunion|262|0|9|EUR|en-GB',
  'RO|Romania|40|0|9|RON|en-RO',
  'RU|Russia|7|8|10|RUB|en-GB',
  'RW|Rwanda|250|0|9|RWF|en-RW',
  'WS|Samoa|685||7|WST|en-WS',
  'SM|San Marino|378||8|EUR|en-GB',
  'ST|São Tomé & Príncipe|239||7|STN|en-GB',
  'SA|Saudi Arabia|966|0|9|SAR|en-GB-u-hc-h12',
  'SN|Senegal|221||9|XOF|en-GB',
  'RS|Serbia|381|0|8-10|RSD|en-GB',
  'SC|Seychelles|248||7|SCR|en-SC',
  'SL|Sierra Leone|232|0|8|SLE|en-SL',
  'SG|Singapore|65||8|SGD|en-SG',
  'SX|Sint Maarten|1|1|10|XCG|en-SX',
  'SK|Slovakia|421|0|9|EUR|en-SK',
  'SI|Slovenia|386|0|8|EUR|en-SI',
  'SB|Solomon Islands|677||5-7|SBD|en-SB',
  'SO|Somalia|252|0|7-9|SOS|en-GB-u-hc-h12',
  'ZA|South Africa|27|0|5-9|ZAR|en-ZA',
  'KR|South Korea|82|0|9-10|KRW|en-GB-u-hc-h12',
  'SS|South Sudan|211|0|9|SSP|en-SS',
  'ES|Spain|34||9|EUR|en-ES',
  'LK|Sri Lanka|94|0|9|LKR|en-GB',
  'BL|St. Barthélemy|590|0|9|EUR|en-GB',
  'SH|St. Helena|290||5|SHP|en-SH',
  'KN|St. Kitts & Nevis|1|1|10|XCD|en-KN',
  'LC|St. Lucia|1|1|10|XCD|en-LC',
  'MF|St. Martin|590|0|9|EUR|en-GB',
  'PM|St. Pierre & Miquelon|508|0|6|EUR|en-GB',
  'VC|St. Vincent & Grenadines|1|1|10|XCD|en-VC',
  'SD|Sudan|249|0|9|SDG|en-SD',
  'SR|Suriname|597||7|SRD|en-GB',
  'SJ|Svalbard & Jan Mayen|47||8|NOK|en-GB',
  'SE|Sweden|46|0|9|SEK|en-SE',
  'CH|Switzerland|41|0|9|CHF|en-CH',
  'SY|Syria|963|0|9|SYP|en-GB-u-hc-h12',
  'TW|Taiwan|886|0|9|TWD|en-GB-u-hc-h12',
  'TJ|Tajikistan|992||9|TJS|en-GB',
  'TZ|Tanzania|255|0|9|TZS|en-TZ',
  'TH|Thailand|66|0|9|THB|en-GB',
  'TL|Timor-Leste|670||8|USD|en-GB',
  'TG|Togo|228||8|XOF|en-GB',
  'TK|Tokelau|690||4-7|NZD|en-TK',
  'TO|Tonga|676||7|TOP|en-TO',
  'TT|Trinidad & Tobago|1|1|10|TTD|en-TT',
  'TN|Tunisia|216||8|TND|en-GB-u-hc-h12',
  'TR|Türkiye|90|0|10|TRY|en-GB',
  'TM|Turkmenistan|993|8|8|TMT|en-GB',
  'TC|Turks & Caicos Islands|1|1|10|USD|en-TC',
  'TV|Tuvalu|688||6-7|AUD|en-TV',
  'VI|U.S. Virgin Islands|1|1|10|USD|en-VI',
  'UG|Uganda|256|0|9|UGX|en-UG',
  'UA|Ukraine|380|0|9|UAH|en-UA',
  'AE|United Arab Emirates|971|0|9|AED|en-AE',
  'GB|United Kingdom|44|0|10|GBP|en-GB',
  'US|United States|1|1|10|USD|en-US',
  'UY|Uruguay|598|0|8|UYU|en-GB-u-hc-h12',
  'UZ|Uzbekistan|998||9|UZS|en-GB',
  'VU|Vanuatu|678||7|VUV|en-VU',
  'VA|Vatican City|39||9-10|EUR|en-GB',
  'VE|Venezuela|58|0|10|VES|en-GB-u-hc-h12',
  'VN|Vietnam|84|0|9|VND|en-GB',
  'WF|Wallis & Futuna|681||6|XPF|en-GB',
  'EH|Western Sahara|212|0|9|MAD|en-GB-u-hc-h12',
  'YE|Yemen|967|0|9|YER|en-GB-u-hc-h12',
  'ZM|Zambia|260|0|9|ZMW|en-ZM',
  'ZW|Zimbabwe|263|0|9|ZWG|en-ZW',
]

export type Country = {
  code: string
  name: string
  dial: string
  trunk: string
  min: number
  max: number
  currency: string
  locale: string
}

export const COUNTRIES: Country[] = ROWS.map((row) => {
  const [code, name, dial, trunk, digits, currency, locale] = row.split('|')
  const [min, max = min] = digits.split('-').map(Number)
  return { code, name, dial, trunk, min, max, currency, locale }
})

const BY_CODE = new Map(COUNTRIES.map((c) => [c.code, c]))

export function isCountry(code: string) {
  return BY_CODE.has(code)
}

/** Parties made before hosts could pick a country have none saved, and count as US parties. */
export function countryOf(code: string | null | undefined): Country {
  return BY_CODE.get(code ?? 'US') ?? BY_CODE.get('US')!
}

export function localeOf(code: string | null | undefined) {
  return countryOf(code).locale
}

// Countries sharing a calling code: the one a saved number is shown under when the party's
// own country doesn't share it.
const MAIN_FOR_DIAL: Record<string, string> = {
  1: 'US', 7: 'RU', 39: 'IT', 44: 'GB', 47: 'NO', 61: 'AU', 212: 'MA', 262: 'RE', 358: 'FI', 590: 'GP', 599: 'CW',
}

// Where numbers vary in length, a bare "62812…" could be read two ways; how mobiles start settles it.
const MOBILE_START: Record<string, string> = { AT: '6', ID: '8', MM: '9' }

/**
 * The full number with its calling code, digits only ("919876543210"), or '' if it looks incomplete.
 * A number typed with + or 00 keeps its own calling code; anything else is read as a number in `code`.
 */
export function phoneDigits(phone: string | null | undefined, code: string | null | undefined) {
  const typed = (phone ?? '').trim()
  const digits = typed.replace(/\D/g, '')
  const c = countryOf(code)
  const abroad = c.dial === '1' ? /^011/ : c.code === 'AU' ? /^00(11)?/ : /^00/
  if (/^\(?\+/.test(typed) || abroad.test(digits)) {
    const full = typed.replace(/\(0\)/, '').replace(/\D/g, '')
    const rest = /^\(?\+/.test(typed) ? full : full.replace(abroad, '')
    return rest.length >= 7 && rest.length <= 15 ? rest : ''
  }
  // US numbers stay as forgiving as they always were: ten digits or more.
  if (c.dial === '1') return digits.length === 10 ? `1${digits}` : digits.length > 10 ? digits : ''
  const fits = (n: string) => n.length >= c.min && n.length <= c.max
  const withoutDial = digits.startsWith(c.dial) ? digits.slice(c.dial.length) : ''
  if (fits(withoutDial) && (!fits(digits) || withoutDial.startsWith(MOBILE_START[c.code] ?? '-'))) return digits
  let national = digits
  if (c.trunk && digits.startsWith(c.trunk) && digits.length - c.trunk.length >= c.min) national = digits.slice(c.trunk.length)
  // Argentina: mobiles need a 9 after the calling code when dialled from abroad, and on WhatsApp.
  // Inside the country the same mobiles are dialled with a 15 after the area code instead.
  if (c.code === 'AR') national = national.replace(/^(11|[23]\d{2,3})15(?=\d{6,8}$)/, '$1').replace(/^(?=\d{10}$)/, '9')
  return national.length >= c.min && c.dial.length + national.length <= 15 ? c.dial + national : ''
}

/** How a number is saved: "+91 98765 43210", so it still works if the party's country changes. */
export function internationalPhone(phone: string, code: string) {
  const digits = phoneDigits(phone, code)
  if (!digits || /^\s*\(?\+/.test(phone)) return phone.trim()
  const { dial } = countryOf(code)
  if (!digits.startsWith(dial)) return `+${digits}`
  const national = digits.slice(dial.length)
  // Keep the guest's own spacing when nothing had to be added or taken away.
  return phone.replace(/\D/g, '') === national ? `+${dial} ${phone.replace(/[()]/g, '').trim()}` : `+${dial} ${national}`
}

/** Splits a saved number for the form: which country to select, and what to show in the box. */
export function splitPhone(phone: string, partyCountry: string) {
  const saved = phone.trim()
  if (!saved.startsWith('+')) return { country: partyCountry, number: saved }
  const digits = saved.slice(1).replace(/\D/g, '')
  const home = countryOf(partyCountry)
  const matches = COUNTRIES.filter((c) => digits.startsWith(c.dial))
  const dial = matches.reduce((best, c) => (c.dial.length > best.length ? c.dial : best), '')
  if (!dial) return { country: partyCountry, number: saved }
  const country = home.dial === dial ? home.code : (MAIN_FOR_DIAL[dial] ?? matches.find((c) => c.dial === dial)!.code)
  // Drop the calling code from the front, whatever spacing follows it.
  let rest = saved.slice(1)
  for (const d of dial) rest = rest.slice(rest.indexOf(d) + 1)
  return { country, number: rest.replace(/^[\s().-]+/, '') }
}
