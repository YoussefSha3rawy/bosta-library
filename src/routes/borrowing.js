import express from 'express';
import { Op } from 'sequelize';
import { models, sequelize } from '../config/database.js';

const router = express.Router();

router.post('/checkout', async (req, res, next) => {
  const transaction = await sequelize.transaction();
  
  try {
    const { userId, bookId, dueDate, notes } = req.body;

    // Check if user exists and is active
    const user = await models.User.findByPk(userId, { transaction });
    if (!user) {
      await transaction.rollback();
      return res.status(400).json({
        success: false,
        message: 'User not found',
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

    // Check if user already has this book
    const existingBorrow = await models.BorrowingRecord.findOne({
      where: {
        user_id: userId,
        book_id: bookId,
        status: { [Op.in]: ['borrowed', 'overdue'] },
      },
      transaction,
    });

    if (existingBorrow) {
      await transaction.rollback();
      return res.status(400).json({
        success: false,
        message: 'User already has this book checked out',
      });
    }

    // Create borrowing record
    const borrowDate = new Date();
    const calculatedDueDate = dueDate ? new Date(dueDate) : new Date(borrowDate.getTime() + 14 * 24 * 60 * 60 * 1000); // 14 days from now
    
    const borrowingData = {
      user_id: userId,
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
          model: models.User,
          as: 'user',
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


router.post('/return/:id', async (req, res, next) => {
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


router.post('/renew/:id', async (req, res, next) => {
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


router.get('/overdue', async (req, res, next) => {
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


router.get('/records', async (req, res, next) => {
  try {
    const { status, userId, bookId, page = 1, limit = 20 } = req.query;
    
    const offset = (page - 1) * limit;
    
    let whereClause = {};
    
    if (status) {
      whereClause.status = status;
    }
    
    if (userId) {
      whereClause.user_id = userId;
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
          model: models.User,
          as: 'user',
          attributes: ['id', 'name', 'email'],
        },
      ],
      order: [['borrow_date', 'DESC']],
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

export default router;
