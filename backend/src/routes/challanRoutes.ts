import { Router } from 'express';
import { body } from 'express-validator';
import { 
  getChallans, 
  getChallanDetails, 
  createChallan, 
  updateChallanStatus 
} from '../controllers/challanController';
import { authenticate, authorizeRoles } from '../middleware/authMiddleware';
import { validateRequest } from '../middleware/validationMiddleware';

const router = Router();

// Secure all endpoints
router.use(authenticate);

router.get('/', getChallans);
router.get('/:id', getChallanDetails);

router.post(
  '/',
  authorizeRoles('Admin', 'Sales'),
  [
    body('customerId').isInt().withMessage('Valid customer ID is required.'),
    body('status')
      .isIn(['Draft', 'Confirmed'])
      .withMessage('Initial challan status must be Draft or Confirmed.'),
    body('items').isArray({ min: 1 }).withMessage('At least one item is required in the challan.'),
    body('items.*.productId').isInt().withMessage('Product ID must be an integer.'),
    body('items.*.quantity').isInt({ min: 1 }).withMessage('Quantity must be at least 1.'),
    validateRequest
  ],
  createChallan
);

router.put(
  '/:id/status',
  authorizeRoles('Admin', 'Sales', 'Accounts'),
  [
    body('status')
      .isIn(['Confirmed', 'Cancelled'])
      .withMessage('Requested status must be Confirmed or Cancelled.'),
    validateRequest
  ],
  updateChallanStatus
);

export default router;
