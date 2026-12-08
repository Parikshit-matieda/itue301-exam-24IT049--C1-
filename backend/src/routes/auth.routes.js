import { Router } from 'express';
import { login, register } from '../controllers/authController.js';

const router = Router();

// POST /api/v1/auth/register  (public, patient accounts only)
router.post('/register', register);

// POST /api/v1/auth/login
router.post('/login', login);

export default router;
