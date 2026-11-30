/**
 * Formats an amount in cents the Belgian way: "€ 1.234,56".
 */
export function formatEuro(cents: number): string {
  const euros = Math.floor(cents / 100);
  const rest = cents % 100;
  const grouped = euros.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ".");
  return `€ ${grouped},${rest.toString().padStart(2, "0")}`;
}

/**
 * Parses the output of formatEuro back to cents.
 */
export function parseEuro(text: string): number {
  const match = /^€ (-?[\d.]+),(\d{2})$/.exec(text);
  if (!match) throw new Error(`Not a euro amount: ${text}`);
  const euros = Number(match[1].replace(/\./g, ""));
  return euros * 100 + Number(match[2]);
}
