import express from 'express';
import { Op } from 'sequelize';
import { models } from '../config/database.js';

const router = express.Router();

// Get all users with pagination
router.get('/', async (req, res, next) => {
  try {
    const { page = 1, limit = 10 } = req.query;
    
    const offset = (page - 1) * limit;

    const { count, rows } = await models.User.findAndCountAll({
      limit: parseInt(limit),
      offset: parseInt(offset),
      order: [['name', 'ASC']],
      include: [
        {
          model: models.BorrowingRecord,
          as: 'borrowings',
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
      message: 'Users retrieved successfully',
      data: {
        users: rows,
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

// Get user by ID
router.get('/:id', async (req, res, next) => {
  try {
    const user = await models.User.findByPk(req.params.id, {
      include: [
        {
          model: models.BorrowingRecord,
          as: 'borrowings',
          include: [
            {
              model: models.Book,
              as: 'book',
              attributes: ['id', 'title', 'author', 'isbn'],
            },
          ],
          order: [['borrow_date', 'DESC']],
        },
      ],
    });

    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found',
      });
    }

    res.json({
      success: true,
      message: 'User retrieved successfully',
      data: { user },
    });
  } catch (error) {
    next(error);
  }
});

// Register a new user
router.post('/', async (req, res, next) => {
  try {
    const userData = req.body;
    
    const user = await models.User.create(userData);

    res.status(201).json({
      success: true,
      message: 'User registered successfully',
      data: { user },
    });
  } catch (error) {
    next(error);
  }
});

// Update user details
router.put('/:id', async (req, res, next) => {
  try {
    const user = await models.User.findByPk(req.params.id);

    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found',
      });
    }

    await user.update(req.body);

    res.json({
      success: true,  
      message: 'User updated successfully',
      data: { user },
    });
  } catch (error) {
    next(error);
  }
});

// Delete a user
router.delete('/:id', async (req, res, next) => {
  try {
    const user = await models.User.findByPk(req.params.id);

    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found',
      });
    }

    // Check if user has active borrowing records
    const activeBorrowings = await models.BorrowingRecord.count({
      where: {
        user_id: req.params.id,
        status: { [Op.in]: ['borrowed', 'overdue'] },
      },
    });

    if (activeBorrowings > 0) {
      return res.status(400).json({
        success: false,
        message: 'Cannot delete user with active borrowing records',
      });
    }

    await user.destroy();

    res.json({
      success: true,
      message: 'User deleted successfully',
    });
  } catch (error) {
    next(error);
  }
});

// Get books currently borrowed by a user
router.get('/:id/books', async (req, res, next) => {
  try {
    const user = await models.User.findByPk(req.params.id);

    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found',
      });
    }

    const borrowedBooks = await models.BorrowingRecord.findAll({
      where: {
        user_id: req.params.id,
        status: { [Op.in]: ['borrowed', 'overdue'] },
      },
      include: [
        {
          model: models.Book,
          as: 'book',
        },
      ],
      order: [['borrow_date', 'DESC']],
    });

    res.json({
      success: true,
      message: 'Borrowed books retrieved successfully',
      data: { 
        user: {
          id: user.id,
          name: user.name,
          email: user.email,
        },
        borrowedBooks,
        count: borrowedBooks.length,
      },
    });
  } catch (error) {
    next(error);
  }
});

export default router;
