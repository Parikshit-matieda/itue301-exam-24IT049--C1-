export const VIDEO_DISCOUNT_RATE = 0.1;

/**
 * Mirrors frontend/src/utils/fee.js so the displayed fee and the stored fee
 * cannot drift apart. In-person = full consultation fee, video = 10% off.
 */
export function calculatePayableFee(consultationFee, visitType) {
  const fee = Number(consultationFee);
  if (!Number.isFinite(fee)) return 0;
  if (visitType !== 'video') return Math.round(fee);
  return Math.round(fee * (1 - VIDEO_DISCOUNT_RATE));
}
