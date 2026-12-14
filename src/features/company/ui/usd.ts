// USD amounts with 2 to 4 decimals, like the prototype's company pages.
export function usdFormat(intlLocale: string): (v: number) => string {
  const nf = new Intl.NumberFormat(intlLocale, { style: "currency", currency: "USD", minimumFractionDigits: 2, maximumFractionDigits: 4 });
  return (v) => nf.format(v);
}
