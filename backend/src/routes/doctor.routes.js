import { Router } from 'express';
import { listDoctors } from '../controllers/doctorController.js';

const router = Router();

// GET /api/v1/doctors  (public)
router.get('/', listDoctors);

export default router;
