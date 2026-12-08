import { Doctor } from '../models/Doctor.js';
import { asyncHandler } from '../utils/asyncHandler.js';

/**
 * GET /api/v1/doctors
 * Public directory listing; the booking form uses this to fill its select.
 */
export const listDoctors = asyncHandler(async (req, res) => {
  const doctors = await Doctor.find({})
    .select('name specialization consultationFee isAvailable')
    .sort({ name: 1 })
    .lean();

  res.status(200).json({ success: true, count: doctors.length, doctors });
});
