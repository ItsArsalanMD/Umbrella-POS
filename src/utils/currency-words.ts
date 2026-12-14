/*
 * Project: Umbrella-POS
 * Client-side SAR/Halalas currency-in-words matching CurrencyWordsService.cs
 */

const ONES = [
  '',
  'One',
  'Two',
  'Three',
  'Four',
  'Five',
  'Six',
  'Seven',
  'Eight',
  'Nine',
  'Ten',
  'Eleven',
  'Twelve',
  'Thirteen',
  'Fourteen',
  'Fifteen',
  'Sixteen',
  'Seventeen',
  'Eighteen',
  'Nineteen',
];

const TENS = [
  '',
  '',
  'Twenty',
  'Thirty',
  'Forty',
  'Fifty',
  'Sixty',
  'Seventy',
  'Eighty',
  'Ninety',
];

function convertWholeNumberInternational(num: number): string {
  if (num === 0) return '';
  if (num < 20) return `${ONES[num]} `;
  if (num < 100) {
    return `${TENS[Math.floor(num / 10)]} ${convertWholeNumberInternational(num % 10)}`;
  }
  if (num < 1000) {
    return `${ONES[Math.floor(num / 100)]} Hundred ${convertWholeNumberInternational(num % 100)}`;
  }
  if (num < 1_000_000) {
    return `${convertWholeNumberInternational(Math.floor(num / 1000))}Thousand ${convertWholeNumberInternational(num % 1000)}`;
  }
  if (num < 1_000_000_000) {
    return `${convertWholeNumberInternational(Math.floor(num / 1_000_000))}Million ${convertWholeNumberInternational(num % 1_000_000)}`;
  }
  if (num < 1_000_000_000_000) {
    return `${convertWholeNumberInternational(Math.floor(num / 1_000_000_000))}Billion ${convertWholeNumberInternational(num % 1_000_000_000)}`;
  }
  return `${convertWholeNumberInternational(Math.floor(num / 1_000_000_000_000))}Trillion ${convertWholeNumberInternational(num % 1_000_000_000_000)}`;
}

/**
 * Converts a numeric amount to Saudi Riyal(s) and Halala(s) in words.
 * Matches CurrencyWordsService.ConvertToSaudiRiyals in C#.
 */
export function toSaudiRiyalsInWords(amount: number | string | null | undefined): string {
  const numeric = typeof amount === 'string' ? Number(amount) : amount;
  if (numeric === null || numeric === undefined || !Number.isFinite(numeric) || numeric <= 0) {
    return 'Saudi Riyals Zero Only';
  }

  // Round to 2 decimal places (AwayFromZero parity for positive numbers)
  const rounded = Math.round((numeric + Number.EPSILON) * 100) / 100;
  let whole = Math.floor(rounded);
  let halalas = Math.round((rounded - whole) * 100);

  if (halalas >= 100) {
    whole += Math.floor(halalas / 100);
    halalas %= 100;
  }

  let wholeWords = convertWholeNumberInternational(whole).trim();
  if (!wholeWords) {
    wholeWords = 'Zero';
  }

  const riyalUnit = whole === 1 ? 'Saudi Riyal' : 'Saudi Riyals';
  let result = `${riyalUnit} ${wholeWords}`;

  if (halalas > 0) {
    const halalaWords = convertWholeNumberInternational(halalas).trim();
    const halalaUnit = halalas === 1 ? 'Halala' : 'Halalas';
    result = `${result} and ${halalaWords} ${halalaUnit}`;
  }

  return `${result} Only`;
}

const CURRENCY_WORD_UNITS: Record<
  string,
  { majorSingular: string; majorPlural: string; minorSingular: string; minorPlural: string }
> = {
  SAR: {
    majorSingular: 'Saudi Riyal',
    majorPlural: 'Saudi Riyals',
    minorSingular: 'Halala',
    minorPlural: 'Halalas',
  },
  INR: {
    majorSingular: 'Indian Rupee',
    majorPlural: 'Indian Rupees',
    minorSingular: 'Paisa',
    minorPlural: 'Paise',
  },
  USD: {
    majorSingular: 'US Dollar',
    majorPlural: 'US Dollars',
    minorSingular: 'Cent',
    minorPlural: 'Cents',
  },
  AED: {
    majorSingular: 'UAE Dirham',
    majorPlural: 'UAE Dirhams',
    minorSingular: 'Fil',
    minorPlural: 'Fils',
  },
  EUR: {
    majorSingular: 'Euro',
    majorPlural: 'Euros',
    minorSingular: 'Cent',
    minorPlural: 'Cents',
  },
  GBP: {
    majorSingular: 'Pound Sterling',
    majorPlural: 'Pounds Sterling',
    minorSingular: 'Penny',
    minorPlural: 'Pence',
  },
};

export function formatCurrencyWords(
  amount: number | string | null | undefined,
  currencyCode: string = 'SAR'
): string {
  const code = (currencyCode || 'SAR').trim().toUpperCase();
  if (code === 'SAR') {
    return toSaudiRiyalsInWords(amount);
  }

  const units = CURRENCY_WORD_UNITS[code] ?? {
    majorSingular: code,
    majorPlural: code,
    minorSingular: 'Cent',
    minorPlural: 'Cents',
  };

  const numeric = typeof amount === 'string' ? Number(amount) : amount;
  if (numeric === null || numeric === undefined || !Number.isFinite(numeric) || numeric <= 0) {
    return `${units.majorPlural} Zero Only`;
  }

  const rounded = Math.round((numeric + Number.EPSILON) * 100) / 100;
  let whole = Math.floor(rounded);
  let minor = Math.round((rounded - whole) * 100);

  if (minor >= 100) {
    whole += Math.floor(minor / 100);
    minor %= 100;
  }

  let wholeWords = convertWholeNumberInternational(whole).trim();
  if (!wholeWords) {
    wholeWords = 'Zero';
  }

  const majorUnit = whole === 1 ? units.majorSingular : units.majorPlural;
  let result = `${majorUnit} ${wholeWords}`;

  if (minor > 0) {
    const minorWords = convertWholeNumberInternational(minor).trim();
    const minorUnit = minor === 1 ? units.minorSingular : units.minorPlural;
    result = `${result} and ${minorWords} ${minorUnit}`;
  }

  return `${result} Only`;
}
