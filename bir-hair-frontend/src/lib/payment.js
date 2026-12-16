export function calcPaymentBreakdown(baseAmount, feePercent = 0) {
  const base = Math.max(0, Number(baseAmount) || 0);
  const percent = Math.max(0, Number(feePercent) || 0);
  const feeAmount = Math.round((base * percent / 100 + Number.EPSILON) * 100) / 100;
  return {
    baseAmount: Math.round((base + Number.EPSILON) * 100) / 100,
    feePercent: percent,
    feeAmount,
    payableAmount: Math.round((base + feeAmount + Number.EPSILON) * 100) / 100,
  };
}

export function prettyLink(value) {
  try {
    const url = new URL(value);
    return `${url.host}${url.pathname}`;
  } catch {
    return value || '';
  }
}
