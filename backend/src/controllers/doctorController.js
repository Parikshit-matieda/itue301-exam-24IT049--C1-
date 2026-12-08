import mongoose from 'mongoose';
import { Doctor } from '../models/Doctor.js';
import { CACHE_KEYS, doctorsCache, invalidateDoctorsCache } from '../config/cache.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { httpError } from '../utils/httpError.js';

const PUBLIC_FIELDS = 'name specialization consultationFee isAvailable';

/**
 * GET /api/v1/doctors  (public)
 * Served from the 60-second cache when possible; `X-Cache` reports MISS/HIT.
 */
export const listDoctors = asyncHandler(async (req, res) => {
  const cached = doctorsCache.get(CACHE_KEYS.DOCTORS_ALL);
  if (cached) {
    res.set('X-Cache', 'HIT');
    return res.status(200).json({ success: true, count: cached.length, doctors: cached });
  }

  const doctors = await Doctor.find({}).select(PUBLIC_FIELDS).sort({ name: 1 }).lean();
  doctorsCache.set(CACHE_KEYS.DOCTORS_ALL, doctors);

  res.set('X-Cache', 'MISS');
  return res.status(200).json({ success: true, count: doctors.length, doctors });
});

/**
 * PATCH /api/v1/doctors/:id  (doctor, own record only)
 * body: { isAvailable: boolean } — also invalidates the directory cache.
 */
export const toggleAvailability = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const { isAvailable } = req.body ?? {};

  if (!mongoose.isValidObjectId(id)) throw httpError(400, ':id is not a valid doctor id.');
  if (String(req.doctorId) !== String(id)) {
    throw httpError(403, 'You can only change your own availability.');
  }
  if (typeof isAvailable !== 'boolean') {
    throw httpError(400, 'isAvailable must be true or false.');
  }

  const doctor = await Doctor.findById(id);
  if (!doctor) throw httpError(404, 'Doctor not found.');

  doctor.isAvailable = isAvailable;
  await doctor.save();

  // Task 5: a toggle must be visible to patients immediately, not after the TTL.
  invalidateDoctorsCache();

  res.set('X-Cache', 'INVALIDATED');
  res.status(200).json({
    success: true,
    doctor: {
      id: doctor._id,
      name: doctor.name,
      specialization: doctor.specialization,
      consultationFee: doctor.consultationFee,
      isAvailable: doctor.isAvailable,
    },
  });
});
