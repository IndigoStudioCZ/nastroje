// Čistá mzda: orientační výpočet pro běžný pracovní poměr v ČR. Čistá funkce bez DOM;
// sazby, hranice a slevy jsou referenční data (/tools/data/cz-mzda-<rok>.json) a předávají se
// jako argument, takže nový rok = jen nový soubor s daty. Testovací příklady ve vectors.json.

/**
 * @param {{ gross: number, declaration: 'yes' | 'no' }} input hrubá měsíční mzda, podepsané prohlášení poplatníka
 * @param {{ socialInsuranceRate: number, healthInsuranceRate: number, taxBaseRounding: number,
 *   taxRate: number, higherTaxRate: number, higherTaxThreshold: number, taxpayerDiscount: number }} data
 * @returns {{ gross: number, socialInsurance: number, healthInsurance: number, taxBase: number,
 *   tax: number, discount: number, taxAdvance: number, net: number }}
 */
export function netSalary({ gross, declaration }, data) {
  const pay = Math.max(0, gross);
  // pojistné zaměstnance se zaokrouhluje na celé koruny nahoru
  const socialInsurance = Math.ceil(pay * data.socialInsuranceRate);
  const healthInsurance = Math.ceil(pay * data.healthInsuranceRate);
  // základ pro zálohu na daň: celé stokoruny nahoru
  const taxBase = Math.ceil(pay / data.taxBaseRounding) * data.taxBaseRounding;
  // 15 % do hranice (3× průměrná mzda), 23 % z části nad ní; záloha na celé koruny nahoru
  const tax = Math.ceil(
    Math.min(taxBase, data.higherTaxThreshold) * data.taxRate +
    Math.max(0, taxBase - data.higherTaxThreshold) * data.higherTaxRate,
  );
  const discount = declaration === 'yes' ? data.taxpayerDiscount : 0;
  // sleva sníží zálohu nejvýš na nulu (bez dětí není daňový bonus)
  const taxAdvance = Math.max(0, tax - discount);
  return {
    gross: pay,
    socialInsurance,
    healthInsurance,
    taxBase,
    tax,
    discount,
    taxAdvance,
    net: pay - socialInsurance - healthInsurance - taxAdvance,
  };
}

// Rok, podle kterého se počítá: nejnovější rok s daty, který už začal (dnes ≥ 1. 1. roku).
// Před prvním rokem s daty vrátí ten první. years jako text ("2026", "2027"), today "RRRR-MM-DD".
export function dataYear(years, today) {
  const sorted = [...years].sort();
  return sorted.filter(year => `${year}-01-01` <= today).pop() ?? sorted[0];
}
