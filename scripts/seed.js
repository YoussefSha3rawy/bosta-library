#!/usr/bin/env node

/**
 * Library Management System Database Seeder
 * This script seeds the database with sample data using the simplified schema
 */

import dotenv from "dotenv";
import { models, connectDB, sequelize } from '../src/config/database.js';

dotenv.config();

const { Book, User, BorrowingRecord } = models;

const seedData = async () => {
  try {
    console.log("🌱 Starting database seeding...");

    // Sync database (create tables if they don't exist)
    await sequelize.sync({ alter: true });
    console.log("✅ Database synchronized");

    // Create admin user
    const [adminUser, adminCreated] = await models.User.findOrCreate({
      where: { email: "admin@library.com" },
      defaults: {
        name: "Admin User",
        email: "admin@library.com",
        isAdmin: true,
        registeredDate: new Date(),
      },
    });

    if (adminCreated) {
      console.log("✅ Admin user created:", adminUser.email);
    } else {
      console.log("ℹ️  Admin user already exists:", adminUser.email);
    }

    // Create regular users (borrowers)
    const userData = [
      {
        name: "John Doe",
        email: "john.doe@email.com",
        isAdmin: false,
        registeredDate: new Date(),
      },
      {
        name: "Jane Smith",
        email: "jane.smith@email.com",
        isAdmin: false,
        registeredDate: new Date(),
      },
      {
        name: "Bob Wilson",
        email: "bob.wilson@email.com",
        isAdmin: false,
        registeredDate: new Date(),
      },
    ];

    for (const userInfo of userData) {
      const [user, created] = await User.findOrCreate({
        where: { email: userInfo.email },
        defaults: userInfo,
      });

      if (created) {
        console.log(`✅ User created: ${user.name}`);
      } else {
        console.log(`ℹ️  User already exists: ${user.name}`);
      }
    }

    console.log("✅ Users created");

    // Create sample books
    const bookData = [
      {
        title: "The Great Gatsby",
        author: "F. Scott Fitzgerald",
        isbn: "9780743273565",
        availableQuantity: 3,
        totalQuantity: 5,
        shelfLocation: "A1-001",
        genre: "Classic Literature",
        publicationYear: 1925,
        description: "A classic American novel set in the Jazz Age.",
      },
      {
        title: "To Kill a Mockingbird",
        author: "Harper Lee",
        isbn: "9780061120084",
        availableQuantity: 2,
        totalQuantity: 3,
        shelfLocation: "A1-002",
        genre: "Classic Literature",
        publicationYear: 1960,
        description:
          "A gripping tale of racial injustice and childhood innocence.",
      },
      {
        title: "JavaScript: The Good Parts",
        author: "Douglas Crockford",
        isbn: "9780596517748",
        availableQuantity: 4,
        totalQuantity: 4,
        shelfLocation: "B2-015",
        genre: "Programming",
        publicationYear: 2008,
        description: "A comprehensive guide to JavaScript programming.",
      },
      {
        title: "Clean Code",
        author: "Robert C. Martin",
        isbn: "9780132350884",
        availableQuantity: 2,
        totalQuantity: 3,
        shelfLocation: "B2-020",
        genre: "Programming",
        publicationYear: 2008,
        description: "A handbook of agile software craftsmanship.",
      },
      {
        title: "1984",
        author: "George Orwell",
        isbn: "9780451524935",
        availableQuantity: 1,
        totalQuantity: 2,
        shelfLocation: "A2-005",
        genre: "Dystopian Fiction",
        publicationYear: 1949,
        description: "A dystopian social science fiction novel.",
      },
    ];

    for (const book of bookData) {
      const [createdBook, created] = await Book.findOrCreate({
        where: { isbn: book.isbn },
        defaults: book,
      });

      if (created) {
        console.log(`✅ Book created: ${createdBook.title}`);
      } else {
        console.log(`ℹ️  Book already exists: ${createdBook.title}`);
      }
    }

    console.log("✅ Books created");

    console.log("\n🎉 Database seeding completed successfully!");
    console.log("📋 Sample data created:");
    console.log("   - 1 admin user");
    console.log("   - 3 regular users");
    console.log("   - 5 books");
    console.log("");
    console.log("🔑 Test User Details:");
    console.log(`   Admin: ${adminUser.email} (ID: ${adminUser.id})`);
    console.log(
      "   Regular users: john.doe@email.com, jane.smith@email.com, bob.wilson@email.com"
    );
    console.log("");
    console.log("📚 API Usage Examples:");
    console.log("   - Get all books: GET /api/books");
    console.log("   - Search books: GET /api/books?title=gatsby");
    console.log("   - Get all users: GET /api/users");
    console.log(
      `   - Create book (admin): POST /api/books with userId: ${adminUser.id}`
    );
  } catch (error) {
    console.error("❌ Error seeding database:", error);
  }
};

export default seedData;

// Run seeding if this file is executed directly
if (import.meta.url === `file://${process.argv[1]}`) {
  seedData().finally(() => {
    sequelize.close();
  });
}
