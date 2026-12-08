import { Router } from 'express';
import {
  cancelAppointment,
  createAppointment,
  listDoctorAppointments,
  listMyAppointments,
  updateAppointmentStatus,
} from '../controllers/appointmentController.js';
import { authGuard } from '../middleware/authGuard.js';
import { authorize } from '../middleware/authorize.js';
import { validateAppointment } from '../middleware/validateAppointment.js';
import { loadDoctorProfile } from '../middleware/loadDoctorProfile.js';

const router = Router();

// Every appointment route needs a token.
router.use(authGuard);

// Patient routes.
router.post('/', authorize('patient'), validateAppointment, createAppointment);
router.get('/my', authorize('patient'), listMyAppointments);
router.patch('/:id/cancel', authorize('patient'), cancelAppointment);

// Doctor routes.
router.get('/', authorize('doctor'), loadDoctorProfile, listDoctorAppointments);
router.patch('/:id/status', authorize('doctor'), loadDoctorProfile, updateAppointmentStatus);

export default router;
