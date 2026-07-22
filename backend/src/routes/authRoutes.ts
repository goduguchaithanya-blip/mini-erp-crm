import { Router } from 'express';
import { body } from 'express-validator';
import { login, register, getMe } from '../controllers/authController';
import { authenticate, authorizeRoles } from '../middleware/authMiddleware';
import { validateRequest } from '../middleware/validationMiddleware';

const router = Router();

router.post(
  '/login',
  [
    body('loginIdentifier').trim().notEmpty().withMessage('Username or email is required.'),
    body('password').notEmpty().withMessage('Password is required.'),
    validateRequest
  ],
  login
);

router.post(
  '/register',
  authenticate,
  authorizeRoles('Admin'),
  [
    body('username')
      .trim()
      .isLength({ min: 3, max: 50 })
      .withMessage('Username must be between 3 and 50 characters.')
      .matches(/^[a-zA-Z0-9_]+$/)
      .withMessage('Username can only contain alphanumeric characters and underscores.'),
    body('email').trim().isEmail().withMessage('Please provide a valid email address.'),
    body('password')
      .isLength({ min: 6 })
      .withMessage('Password must be at least 6 characters long.'),
    body('role')
      .isIn(['Admin', 'Sales', 'Warehouse', 'Accounts'])
      .withMessage('Role must be Admin, Sales, Warehouse, or Accounts.'),
    validateRequest
  ],
  register
);

router.get('/me', authenticate, getMe);

export default router;
