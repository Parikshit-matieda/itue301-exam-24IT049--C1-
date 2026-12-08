/**
 * Role gate. Must run after authGuard.
 * authorize('doctor') -> a patient token gets a 403, not a 401.
 */
export function authorize(...roles) {
  return function authorizeRoles(req, res, next) {
    if (!req.user) {
      return res
        .status(401)
        .json({ success: false, message: 'Authentication required. Please sign in.' });
    }

    if (!roles.includes(req.user.role)) {
      return res.status(403).json({
        success: false,
        message: `This action is restricted to ${roles.join(' / ')} accounts.`,
      });
    }

    return next();
  };
}

export default authorize;
