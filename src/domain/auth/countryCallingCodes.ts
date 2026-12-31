/**
 * Content: Pure, zero-dependency ITU international country calling code reference
 * and helper functions for guided phone-number entry (tap-to-prefix + leading-zero strip).
 * Functions: filterCountryCallingCodes, applyDialCodeToPhoneInput
 */

export interface CountryCallingCode {
  country: string;
  iso: string;
  dialCode: string;
  aliases?: readonly string[];
}

export const COUNTRY_CALLING_CODES: readonly CountryCallingCode[] = [
  { country: 'Afghanistan', iso: 'AF', dialCode: '+93' },
  { country: 'Albania', iso: 'AL', dialCode: '+355' },
  { country: 'Algeria', iso: 'DZ', dialCode: '+213' },
  { country: 'Andorra', iso: 'AD', dialCode: '+376' },
  { country: 'Angola', iso: 'AO', dialCode: '+244' },
  { country: 'Antigua and Barbuda', iso: 'AG', dialCode: '+1268' },
  { country: 'Argentina', iso: 'AR', dialCode: '+54' },
  { country: 'Armenia', iso: 'AM', dialCode: '+374' },
  { country: 'Australia', iso: 'AU', dialCode: '+61' },
  { country: 'Austria', iso: 'AT', dialCode: '+43' },
  { country: 'Azerbaijan', iso: 'AZ', dialCode: '+994' },
  { country: 'Bahamas', iso: 'BS', dialCode: '+1242' },
  { country: 'Bahrain', iso: 'BH', dialCode: '+973' },
  { country: 'Bangladesh', iso: 'BD', dialCode: '+880' },
  { country: 'Barbados', iso: 'BB', dialCode: '+1246' },
  { country: 'Belarus', iso: 'BY', dialCode: '+375' },
  { country: 'Belgium', iso: 'BE', dialCode: '+32' },
  { country: 'Belize', iso: 'BZ', dialCode: '+501' },
  { country: 'Benin', iso: 'BJ', dialCode: '+229' },
  { country: 'Bhutan', iso: 'BT', dialCode: '+975' },
  { country: 'Bolivia', iso: 'BO', dialCode: '+591' },
  { country: 'Bosnia and Herzegovina', iso: 'BA', dialCode: '+387' },
  { country: 'Botswana', iso: 'BW', dialCode: '+267' },
  { country: 'Brazil', iso: 'BR', dialCode: '+55' },
  { country: 'Brunei', iso: 'BN', dialCode: '+673' },
  { country: 'Bulgaria', iso: 'BG', dialCode: '+359' },
  { country: 'Burkina Faso', iso: 'BF', dialCode: '+226' },
  { country: 'Burundi', iso: 'BI', dialCode: '+257' },
  { country: 'Cabo Verde', iso: 'CV', dialCode: '+238', aliases: ['Cape Verde'] },
  { country: 'Cambodia', iso: 'KH', dialCode: '+855' },
  { country: 'Cameroon', iso: 'CM', dialCode: '+237' },
  { country: 'Canada', iso: 'CA', dialCode: '+1' },
  { country: 'Central African Republic', iso: 'CF', dialCode: '+236' },
  { country: 'Chad', iso: 'TD', dialCode: '+235' },
  { country: 'Chile', iso: 'CL', dialCode: '+56' },
  { country: 'China', iso: 'CN', dialCode: '+86' },
  { country: 'Colombia', iso: 'CO', dialCode: '+57' },
  { country: 'Comoros', iso: 'KM', dialCode: '+269' },
  { country: 'Congo (DRC)', iso: 'CD', dialCode: '+243' },
  { country: 'Congo (Republic)', iso: 'CG', dialCode: '+242' },
  { country: 'Costa Rica', iso: 'CR', dialCode: '+506' },
  { country: "Côte d'Ivoire", iso: 'CI', dialCode: '+225', aliases: ['Ivory Coast'] },
  { country: 'Croatia', iso: 'HR', dialCode: '+385' },
  { country: 'Cuba', iso: 'CU', dialCode: '+53' },
  { country: 'Cyprus', iso: 'CY', dialCode: '+357' },
  { country: 'Czechia', iso: 'CZ', dialCode: '+420', aliases: ['Czech Republic'] },
  { country: 'Denmark', iso: 'DK', dialCode: '+45' },
  { country: 'Djibouti', iso: 'DJ', dialCode: '+253' },
  { country: 'Dominica', iso: 'DM', dialCode: '+1767' },
  { country: 'Dominican Republic', iso: 'DO', dialCode: '+1809' },
  { country: 'Ecuador', iso: 'EC', dialCode: '+593' },
  { country: 'Egypt', iso: 'EG', dialCode: '+20' },
  { country: 'El Salvador', iso: 'SV', dialCode: '+503' },
  { country: 'Equatorial Guinea', iso: 'GQ', dialCode: '+240' },
  { country: 'Eritrea', iso: 'ER', dialCode: '+291' },
  { country: 'Estonia', iso: 'EE', dialCode: '+372' },
  { country: 'Eswatini', iso: 'SZ', dialCode: '+268', aliases: ['Swaziland'] },
  { country: 'Ethiopia', iso: 'ET', dialCode: '+251' },
  { country: 'Fiji', iso: 'FJ', dialCode: '+679' },
  { country: 'Finland', iso: 'FI', dialCode: '+358' },
  { country: 'France', iso: 'FR', dialCode: '+33' },
  { country: 'Gabon', iso: 'GA', dialCode: '+241' },
  { country: 'Gambia', iso: 'GM', dialCode: '+220' },
  { country: 'Georgia', iso: 'GE', dialCode: '+995' },
  { country: 'Germany', iso: 'DE', dialCode: '+49', aliases: ['Deutschland'] },
  { country: 'Ghana', iso: 'GH', dialCode: '+233' },
  { country: 'Gibraltar', iso: 'GI', dialCode: '+350' },
  { country: 'Greece', iso: 'GR', dialCode: '+30' },
  { country: 'Greenland', iso: 'GL', dialCode: '+299' },
  { country: 'Grenada', iso: 'GD', dialCode: '+1473' },
  { country: 'Guatemala', iso: 'GT', dialCode: '+502' },
  { country: 'Guinea', iso: 'GN', dialCode: '+224' },
  { country: 'Guinea-Bissau', iso: 'GW', dialCode: '+245' },
  { country: 'Guyana', iso: 'GY', dialCode: '+592' },
  { country: 'Haiti', iso: 'HT', dialCode: '+509' },
  { country: 'Honduras', iso: 'HN', dialCode: '+504' },
  { country: 'Hong Kong', iso: 'HK', dialCode: '+852' },
  { country: 'Hungary', iso: 'HU', dialCode: '+36' },
  { country: 'Iceland', iso: 'IS', dialCode: '+354' },
  { country: 'India', iso: 'IN', dialCode: '+91' },
  { country: 'Indonesia', iso: 'ID', dialCode: '+62' },
  { country: 'Iran', iso: 'IR', dialCode: '+98' },
  { country: 'Iraq', iso: 'IQ', dialCode: '+964' },
  { country: 'Ireland', iso: 'IE', dialCode: '+353' },
  { country: 'Israel', iso: 'IL', dialCode: '+972' },
  { country: 'Italy', iso: 'IT', dialCode: '+39' },
  { country: 'Jamaica', iso: 'JM', dialCode: '+1876' },
  { country: 'Japan', iso: 'JP', dialCode: '+81' },
  { country: 'Jordan', iso: 'JO', dialCode: '+962' },
  { country: 'Kazakhstan', iso: 'KZ', dialCode: '+7' },
  { country: 'Kenya', iso: 'KE', dialCode: '+254' },
  { country: 'Kiribati', iso: 'KI', dialCode: '+686' },
  { country: 'Kosovo', iso: 'XK', dialCode: '+383' },
  { country: 'Kuwait', iso: 'KW', dialCode: '+965' },
  { country: 'Kyrgyzstan', iso: 'KG', dialCode: '+996' },
  { country: 'Laos', iso: 'LA', dialCode: '+856' },
  { country: 'Latvia', iso: 'LV', dialCode: '+371' },
  { country: 'Lebanon', iso: 'LB', dialCode: '+961' },
  { country: 'Lesotho', iso: 'LS', dialCode: '+266' },
  { country: 'Liberia', iso: 'LR', dialCode: '+231' },
  { country: 'Libya', iso: 'LY', dialCode: '+218' },
  { country: 'Liechtenstein', iso: 'LI', dialCode: '+423' },
  { country: 'Lithuania', iso: 'LT', dialCode: '+370' },
  { country: 'Luxembourg', iso: 'LU', dialCode: '+352' },
  { country: 'Macau', iso: 'MO', dialCode: '+853' },
  { country: 'Madagascar', iso: 'MG', dialCode: '+261' },
  { country: 'Malawi', iso: 'MW', dialCode: '+265' },
  { country: 'Malaysia', iso: 'MY', dialCode: '+60' },
  { country: 'Maldives', iso: 'MV', dialCode: '+960' },
  { country: 'Mali', iso: 'ML', dialCode: '+223' },
  { country: 'Malta', iso: 'MT', dialCode: '+356' },
  { country: 'Marshall Islands', iso: 'MH', dialCode: '+692' },
  { country: 'Mauritania', iso: 'MR', dialCode: '+222' },
  { country: 'Mauritius', iso: 'MU', dialCode: '+230' },
  { country: 'Mexico', iso: 'MX', dialCode: '+52' },
  { country: 'Micronesia', iso: 'FM', dialCode: '+691' },
  { country: 'Moldova', iso: 'MD', dialCode: '+373' },
  { country: 'Monaco', iso: 'MC', dialCode: '+377' },
  { country: 'Mongolia', iso: 'MN', dialCode: '+976' },
  { country: 'Montenegro', iso: 'ME', dialCode: '+382' },
  { country: 'Morocco', iso: 'MA', dialCode: '+212' },
  { country: 'Mozambique', iso: 'MZ', dialCode: '+258' },
  { country: 'Myanmar', iso: 'MM', dialCode: '+95', aliases: ['Burma'] },
  { country: 'Namibia', iso: 'NA', dialCode: '+264' },
  { country: 'Nauru', iso: 'NR', dialCode: '+674' },
  { country: 'Nepal', iso: 'NP', dialCode: '+977' },
  { country: 'Netherlands', iso: 'NL', dialCode: '+31', aliases: ['Holland'] },
  { country: 'New Zealand', iso: 'NZ', dialCode: '+64' },
  { country: 'Nicaragua', iso: 'NI', dialCode: '+505' },
  { country: 'Niger', iso: 'NE', dialCode: '+227' },
  { country: 'Nigeria', iso: 'NG', dialCode: '+234' },
  { country: 'North Korea', iso: 'KP', dialCode: '+850' },
  { country: 'North Macedonia', iso: 'MK', dialCode: '+389' },
  { country: 'Norway', iso: 'NO', dialCode: '+47' },
  { country: 'Oman', iso: 'OM', dialCode: '+968' },
  { country: 'Pakistan', iso: 'PK', dialCode: '+92' },
  { country: 'Palau', iso: 'PW', dialCode: '+680' },
  { country: 'Palestine', iso: 'PS', dialCode: '+970' },
  { country: 'Panama', iso: 'PA', dialCode: '+507' },
  { country: 'Papua New Guinea', iso: 'PG', dialCode: '+675' },
  { country: 'Paraguay', iso: 'PY', dialCode: '+595' },
  { country: 'Peru', iso: 'PE', dialCode: '+51' },
  { country: 'Philippines', iso: 'PH', dialCode: '+63' },
  { country: 'Poland', iso: 'PL', dialCode: '+48' },
  { country: 'Portugal', iso: 'PT', dialCode: '+351' },
  { country: 'Qatar', iso: 'QA', dialCode: '+974' },
  { country: 'Romania', iso: 'RO', dialCode: '+40' },
  { country: 'Russia', iso: 'RU', dialCode: '+7' },
  { country: 'Rwanda', iso: 'RW', dialCode: '+250' },
  { country: 'Saint Kitts and Nevis', iso: 'KN', dialCode: '+1869' },
  { country: 'Saint Lucia', iso: 'LC', dialCode: '+1758' },
  { country: 'Saint Vincent and the Grenadines', iso: 'VC', dialCode: '+1784' },
  { country: 'Samoa', iso: 'WS', dialCode: '+685' },
  { country: 'San Marino', iso: 'SM', dialCode: '+378' },
  { country: 'São Tomé and Príncipe', iso: 'ST', dialCode: '+239' },
  { country: 'Saudi Arabia', iso: 'SA', dialCode: '+966' },
  { country: 'Senegal', iso: 'SN', dialCode: '+221' },
  { country: 'Serbia', iso: 'RS', dialCode: '+381' },
  { country: 'Seychelles', iso: 'SC', dialCode: '+248' },
  { country: 'Sierra Leone', iso: 'SL', dialCode: '+232' },
  { country: 'Singapore', iso: 'SG', dialCode: '+65' },
  { country: 'Slovakia', iso: 'SK', dialCode: '+421' },
  { country: 'Slovenia', iso: 'SI', dialCode: '+386' },
  { country: 'Solomon Islands', iso: 'SB', dialCode: '+677' },
  { country: 'Somalia', iso: 'SO', dialCode: '+252' },
  { country: 'South Africa', iso: 'ZA', dialCode: '+27' },
  { country: 'South Korea', iso: 'KR', dialCode: '+82' },
  { country: 'South Sudan', iso: 'SS', dialCode: '+211' },
  { country: 'Spain', iso: 'ES', dialCode: '+34' },
  { country: 'Sri Lanka', iso: 'LK', dialCode: '+94' },
  { country: 'Sudan', iso: 'SD', dialCode: '+249' },
  { country: 'Suriname', iso: 'SR', dialCode: '+597' },
  { country: 'Sweden', iso: 'SE', dialCode: '+46' },
  { country: 'Switzerland', iso: 'CH', dialCode: '+41' },
  { country: 'Syria', iso: 'SY', dialCode: '+963' },
  { country: 'Taiwan', iso: 'TW', dialCode: '+886' },
  { country: 'Tajikistan', iso: 'TJ', dialCode: '+992' },
  { country: 'Tanzania', iso: 'TZ', dialCode: '+255' },
  { country: 'Thailand', iso: 'TH', dialCode: '+66' },
  { country: 'Timor-Leste', iso: 'TL', dialCode: '+670' },
  { country: 'Togo', iso: 'TG', dialCode: '+228' },
  { country: 'Tonga', iso: 'TO', dialCode: '+676' },
  { country: 'Trinidad and Tobago', iso: 'TT', dialCode: '+1868' },
  { country: 'Tunisia', iso: 'TN', dialCode: '+216' },
  { country: 'Türkiye', iso: 'TR', dialCode: '+90', aliases: ['Turkey', 'Turkiye'] },
  { country: 'Turkmenistan', iso: 'TM', dialCode: '+993' },
  { country: 'Tuvalu', iso: 'TV', dialCode: '+688' },
  { country: 'Uganda', iso: 'UG', dialCode: '+256' },
  { country: 'Ukraine', iso: 'UA', dialCode: '+380' },
  { country: 'United Arab Emirates', iso: 'AE', dialCode: '+971', aliases: ['UAE', 'Dubai'] },
  { country: 'United Kingdom', iso: 'GB', dialCode: '+44', aliases: ['UK', 'Britain', 'England', 'Scotland', 'Wales'] },
  { country: 'United States', iso: 'US', dialCode: '+1', aliases: ['USA', 'America'] },
  { country: 'Uruguay', iso: 'UY', dialCode: '+598' },
  { country: 'Uzbekistan', iso: 'UZ', dialCode: '+998' },
  { country: 'Vanuatu', iso: 'VU', dialCode: '+678' },
  { country: 'Vatican City', iso: 'VA', dialCode: '+379' },
  { country: 'Venezuela', iso: 'VE', dialCode: '+58' },
  { country: 'Vietnam', iso: 'VN', dialCode: '+84' },
  { country: 'Yemen', iso: 'YE', dialCode: '+967' },
  { country: 'Zambia', iso: 'ZM', dialCode: '+260' },
  { country: 'Zimbabwe', iso: 'ZW', dialCode: '+263' },
];

export function filterCountryCallingCodes(
  query: string
): readonly CountryCallingCode[] {
  const q = query.trim().toLowerCase();
  if (!q) return COUNTRY_CALLING_CODES;
  const qDigits = q.replace(/[^\d+]/g, '');
  return COUNTRY_CALLING_CODES.filter((item) => {
    if (item.country.toLowerCase().includes(q)) return true;
    if (item.iso.toLowerCase() === q || item.iso.toLowerCase().includes(q)) return true;
    if (item.dialCode.toLowerCase().includes(q)) return true;
    if (qDigits && item.dialCode.includes(qDigits)) return true;
    if (item.aliases?.some((a) => a.toLowerCase().includes(q))) return true;
    return false;
  });
}

export function applyDialCodeToPhoneInput(
  currentValue: string,
  dialCode: string
): string {
  const trimmed = currentValue.trim();
  if (!trimmed) return dialCode;

  if (trimmed.startsWith('0')) {
    const localDigits = trimmed.replace(/\D/g, '').replace(/^0+/, '');
    return localDigits ? `${dialCode}${localDigits}` : dialCode;
  }

  if (trimmed.startsWith('+0')) {
    const localDigits = trimmed.slice(1).replace(/\D/g, '').replace(/^0+/, '');
    return localDigits ? `${dialCode}${localDigits}` : dialCode;
  }

  if (trimmed.startsWith('+')) {
    const sepIdx = trimmed.search(/[-\s]/);
    if (sepIdx > 0) {
      const localDigits = trimmed
        .slice(sepIdx + 1)
        .replace(/\D/g, '')
        .replace(/^0+/, '');
      return localDigits ? `${dialCode}${localDigits}` : dialCode;
    }

    const digits = trimmed.slice(1).replace(/\D/g, '');
    const matchingPrefix = COUNTRY_CALLING_CODES.map((c) => c.dialCode.slice(1))
      .sort((a, b) => b.length - a.length)
      .find((prefix) => digits.startsWith(prefix));
    if (matchingPrefix) {
      const localDigits = digits.slice(matchingPrefix.length).replace(/^0+/, '');
      return localDigits ? `${dialCode}${localDigits}` : dialCode;
    }
    return dialCode;
  }

  const digits = trimmed.replace(/\D/g, '').replace(/^0+/, '');
  return digits ? `${dialCode}${digits}` : dialCode;
}
