// Arabic keyboards type ٠١٢٣ (and Persian ۰۱۲۳). Turn them into 0123 so every
// number field accepts them and shows the same digits as the rest of the site.
export const toLatinDigits = (value: string): string =>
  value
    .replace(/[٠-٩]/g, d => String(d.charCodeAt(0) - 0x0660))
    .replace(/[۰-۹]/g, d => String(d.charCodeAt(0) - 0x06f0))
    .replace(/[٫,]/g, '.');

/** Keep only digits (and one decimal point when allowed). */
export const cleanNumberInput = (value: string, allowDecimal = false): string => {
  const latin = toLatinDigits(value);
  if (!allowDecimal) return latin.replace(/[^0-9]/g, '');
  const [whole, ...rest] = latin.replace(/[^0-9.]/g, '').split('.');
  return rest.length ? `${whole}.${rest.join('')}` : whole;
};
