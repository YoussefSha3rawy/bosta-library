const express = require('express');
const { Op } = require('sequelize');
const { models } = require('../config/database');
const { authenticate } = require('../middleware/auth');
const { searchLimiter } = require('../middleware/rateLimit');
const { validateBook, validateId, validateSearch, handleValidationErrors } = require('../middleware/validation');

const router = express.Router();

/**
 * @swagger
 * components:
 *   schemas:
 *     Book:
 *       type: object
 *       required:
 *         - title
 *         - author
 *         - isbn
 *         - shelfLocation
 *       properties:
 *         id:
 *           type: string
 *           format: uuid
 *         title:
 *           type: string
 *           maxLength: 255
 *         author:
 *           type: string
 *           maxLength: 255
 *         isbn:
 *           type: string
 *           minLength: 10
 *           maxLength: 17
 *         availableQuantity:
 *           type: integer
 *           minimum: 0
 *         totalQuantity:
 *           type: integer
 *           minimum: 1
 *         shelfLocation:
 *           type: string
 *           maxLength: 50
 *         genre:
 *           type: string
 *           maxLength: 100
 *         publicationYear:
 *           type: integer
 *         description:
 *           type: string
 */

/**
 * @swagger
 * /books:
 *   get:
 *     summary: Get all books with pagination and search
 *     tags: [Books]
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
 *         description: Search query for title, author, or ISBN
 *       - in: query
 *         name: sortBy
 *         schema:
 *           type: string
 *           enum: [title, author, createdAt, updatedAt]
 *         description: Field to sort by
 *       - in: query
 *         name: order
 *         schema:
 *           type: string
 *           enum: [asc, desc]
 *         description: Sort order
 *     responses:
 *       200:
 *         description: Books retrieved successfully
 */
router.get('/', authenticate, validateSearch, handleValidationErrors, async (req, res, next) => {
  try {
    const { page = 1, limit = 10, q, sortBy = 'title', order = 'asc' } = req.query;
    
    const offset = (page - 1) * limit;
    const orderClause = [[sortBy, order.toUpperCase()]];
    
    let whereClause = {};
    
    // Search functionality
    if (q) {
      whereClause = {
        [Op.or]: [
          { title: { [Op.iLike]: `%${q}%` } },
          { author: { [Op.iLike]: `%${q}%` } },
          { isbn: { [Op.iLike]: `%${q}%` } },
          { genre: { [Op.iLike]: `%${q}%` } },
        ],
      };
    }

    const { count, rows } = await models.Book.findAndCountAll({
      where: whereClause,
      limit: parseInt(limit),
      offset: parseInt(offset),
      order: orderClause,
    });

    const totalPages = Math.ceil(count / limit);

    res.json({
      success: true,
      message: 'Books retrieved successfully',
      data: {
        books: rows,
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
 * /books/search:
 *   get:
 *     summary: Advanced book search
 *     tags: [Books]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: title
 *         schema:
 *           type: string
 *         description: Search by title
 *       - in: query
 *         name: author
 *         schema:
 *           type: string
 *         description: Search by author
 *       - in: query
 *         name: isbn
 *         schema:
 *           type: string
 *         description: Search by ISBN
 *       - in: query
 *         name: genre
 *         schema:
 *           type: string
 *         description: Search by genre
 *       - in: query
 *         name: available
 *         schema:
 *           type: boolean
 *         description: Filter by availability
 *     responses:
 *       200:
 *         description: Search results retrieved successfully
 */
router.get('/search', authenticate, searchLimiter, async (req, res, next) => {
  try {
    const { title, author, isbn, genre, available } = req.query;
    
    let whereClause = {};
    
    if (title) {
      whereClause.title = { [Op.iLike]: `%${title}%` };
    }
    
    if (author) {
      whereClause.author = { [Op.iLike]: `%${author}%` };
    }
    
    if (isbn) {
      whereClause.isbn = { [Op.iLike]: `%${isbn}%` };
    }
    
    if (genre) {
      whereClause.genre = { [Op.iLike]: `%${genre}%` };
    }
    
    if (available !== undefined) {
      if (available === 'true') {
        whereClause.availableQuantity = { [Op.gt]: 0 };
      } else {
        whereClause.availableQuantity = { [Op.eq]: 0 };
      }
    }

    const books = await models.Book.findAll({
      where: whereClause,
      order: [['title', 'ASC']],
      limit: 50, // Limit search results
    });

    res.json({
      success: true,
      message: 'Search completed successfully',
      data: { books },
    });
  } catch (error) {
    next(error);
  }
});

/**
 * @swagger
 * /books/{id}:
 *   get:
 *     summary: Get book by ID
 *     tags: [Books]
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
 *         description: Book retrieved successfully
 *       404:
 *         description: Book not found
 */
router.get('/:id', authenticate, validateId, handleValidationErrors, async (req, res, next) => {
  try {
    const book = await models.Book.findByPk(req.params.id, {
      include: [
        {
          model: models.BorrowingRecord,
          as: 'borrowingRecords',
          where: { status: { [Op.in]: ['borrowed', 'overdue'] } },
          required: false,
          include: [
            {
              model: models.Borrower,
              as: 'borrower',
              attributes: ['id', 'name', 'email'],
            },
          ],
        },
      ],
    });

    if (!book) {
      return res.status(404).json({
        success: false,
        message: 'Book not found',
      });
    }

    res.json({
      success: true,
      message: 'Book retrieved successfully',
      data: { book },
    });
  } catch (error) {
    next(error);
  }
});

/**
 * @swagger
 * /books:
 *   post:
 *     summary: Add a new book
 *     tags: [Books]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/Book'
 *     responses:
 *       201:
 *         description: Book added successfully
 */
router.post('/', authenticate, validateBook, handleValidationErrors, async (req, res, next) => {
  try {
    const bookData = req.body;
    
    // Ensure available quantity doesn't exceed total quantity
    if (bookData.availableQuantity > bookData.totalQuantity) {
      return res.status(400).json({
        success: false,
        message: 'Available quantity cannot exceed total quantity',
      });
    }

    const book = await models.Book.create(bookData);

    res.status(201).json({
      success: true,
      message: 'Book added successfully',
      data: { book },
    });
  } catch (error) {
    next(error);
  }
});

/**
 * @swagger
 * /books/{id}:
 *   put:
 *     summary: Update book details
 *     tags: [Books]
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
 *             $ref: '#/components/schemas/Book'
 *     responses:
 *       200:
 *         description: Book updated successfully
 *       404:
 *         description: Book not found
 */
router.put('/:id', authenticate, validateId, validateBook, handleValidationErrors, async (req, res, next) => {
  try {
    const book = await models.Book.findByPk(req.params.id);

    if (!book) {
      return res.status(404).json({
        success: false,
        message: 'Book not found',
      });
    }

    const updateData = req.body;
    
    // Ensure available quantity doesn't exceed total quantity
    if (updateData.availableQuantity > updateData.totalQuantity) {
      return res.status(400).json({
        success: false,
        message: 'Available quantity cannot exceed total quantity',
      });
    }

    await book.update(updateData);

    res.json({
      success: true,
      message: 'Book updated successfully',
      data: { book },
    });
  } catch (error) {
    next(error);
  }
});

/**
 * @swagger
 * /books/{id}:
 *   delete:
 *     summary: Delete a book
 *     tags: [Books]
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
 *         description: Book deleted successfully
 *       404:
 *         description: Book not found
 *       400:
 *         description: Cannot delete book with active borrowing records
 */
router.delete('/:id', authenticate, validateId, handleValidationErrors, async (req, res, next) => {
  try {
    const book = await models.Book.findByPk(req.params.id);

    if (!book) {
      return res.status(404).json({
        success: false,
        message: 'Book not found',
      });
    }

    // Check if book has active borrowing records
    const activeBorrowings = await models.BorrowingRecord.count({
      where: {
        bookId: req.params.id,
        status: { [Op.in]: ['borrowed', 'overdue'] },
      },
    });

    if (activeBorrowings > 0) {
      return res.status(400).json({
        success: false,
        message: 'Cannot delete book with active borrowing records',
      });
    }

    await book.destroy();

    res.json({
      success: true,
      message: 'Book deleted successfully',
    });
  } catch (error) {
    next(error);
  }
});

module.exports = router;
