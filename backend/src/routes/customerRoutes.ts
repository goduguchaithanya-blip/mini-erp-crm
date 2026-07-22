import { Router } from 'express';
import { body } from 'express-validator';
import { 
  getCustomers, 
  getCustomerDetails, 
  createCustomer, 
  updateCustomer, 
  deleteCustomer,
  addFollowUpNote
} from '../controllers/customerController';
import { authenticate, authorizeRoles } from '../middleware/authMiddleware';
import { validateRequest } from '../middleware/validationMiddleware';

const router = Router();

// All routes here require authentication
router.use(authenticate);

router.get('/', getCustomers);
router.get('/:id', getCustomerDetails);

router.post(
  '/',
  authorizeRoles('Admin', 'Sales', 'Accounts'),
  [
    body('name').trim().notEmpty().withMessage('Customer name is required.'),
    body('mobile').trim().notEmpty().withMessage('Mobile number is required.'),
    body('email').trim().isEmail().withMessage('Valid email is required.'),
    body('business_name').trim().notEmpty().withMessage('Business name is required.'),
    body('customer_type')
      .isIn(['Retail', 'Wholesale', 'Distributor'])
      .withMessage('Customer type must be Retail, Wholesale, or Distributor.'),
    body('address').trim().notEmpty().withMessage('Address is required.'),
    body('status')
      .isIn(['Lead', 'Active', 'Inactive'])
      .withMessage('Status must be Lead, Active, or Inactive.'),
    body('follow_up_date')
      .optional({ nullable: true, checkFalsy: true })
      .isISO8601()
      .withMessage('Follow-up date must be a valid ISO date.'),
    body('notes').optional().trim(),
    validateRequest
  ],
  createCustomer
);

router.put(
  '/:id',
  authorizeRoles('Admin', 'Sales', 'Accounts'),
  [
    body('name').trim().notEmpty().withMessage('Customer name is required.'),
    body('mobile').trim().notEmpty().withMessage('Mobile number is required.'),
    body('email').trim().isEmail().withMessage('Valid email is required.'),
    body('business_name').trim().notEmpty().withMessage('Business name is required.'),
    body('customer_type')
      .isIn(['Retail', 'Wholesale', 'Distributor'])
      .withMessage('Customer type must be Retail, Wholesale, or Distributor.'),
    body('address').trim().notEmpty().withMessage('Address is required.'),
    body('status')
      .isIn(['Lead', 'Active', 'Inactive'])
      .withMessage('Status must be Lead, Active, or Inactive.'),
    body('follow_up_date')
      .optional({ nullable: true, checkFalsy: true })
      .isISO8601()
      .withMessage('Follow-up date must be a valid ISO date.'),
    body('notes').optional().trim(),
    validateRequest
  ],
  updateCustomer
);

router.delete('/:id', authorizeRoles('Admin'), deleteCustomer);

router.post(
  '/:id/notes',
  authorizeRoles('Admin', 'Sales', 'Accounts'),
  [
    body('note').trim().notEmpty().withMessage('Note text is required.'),
    body('followUpDate')
      .optional({ nullable: true, checkFalsy: true })
      .isISO8601()
      .withMessage('Follow-up date must be a valid ISO date.'),
    validateRequest
  ],
  addFollowUpNote
);

export default router;
