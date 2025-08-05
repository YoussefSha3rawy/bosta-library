const express = require('express');
const { Op } = require('sequelize');
const { models } = require('../config/database');
const { authenticate } = require('../middleware/auth');
const { validateBorrower, validateId, validateSearch, handleValidationErrors } = require('../middleware/validation');

const router = express.Router();

/**
 * @swagger
 * components:
 *   schemas:
 *     Borrower:
 *       type: object
 *       required:
 *         - name
 *         - email
 *       properties:
 *         id:
 *           type: string
 *           format: uuid
 *         name:
 *           type: string
 *           maxLength: 100
 *         email:
 *           type: string
 *           format: email
 *         phone:
 *           type: string
 *           minLength: 10
 *           maxLength: 15
 *         registeredDate:
 *           type: string
 *           format: date-time
 *         isActive:
 *           type: boolean
 *         membershipType:
 *           type: string
 *           enum: [regular, premium, student]
 *         maxBooksAllowed:
 *           type: integer
 *           minimum: 1
 *           maximum: 20
 */

/**
 * @swagger
 * /borrowers:
 *   get:
 *     summary: Get all borrowers with pagination
 *     tags: [Borrowers]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: page
 *         schema:
 *           type: integer
 *           minimum: 1
 *         description: Page number
 *       - in: query
 *         name: limit
 *         schema:
 *           type: integer
 *           minimum: 1
 *           maximum: 100
 *         description: Number of items per page
 *       - in: query
 *         name: q
 *         schema:
 *           type: string
 *         description: Search query for name or email
 *       - in: query
 *         name: active
 *         schema:
 *           type: boolean
 *         description: Filter by active status
 *     responses:
 *       200:
 *         description: Borrowers retrieved successfully
 */
router.get('/', authenticate, validateSearch, handleValidationErrors, async (req, res, next) => {
  try {
    const { page = 1, limit = 10, q, active } = req.query;
    
    const offset = (page - 1) * limit;
    
    let whereClause = {};
    
    // Search functionality
    if (q) {
      whereClause[Op.or] = [
        { name: { [Op.iLike]: `%${q}%` } },
        { email: { [Op.iLike]: `%${q}%` } },
      ];
    }
    
    // Filter by active status
    if (active !== undefined) {
      whereClause.isActive = active === 'true';
    }

    const { count, rows } = await models.Borrower.findAndCountAll({
      where: whereClause,
      limit: parseInt(limit),
      offset: parseInt(offset),
      order: [['name', 'ASC']],
      include: [
        {
          model: models.BorrowingRecord,
          as: 'borrowingRecords',
          where: { status: { [Op.in]: ['borrowed', 'overdue'] } },
          required: false,
          include: [
            {
              model: models.Book,
              as: 'book',
              attributes: ['id', 'title', 'author'],
            },
          ],
        },
      ],
    });

    const totalPages = Math.ceil(count / limit);

    res.json({
      success: true,
      message: 'Borrowers retrieved successfully',
      data: {
        borrowers: rows,
        pagination: {
          currentPage: parseInt(page),
          totalPages,
          totalItems: count,
          itemsPerPage: parseInt(limit),
          hasNext: page < totalPages,
          hasPrev: page > 1,
        },
      },
    });
  } catch (error) {
    next(error);
  }
});

/**
 * @swagger
 * /borrowers/{id}:
 *   get:
 *     summary: Get borrower by ID
 *     tags: [Borrowers]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *           format: uuid
 *     responses:
 *       200:
 *         description: Borrower retrieved successfully
 *       404:
 *         description: Borrower not found
 */
router.get('/:id', authenticate, validateId, handleValidationErrors, async (req, res, next) => {
  try {
    const borrower = await models.Borrower.findByPk(req.params.id, {
      include: [
        {
          model: models.BorrowingRecord,
          as: 'borrowingRecords',
          include: [
            {
              model: models.Book,
              as: 'book',
              attributes: ['id', 'title', 'author', 'isbn'],
            },
          ],
          order: [['borrowDate', 'DESC']],
        },
      ],
    });

    if (!borrower) {
      return res.status(404).json({
        success: false,
        message: 'Borrower not found',
      });
    }

    res.json({
      success: true,
      message: 'Borrower retrieved successfully',
      data: { borrower },
    });
  } catch (error) {
    next(error);
  }
});

/**
 * @swagger
 * /borrowers:
 *   post:
 *     summary: Register a new borrower
 *     tags: [Borrowers]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/Borrower'
 *     responses:
 *       201:
 *         description: Borrower registered successfully
 */
router.post('/', authenticate, validateBorrower, handleValidationErrors, async (req, res, next) => {
  try {
    const borrowerData = req.body;
    
    // Set max books allowed based on membership type if not provided
    if (!borrowerData.maxBooksAllowed) {
      const maxBooks = {
        regular: 5,
        premium: 10,
        student: 3,
      };
      borrowerData.maxBooksAllowed = maxBooks[borrowerData.membershipType || 'regular'];
    }

    const borrower = await models.Borrower.create(borrowerData);

    res.status(201).json({
      success: true,
      message: 'Borrower registered successfully',
      data: { borrower },
    });
  } catch (error) {
    next(error);
  }
});

/**
 * @swagger
 * /borrowers/{id}:
 *   put:
 *     summary: Update borrower details
 *     tags: [Borrowers]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *           format: uuid
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/Borrower'
 *     responses:
 *       200:
 *         description: Borrower updated successfully
 *       404:
 *         description: Borrower not found
 */
router.put('/:id', authenticate, validateId, validateBorrower, handleValidationErrors, async (req, res, next) => {
  try {
    const borrower = await models.Borrower.findByPk(req.params.id);

    if (!borrower) {
      return res.status(404).json({
        success: false,
        message: 'Borrower not found',
      });
    }

    await borrower.update(req.body);

    res.json({
      success: true,
      message: 'Borrower updated successfully',
      data: { borrower },
    });
  } catch (error) {
    next(error);
  }
});

/**
 * @swagger
 * /borrowers/{id}:
 *   delete:
 *     summary: Delete a borrower
 *     tags: [Borrowers]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *           format: uuid
 *     responses:
 *       200:
 *         description: Borrower deleted successfully
 *       404:
 *         description: Borrower not found
 *       400:
 *         description: Cannot delete borrower with active borrowing records
 */
router.delete('/:id', authenticate, validateId, handleValidationErrors, async (req, res, next) => {
  try {
    const borrower = await models.Borrower.findByPk(req.params.id);

    if (!borrower) {
      return res.status(404).json({
        success: false,
        message: 'Borrower not found',
      });
    }

    // Check if borrower has active borrowing records
    const activeBorrowings = await models.BorrowingRecord.count({
      where: {
        borrowerId: req.params.id,
        status: { [Op.in]: ['borrowed', 'overdue'] },
      },
    });

    if (activeBorrowings > 0) {
      return res.status(400).json({
        success: false,
        message: 'Cannot delete borrower with active borrowing records',
      });
    }

    await borrower.destroy();

    res.json({
      success: true,
      message: 'Borrower deleted successfully',
    });
  } catch (error) {
    next(error);
  }
});

/**
 * @swagger
 * /borrowers/{id}/books:
 *   get:
 *     summary: Get books currently borrowed by a borrower
 *     tags: [Borrowers]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *           format: uuid
 *     responses:
 *       200:
 *         description: Borrowed books retrieved successfully
 *       404:
 *         description: Borrower not found
 */
router.get('/:id/books', authenticate, validateId, handleValidationErrors, async (req, res, next) => {
  try {
    const borrower = await models.Borrower.findByPk(req.params.id);

    if (!borrower) {
      return res.status(404).json({
        success: false,
        message: 'Borrower not found',
      });
    }

    const borrowedBooks = await models.BorrowingRecord.findAll({
      where: {
        borrowerId: req.params.id,
        status: { [Op.in]: ['borrowed', 'overdue'] },
      },
      include: [
        {
          model: models.Book,
          as: 'book',
        },
      ],
      order: [['borrowDate', 'DESC']],
    });

    res.json({
      success: true,
      message: 'Borrowed books retrieved successfully',
      data: { 
        borrower: {
          id: borrower.id,
          name: borrower.name,
          email: borrower.email,
        },
        borrowedBooks,
        count: borrowedBooks.length,
      },
    });
  } catch (error) {
    next(error);
  }
});

module.exports = router;
