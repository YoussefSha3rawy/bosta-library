const express = require('express');
const { Op } = require('sequelize');
const { models, sequelize } = require('../config/database');
const { authenticate } = require('../middleware/auth');
const { validateBorrowing, validateId, handleValidationErrors } = require('../middleware/validation');

const router = express.Router();

/**
 * @swagger
 * components:
 *   schemas:
 *     BorrowingRecord:
 *       type: object
 *       required:
 *         - borrowerId
 *         - bookId
 *       properties:
 *         id:
 *           type: string
 *           format: uuid
 *         borrowerId:
 *           type: string
 *           format: uuid
 *         bookId:
 *           type: string
 *           format: uuid
 *         borrowDate:
 *           type: string
 *           format: date-time
 *         dueDate:
 *           type: string
 *           format: date-time
 *         returnDate:
 *           type: string
 *           format: date-time
 *         status:
 *           type: string
 *           enum: [borrowed, returned, overdue]
 *         renewalCount:
 *           type: integer
 *         fine:
 *           type: number
 *         notes:
 *           type: string
 */

/**
 * @swagger
 * /borrowing/checkout:
 *   post:
 *     summary: Check out a book
 *     tags: [Borrowing]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - borrowerId
 *               - bookId
 *             properties:
 *               borrowerId:
 *                 type: string
 *                 format: uuid
 *               bookId:
 *                 type: string
 *                 format: uuid
 *               dueDate:
 *                 type: string
 *                 format: date-time
 *               notes:
 *                 type: string
 *     responses:
 *       201:
 *         description: Book checked out successfully
 *       400:
 *         description: Cannot checkout book (not available, borrower limit reached, etc.)
 */
router.post('/checkout', authenticate, validateBorrowing, handleValidationErrors, async (req, res, next) => {
  const transaction = await sequelize.transaction();
  
  try {
    const { borrowerId, bookId, dueDate, notes } = req.body;

    // Check if borrower exists and is active
    const borrower = await models.Borrower.findByPk(borrowerId, { transaction });
    if (!borrower || !borrower.isActive) {
      await transaction.rollback();
      return res.status(400).json({
        success: false,
        message: 'Borrower not found or inactive',
      });
    }

    // Check if book exists and is available
    const book = await models.Book.findByPk(bookId, { transaction });
    if (!book || book.availableQuantity <= 0) {
      await transaction.rollback();
      return res.status(400).json({
        success: false,
        message: 'Book not found or not available',
      });
    }

    // Check if borrower already has this book
    const existingBorrow = await models.BorrowingRecord.findOne({
      where: {
        borrower_id: borrowerId,
        book_id: bookId,
        status: { [Op.in]: ['borrowed', 'overdue'] },
      },
      transaction,
    });

    if (existingBorrow) {
      await transaction.rollback();
      return res.status(400).json({
        success: false,
        message: 'Borrower already has this book checked out',
      });
    }

    // Check borrower's current book count
    const currentBorrowCount = await models.BorrowingRecord.count({
      where: {
        borrower_id: borrowerId,
        status: { [Op.in]: ['borrowed', 'overdue'] },
      },
      transaction,
    });

    if (currentBorrowCount >= borrower.maxBooksAllowed) {
      await transaction.rollback();
      return res.status(400).json({
        success: false,
        message: `Borrower has reached maximum book limit (${borrower.maxBooksAllowed})`,
      });
    }

    // Create borrowing record
    const borrowDate = new Date();
    const calculatedDueDate = dueDate ? new Date(dueDate) : new Date(borrowDate.getTime() + 14 * 24 * 60 * 60 * 1000); // 14 days from now
    
    const borrowingData = {
      borrower_id: borrowerId,
      book_id: bookId,
      borrow_date: borrowDate,
      due_date: calculatedDueDate,
      notes,
    };

    const borrowingRecord = await models.BorrowingRecord.create(borrowingData, { transaction });

    // Update book availability
    await book.update(
      { availableQuantity: book.availableQuantity - 1 },
      { transaction }
    );

    await transaction.commit();

    // Fetch the complete record with associations
    const completeRecord = await models.BorrowingRecord.findByPk(borrowingRecord.id, {
      include: [
        {
          model: models.Borrower,
          as: 'borrower',
          attributes: ['id', 'name', 'email'],
        },
        {
          model: models.Book,
          as: 'book',
          attributes: ['id', 'title', 'author', 'isbn'],
        },
      ],
    });

    res.status(201).json({
      success: true,
      message: 'Book checked out successfully',
      data: { borrowingRecord: completeRecord },
    });
  } catch (error) {
    await transaction.rollback();
    next(error);
  }
});

/**
 * @swagger
 * /borrowing/return/{id}:
 *   post:
 *     summary: Return a book
 *     tags: [Borrowing]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *           format: uuid
 *         description: Borrowing record ID
 *     requestBody:
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               notes:
 *                 type: string
 *     responses:
 *       200:
 *         description: Book returned successfully
 *       404:
 *         description: Borrowing record not found
 *       400:
 *         description: Book already returned
 */
router.post('/return/:id', authenticate, validateId, handleValidationErrors, async (req, res, next) => {
  const transaction = await sequelize.transaction();
  
  try {
    const { notes } = req.body;

    const borrowingRecord = await models.BorrowingRecord.findByPk(req.params.id, {
      include: [
        {
          model: models.Book,
          as: 'book',
        },
        {
          model: models.Borrower,
          as: 'borrower',
          attributes: ['id', 'name', 'email'],
        },
      ],
      transaction,
    });

    if (!borrowingRecord) {
      await transaction.rollback();
      return res.status(404).json({
        success: false,
        message: 'Borrowing record not found',
      });
    }

    if (borrowingRecord.status === 'returned') {
      await transaction.rollback();
      return res.status(400).json({
        success: false,
        message: 'Book already returned',
      });
    }

    const returnDate = new Date();
    let fine = 0;

    // Calculate fine if overdue
    if (returnDate > borrowingRecord.dueDate) {
      const daysOverdue = Math.ceil((returnDate - borrowingRecord.dueDate) / (1000 * 60 * 60 * 24));
      fine = daysOverdue * 1.00; // $1 per day overdue
    }

    // Update borrowing record
    await borrowingRecord.update({
      returnDate,
      status: 'returned',
      fine,
      notes: notes || borrowingRecord.notes,
    }, { transaction });

    // Update book availability
    await borrowingRecord.book.update(
      { availableQuantity: borrowingRecord.book.availableQuantity + 1 },
      { transaction }
    );

    await transaction.commit();

    res.json({
      success: true,
      message: 'Book returned successfully',
      data: { 
        borrowingRecord,
        fine: fine > 0 ? `$${fine.toFixed(2)}` : null,
      },
    });
  } catch (error) {
    await transaction.rollback();
    next(error);
  }
});

/**
 * @swagger
 * /borrowing/renew/{id}:
 *   post:
 *     summary: Renew a borrowed book
 *     tags: [Borrowing]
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
 *         description: Book renewed successfully
 *       400:
 *         description: Cannot renew book (max renewals reached, overdue, etc.)
 */
router.post('/renew/:id', authenticate, validateId, handleValidationErrors, async (req, res, next) => {
  try {
    const borrowingRecord = await models.BorrowingRecord.findByPk(req.params.id, {
      include: [
        {
          model: models.Book,
          as: 'book',
          attributes: ['id', 'title', 'author'],
        },
        {
          model: models.Borrower,
          as: 'borrower',
          attributes: ['id', 'name', 'email'],
        },
      ],
    });

    if (!borrowingRecord) {
      return res.status(404).json({
        success: false,
        message: 'Borrowing record not found',
      });
    }

    if (borrowingRecord.status !== 'borrowed') {
      return res.status(400).json({
        success: false,
        message: 'Can only renew currently borrowed books',
      });
    }

    if (borrowingRecord.renewalCount >= 3) {
      return res.status(400).json({
        success: false,
        message: 'Maximum renewal limit reached',
      });
    }

    // Check if book is overdue
    if (new Date() > borrowingRecord.dueDate) {
      return res.status(400).json({
        success: false,
        message: 'Cannot renew overdue books',
      });
    }

    // Extend due date by 14 days
    const newDueDate = new Date(borrowingRecord.dueDate);
    newDueDate.setDate(newDueDate.getDate() + 14);

    await borrowingRecord.update({
      dueDate: newDueDate,
      renewalCount: borrowingRecord.renewalCount + 1,
    });

    res.json({
      success: true,
      message: 'Book renewed successfully',
      data: { borrowingRecord },
    });
  } catch (error) {
    next(error);
  }
});

/**
 * @swagger
 * /borrowing/overdue:
 *   get:
 *     summary: Get all overdue books
 *     tags: [Borrowing]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Overdue books retrieved successfully
 */
router.get('/overdue', authenticate, async (req, res, next) => {
  try {
    const overdueBooks = await models.BorrowingRecord.findAll({
      where: {
        dueDate: { [Op.lt]: new Date() },
        status: { [Op.in]: ['borrowed', 'overdue'] },
      },
      include: [
        {
          model: models.Book,
          as: 'book',
          attributes: ['id', 'title', 'author', 'isbn'],
        },
        {
          model: models.Borrower,
          as: 'borrower',
          attributes: ['id', 'name', 'email', 'phone'],
        },
      ],
      order: [['dueDate', 'ASC']],
    });

    // Update status to overdue for books that are due
    await models.BorrowingRecord.update(
      { status: 'overdue' },
      {
        where: {
          dueDate: { [Op.lt]: new Date() },
          status: 'borrowed',
        },
      }
    );

    res.json({
      success: true,
      message: 'Overdue books retrieved successfully',
      data: { 
        overdueBooks,
        count: overdueBooks.length,
      },
    });
  } catch (error) {
    next(error);
  }
});

/**
 * @swagger
 * /borrowing/records:
 *   get:
 *     summary: Get all borrowing records with filtering
 *     tags: [Borrowing]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: status
 *         schema:
 *           type: string
 *           enum: [borrowed, returned, overdue]
 *       - in: query
 *         name: borrowerId
 *         schema:
 *           type: string
 *           format: uuid
 *       - in: query
 *         name: bookId
 *         schema:
 *           type: string
 *           format: uuid
 *       - in: query
 *         name: page
 *         schema:
 *           type: integer
 *           minimum: 1
 *       - in: query
 *         name: limit
 *         schema:
 *           type: integer
 *           minimum: 1
 *           maximum: 100
 *     responses:
 *       200:
 *         description: Borrowing records retrieved successfully
 */
router.get('/records', authenticate, async (req, res, next) => {
  try {
    const { status, borrowerId, bookId, page = 1, limit = 20 } = req.query;
    
    const offset = (page - 1) * limit;
    
    let whereClause = {};
    
    if (status) {
      whereClause.status = status;
    }
    
    if (borrowerId) {
      whereClause.borrowerId = borrowerId;
    }
    
    if (bookId) {
      whereClause.bookId = bookId;
    }

    const { count, rows } = await models.BorrowingRecord.findAndCountAll({
      where: whereClause,
      limit: parseInt(limit),
      offset: parseInt(offset),
      include: [
        {
          model: models.Book,
          as: 'book',
          attributes: ['id', 'title', 'author', 'isbn'],
        },
        {
          model: models.Borrower,
          as: 'borrower',
          attributes: ['id', 'name', 'email'],
        },
      ],
      order: [['borrowDate', 'DESC']],
    });

    const totalPages = Math.ceil(count / limit);

    res.json({
      success: true,
      message: 'Borrowing records retrieved successfully',
      data: {
        records: rows,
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

module.exports = router;
