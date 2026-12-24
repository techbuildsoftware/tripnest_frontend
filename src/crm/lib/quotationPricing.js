/** Same formula as the server: (services + markup) - discount + tax. */
export function finalisePricing(quotation, subtotal, totalCost) {
  const value = Math.max(0, Number(quotation.discountValue) || 0);
  const discountAmount = Math.min(subtotal, Math.round(quotation.discountType === 'percentage' ? (subtotal * value) / 100 : value));
  const net = subtotal - discountAmount;
  const taxAmount = Math.round((net * Math.min(100, Math.max(0, Number(quotation.taxPercent) || 0))) / 100);
  const profit = net - totalCost;
  return { subtotal, discountAmount, taxAmount, totalSelling: net + taxAmount, markup: profit, margin: net > 0 ? Number(((profit / net) * 100).toFixed(2)) : 0 };
}
