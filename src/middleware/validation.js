const { body, param, query, validationResult } = require('express-validator');

// Validation error handler
const handleValidationErrors = (req, res, next) => {
  const errors = validationResult(req);
  
  if (!errors.isEmpty()) {
    return res.status(400).json({
      success: false,
      message: 'Validation failed',
      errors: errors.array().map(error => ({
        field: error.path,
        message: error.msg,
        value: error.value,
      })),
    });
  }
  
  next();
};

// User validation rules
const validateUser = [
  body('username')
    .trim()
    .isLength({ min: 3, max: 50 })
    .withMessage('Username must be between 3 and 50 characters')
    .isAlphanumeric()
    .withMessage('Username must contain only letters and numbers'),
  
  body('email')
    .isEmail()
    .normalizeEmail()
    .withMessage('Please provide a valid email'),
  
  body('password')
    .isLength({ min: 6 })
    .withMessage('Password must be at least 6 characters long'),
  
  body('role')
    .optional()
    .isIn(['admin', 'librarian'])
    .withMessage('Role must be either admin or librarian'),
];

// Book validation rules
const validateBook = [
  body('title')
    .trim()
    .notEmpty()
    .withMessage('Title is required')
    .isLength({ max: 255 })
    .withMessage('Title must not exceed 255 characters'),
  
  body('author')
    .trim()
    .notEmpty()
    .withMessage('Author is required')
    .isLength({ max: 255 })
    .withMessage('Author must not exceed 255 characters'),
  
  body('isbn')
    .trim()
    .notEmpty()
    .withMessage('ISBN is required')
    .isLength({ min: 10, max: 17 })
    .withMessage('ISBN must be between 10 and 17 characters'),
  
  body('availableQuantity')
    .isInt({ min: 0 })
    .withMessage('Available quantity must be a non-negative integer'),
  
  body('totalQuantity')
    .isInt({ min: 1 })
    .withMessage('Total quantity must be a positive integer'),
  
  body('shelfLocation')
    .trim()
    .notEmpty()
    .withMessage('Shelf location is required')
    .isLength({ max: 50 })
    .withMessage('Shelf location must not exceed 50 characters'),
  
  body('genre')
    .optional()
    .trim()
    .isLength({ max: 100 })
    .withMessage('Genre must not exceed 100 characters'),
  
  body('publicationYear')
    .optional()
    .isInt({ min: 1000, max: new Date().getFullYear() + 1 })
    .withMessage('Publication year must be a valid year'),
];

// Borrower validation rules
const validateBorrower = [
  body('name')
    .trim()
    .notEmpty()
    .withMessage('Name is required')
    .isLength({ max: 100 })
    .withMessage('Name must not exceed 100 characters'),
  
  body('email')
    .isEmail()
    .normalizeEmail()
    .withMessage('Please provide a valid email'),
  
  body('phone')
    .optional()
    .trim()
    .isLength({ min: 10, max: 15 })
    .withMessage('Phone number must be between 10 and 15 characters'),
  
  body('membershipType')
    .optional()
    .isIn(['regular', 'premium', 'student'])
    .withMessage('Membership type must be regular, premium, or student'),
  
  body('maxBooksAllowed')
    .optional()
    .isInt({ min: 1, max: 20 })
    .withMessage('Max books allowed must be between 1 and 20'),
];

// Borrowing validation rules
const validateBorrowing = [
  body('borrowerId')
    .isUUID()
    .withMessage('Valid borrower ID is required'),
  
  body('bookId')
    .isUUID()
    .withMessage('Valid book ID is required'),
  
  body('dueDate')
    .optional()
    .isISO8601()
    .toDate()
    .withMessage('Due date must be a valid date'),
];

// Search validation rules
const validateSearch = [
  query('q')
    .optional()
    .trim()
    .isLength({ min: 1, max: 100 })
    .withMessage('Search query must be between 1 and 100 characters'),
  
  query('page')
    .optional()
    .isInt({ min: 1 })
    .withMessage('Page must be a positive integer'),
  
  query('limit')
    .optional()
    .isInt({ min: 1, max: 100 })
    .withMessage('Limit must be between 1 and 100'),
  
  query('sortBy')
    .optional()
    .isIn(['title', 'author', 'createdAt', 'updatedAt'])
    .withMessage('Sort by must be title, author, createdAt, or updatedAt'),
  
  query('order')
    .optional()
    .isIn(['asc', 'desc'])
    .withMessage('Order must be asc or desc'),
];

// ID parameter validation
const validateId = [
  param('id')
    .isUUID()
    .withMessage('Valid ID is required'),
];

// Login validation rules
const validateLogin = [
  body('username')
    .trim()
    .notEmpty()
    .withMessage('Username is required'),
  
  body('password')
    .notEmpty()
    .withMessage('Password is required'),
];

module.exports = {
  handleValidationErrors,
  validateUser,
  validateBook,
  validateBorrower,
  validateBorrowing,
  validateSearch,
  validateId,
  validateLogin,
};
