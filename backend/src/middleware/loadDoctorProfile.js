import { User } from '../models/User.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { httpError } from '../utils/httpError.js';

/**
 * After authGuard + authorize('doctor'): resolves the Doctor document linked
 * to the signed-in user and exposes it as req.doctorId.
 */
export const loadDoctorProfile = asyncHandler(async (req, _res, next) => {
  const user = await User.findById(req.user.id);
  if (!user?.doctorId) {
    throw httpError(404, 'No doctor profile is linked to this account.');
  }
  req.doctorId = user.doctorId;
  next();
});

export default loadDoctorProfile;
