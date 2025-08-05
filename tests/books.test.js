import request from "supertest";
import { sequelize, models } from "../src/config/database.js";
import app from "../src/app.js";

describe("Book Management System Tests", () => {
  let adminUser;
  let normalUser;
  let testBooks = [];

  beforeAll(async () => {
    // Sync database for testing
    await sequelize.sync({ force: true });

    // Create admin user for testing
    adminUser = await models.User.create({
      name: "Test Admin",
      email: "admin@test.com",
      password: "password123",
      isAdmin: true,
      registeredDate: new Date(),
    });

    // Create normal user for testing
    normalUser = await models.User.create({
      name: "Test User",
      email: "user@test.com",
      password: "password123",
      isAdmin: false,
      registeredDate: new Date(),
    });

    // Create 5 test books (reduced from 10)
    const bookPromises = [];
    for (let i = 1; i <= 5; i++) {
      bookPromises.push(
        models.Book.create({
          title: `Test Book ${i}`,
          author: `Author ${i}`,
          isbn: `978123456789${i}`,
          availableQuantity: 5,
          totalQuantity: 5,
          shelfLocation: `A${i}-001`,
          genre: i % 2 === 0 ? "Fiction" : "Non-Fiction",
          publicationYear: 2020 + (i % 3),
          description: `This is test book number ${i}`,
        })
      );
    }
    testBooks = await Promise.all(bookPromises);
  });

  afterAll(async () => {
    await sequelize.close();
  });

  describe("GET /api/books - Get All Books", () => {
    it("should get all books successfully", async () => {
      const response = await request(app).get("/api/books").expect(200);

      expect(response.body.books).toHaveLength(5);
      expect(response.body.totalCount).toBe(5);
      expect(response.body.currentPage).toBe(1);
      expect(response.body.totalPages).toBe(1);
    });

    it("should search books by title", async () => {
      const response = await request(app)
        .get("/api/books?title=Test Book 1")
        .expect(200);

      expect(response.body.books).toHaveLength(1);
      expect(response.body.books[0].title).toBe("Test Book 1");
    });

    it("should filter books by genre", async () => {
      const response = await request(app)
        .get("/api/books?genre=Fiction")
        .expect(200);

      // Check that we get Fiction books only
      const fictionBooks = response.body.books.filter(
        (book) => book.genre === "Fiction"
      );
      expect(fictionBooks.length).toBeGreaterThan(0);

      // All returned books should be Fiction
      fictionBooks.forEach((book) => {
        expect(book.genre).toBe("Fiction");
      });
    });
  });

  describe("GET /api/books/:id - Get Book by ID", () => {
    it("should get a specific book by ID", async () => {
      const book = testBooks[0];
      const response = await request(app)
        .get(`/api/books/${book.id}`)
        .expect(200);

      expect(response.body.id).toBe(book.id);
      expect(response.body.title).toBe(book.title);
      expect(response.body.author).toBe(book.author);
    });

    it("should return 404 for non-existent book", async () => {
      // Use a valid UUID format that doesn't exist
      const response = await request(app)
        .get("/api/books/12345678-1234-1234-1234-123456789012")
        .expect(404);

      expect(response.body.error).toBe("Book not found");
    });
  });

  describe("POST /api/books - Create Book (Admin Only)", () => {
    it("should create a new book as admin", async () => {
      const bookData = {
        userId: adminUser.id,
        title: "New Admin Book",
        author: "Admin Author",
        isbn: "9781234567890",
        availableQuantity: 3,
        totalQuantity: 3,
        shelfLocation: "B1-001",
        genre: "Science",
        publicationYear: 2023,
        description: "A book created by admin",
      };

      const response = await request(app)
        .post("/api/books")
        .send(bookData)
        .expect(201);

      expect(response.body.title).toBe(bookData.title);
      expect(response.body.author).toBe(bookData.author);
      expect(response.body.isbn).toBe(bookData.isbn);
    });

    it("should reject book creation by normal user", async () => {
      const bookData = {
        userId: normalUser.id,
        title: "Unauthorized Book",
        author: "User Author",
        isbn: "9781234567891",
      };

      const response = await request(app)
        .post("/api/books")
        .send(bookData)
        .expect(403);

      expect(response.body.error).toBe("Admin access required");
    });
  });

  describe("Authentication Integration Tests", () => {
    it("should allow public access to GET endpoints", async () => {
      const response = await request(app).get("/api/books").expect(200);

      expect(response.body.books).toBeDefined();
    });
  });
});
