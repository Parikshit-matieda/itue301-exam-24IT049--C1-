import { Router } from 'express';
import { listDoctors, toggleAvailability } from '../controllers/doctorController.js';
import { authGuard } from '../middleware/authGuard.js';
import { authorize } from '../middleware/authorize.js';
import { loadDoctorProfile } from '../middleware/loadDoctorProfile.js';

const router = Router();

// GET /api/v1/doctors  (public, cached for 60 s)
router.get('/', listDoctors);

// PATCH /api/v1/doctors/:id  (doctor, own record only — invalidates the cache)
router.patch('/:id', authGuard, authorize('doctor'), loadDoctorProfile, toggleAvailability);

export default router;
