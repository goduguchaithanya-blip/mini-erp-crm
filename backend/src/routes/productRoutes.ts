import { Router } from 'express';
import { body } from 'express-validator';
import multer from 'multer';
import path from 'path';
import fs from 'fs';
import { 
  getProducts, 
  getProductDetails, 
  createProduct, 
  updateProduct, 
  deleteProduct,
  getProductLogs
} from '../controllers/productController';
import { authenticate, authorizeRoles } from '../middleware/authMiddleware';
import { validateRequest } from '../middleware/validationMiddleware';

// Ensure uploads folder exists
const uploadDir = path.join(__dirname, '../../../uploads');
if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true });
}

// Multer Storage Configuration
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, uploadDir);
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    cb(null, file.fieldname + '-' + uniqueSuffix + path.extname(file.originalname));
  }
});

const upload = multer({ 
  storage,
  limits: { fileSize: 2 * 1024 * 1024 }, // 2MB Limit
  fileFilter: (req, file, cb) => {
    const filetypes = /jpeg|jpg|png|webp/;
    const extname = filetypes.test(path.extname(file.originalname).toLowerCase());
    const mimetype = filetypes.test(file.mimetype);
    if (mimetype && extname) {
      return cb(null, true);
    }
    cb(new Error('Only images (jpg, jpeg, png, webp) are allowed.'));
  }
});

const router = Router();

// Secure all endpoints
router.use(authenticate);

router.get('/', getProducts);
router.get('/:id', getProductDetails);
router.get('/:id/stock-logs', getProductLogs);

router.post(
  '/',
  authorizeRoles('Admin', 'Warehouse'),
  upload.single('image'),
  [
    body('name').trim().notEmpty().withMessage('Product name is required.'),
    body('sku').trim().notEmpty().withMessage('SKU code is required.'),
    body('category').trim().notEmpty().withMessage('Category is required.'),
    body('unit_price')
      .isFloat({ min: 0 })
      .withMessage('Unit price must be a non-negative number.'),
    body('current_stock')
      .isInt({ min: 0 })
      .withMessage('Current stock must be a non-negative integer.'),
    body('minimum_stock_alert')
      .isInt({ min: 0 })
      .withMessage('Minimum stock alert must be a non-negative integer.'),
    body('warehouse_location').trim().notEmpty().withMessage('Warehouse location is required.'),
    validateRequest
  ],
  createProduct
);

router.put(
  '/:id',
  authorizeRoles('Admin', 'Warehouse'),
  upload.single('image'),
  [
    body('name').trim().notEmpty().withMessage('Product name is required.'),
    body('sku').trim().notEmpty().withMessage('SKU code is required.'),
    body('category').trim().notEmpty().withMessage('Category is required.'),
    body('unit_price')
      .isFloat({ min: 0 })
      .withMessage('Unit price must be a non-negative number.'),
    body('current_stock')
      .isInt({ min: 0 })
      .withMessage('Current stock must be a non-negative integer.'),
    body('minimum_stock_alert')
      .isInt({ min: 0 })
      .withMessage('Minimum stock alert must be a non-negative integer.'),
    body('warehouse_location').trim().notEmpty().withMessage('Warehouse location is required.'),
    validateRequest
  ],
  updateProduct
);

router.delete('/:id', authorizeRoles('Admin'), deleteProduct);

export default router;
