import express from "express";
import { Op } from "sequelize";
import { models } from "../config/database.js";
import { searchLimiter } from "../middleware/rateLimit.js";

const router = express.Router();
const { Book, User } = models;

// Middleware to check if user is admin
const isAdmin = async (req, res, next) => {
  try {
    const { userId } = req.body; // For now, expecting userId in request body
    if (!userId) {
      return res.status(401).json({ error: "User ID required" });
    }

    const user = await User.findByPk(userId);
    if (!user) {
      return res.status(404).json({ error: "User not found" });
    }

    if (!user.isAdmin) {
      return res.status(403).json({ error: "Admin access required" });
    }

    req.user = user;
    next();
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

// Get all books or search books (with rate limiting)
router.get("/", searchLimiter, async (req, res) => {
  try {
    const { title, author, isbn, genre, page = 1, limit = 10 } = req.query;
    const offset = (page - 1) * limit;

    // Build search conditions
    const where = {};
    if (title) {
      where.title = { [Op.iLike]: `%${title}%` };
    }
    if (author) {
      where.author = { [Op.iLike]: `%${author}%` };
    }
    if (isbn) {
      where.isbn = { [Op.iLike]: `%${isbn}%` };
    }
    if (genre) {
      where.genre = { [Op.iLike]: `%${genre}%` };
    }

    const { count, rows: books } = await Book.findAndCountAll({
      where,
      limit: parseInt(limit),
      offset: parseInt(offset),
      order: [["title", "ASC"]],
    });

    res.json({
      books,
      totalCount: count,
      currentPage: parseInt(page),
      totalPages: Math.ceil(count / limit),
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Get a book by ID (with rate limiting)
router.get("/:id", searchLimiter, async (req, res) => {
  try {
    const book = await Book.findByPk(req.params.id);
    if (!book) {
      return res.status(404).json({ error: "Book not found" });
    }
    res.json(book);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Create a new book (Admin only)
router.post("/", isAdmin, async (req, res) => {
  try {
    const { userId, ...bookData } = req.body;
    const book = await Book.create(bookData);
    res.status(201).json(book);
  } catch (error) {
    if (error.name === "SequelizeValidationError") {
      return res
        .status(400)
        .json({ error: error.errors.map((e) => e.message) });
    }
    res.status(500).json({ error: error.message });
  }
});

// Update a book (Admin only)
router.put("/:id", isAdmin, async (req, res) => {
  try {
    const { userId, ...updateData } = req.body;
    const book = await Book.findByPk(req.params.id);

    if (!book) {
      return res.status(404).json({ error: "Book not found" });
    }

    await book.update(updateData);
    res.json(book);
  } catch (error) {
    if (error.name === "SequelizeValidationError") {
      return res
        .status(400)
        .json({ error: error.errors.map((e) => e.message) });
    }
    res.status(500).json({ error: error.message });
  }
});

// Delete a book (Admin only)
router.delete("/:id", isAdmin, async (req, res) => {
  try {
    const book = await Book.findByPk(req.params.id);

    if (!book) {
      return res.status(404).json({ error: "Book not found" });
    }

    await book.destroy();
    res.json({ message: "Book deleted successfully" });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

export default router;
