import jwt from 'jsonwebtoken';
import { User } from '../models/User.js';
import { env } from '../config/env.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { httpError } from '../utils/httpError.js';

/**
 * POST /api/v1/auth/register
 * body: { name, email, password } -> 201 { success, token, user }
 * Public, and always creates a patient: a `role` in the body is ignored.
 */
export const register = asyncHandler(async (req, res) => {
  const { name, email, password } = req.body ?? {};
  const errors = [];

  if (!name || String(name).trim().length < 2) {
    errors.push('name must be at least 2 characters.');
  }
  if (!email) {
    errors.push('email is required.');
  }
  if (!password) {
    errors.push('password is required.');
  } else if (String(password).length < 8) {
    errors.push('password must be at least 8 characters.');
  }

  if (errors.length > 0) throw httpError(400, errors.join(' '));

  const normalizedEmail = String(email).toLowerCase().trim();
  if (await User.exists({ email: normalizedEmail })) {
    throw httpError(409, 'An account with that email already exists.');
  }

  const user = await User.create({
    name: String(name).trim(),
    email: normalizedEmail,
    passwordHash: await User.hashPassword(String(password)),
    role: 'patient', // self-registration can never create a doctor account
  });

  const token = jwt.sign({ sub: String(user._id), role: user.role }, env.jwtSecret, {
    expiresIn: env.jwtExpiresIn,
  });

  res.status(201).json({ success: true, token, user: user.toJSON() });
});

/**
 * POST /api/v1/auth/login
 * body: { email, password } -> { success, token, user }
 */
export const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body ?? {};

  if (!email || !password) {
    throw httpError(400, 'Email and password are both required.');
  }

  const user = await User.findOne({ email: String(email).toLowerCase().trim() }).select(
    '+passwordHash'
  );

  // Same message for "no such user" and "wrong password" on purpose.
  const passwordMatches = user ? await user.verifyPassword(String(password)) : false;
  if (!user || !passwordMatches) {
    throw httpError(401, 'Invalid email or password.');
  }

  const token = jwt.sign({ sub: String(user._id), role: user.role }, env.jwtSecret, {
    expiresIn: env.jwtExpiresIn,
  });

  res.status(200).json({ success: true, token, user: user.toJSON() });
});
