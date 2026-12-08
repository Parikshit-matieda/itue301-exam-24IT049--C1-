/**
 * MediSlot fee rule (mirrored on the Express server):
 * an in-person visit is charged the doctor's full consultation fee,
 * a video consultation gets a 10% discount, rounded to the nearest rupee.
 */
export const VIDEO_DISCOUNT_RATE = 0.1;

export function calculatePayableFee(consultationFee, visitType) {
  const fee = Number(consultationFee);
  if (!Number.isFinite(fee)) return 0;
  if (visitType !== 'video') return Math.round(fee);
  return Math.round(fee * (1 - VIDEO_DISCOUNT_RATE));
}
