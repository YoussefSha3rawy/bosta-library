const request = require('supertest');
const { sequelize, models } = require('../src/config/database');
const app = require('../src/app');

describe('Book Management', () => {
  let authToken;
  let adminUser;
  let testBook;

  beforeAll(async () => {
    // Sync database for testing
    await sequelize.sync({ force: true });

    // Create admin user for testing
    adminUser = await models.User.create({
      username: 'testadmin',
      email: 'admin@test.com',
      password: 'password123',
      role: 'admin',
    });

    // Login to get auth token
    const loginResponse = await request(app)
      .post('/api/v1/auth/login')
      .send({
        username: 'testadmin',
        password: 'password123',
      });

    authToken = loginResponse.body.data.token;
  });

  afterAll(async () => {
    await sequelize.close();
  });

  beforeEach(async () => {
    // Clean up books before each test
    await models.Book.destroy({ where: {} });
  });

  describe('POST /api/v1/books', () => {
    it('should create a new book successfully', async () => {
      const bookData = {
        title: 'Test Book',
        author: 'Test Author',
        isbn: '9781234567897',
        availableQuantity: 5,
        totalQuantity: 5,
        shelfLocation: 'A1-001',
        genre: 'Fiction',
        publicationYear: 2023,
        description: 'A test book for unit testing',
      };

      const response = await request(app)
        .post('/api/v1/books')
        .set('Authorization', `Bearer ${authToken}`)
        .send(bookData)
        .expect(201);

      expect(response.body.success).toBe(true);
      expect(response.body.message).toBe('Book added successfully');
      expect(response.body.data.book).toHaveProperty('id');
      expect(response.body.data.book.title).toBe(bookData.title);
      expect(response.body.data.book.author).toBe(bookData.author);
      expect(response.body.data.book.isbn).toBe(bookData.isbn);

      testBook = response.body.data.book;
    });

    it('should return validation error for missing required fields', async () => {
      const invalidBookData = {
        title: 'Test Book',
        // Missing required fields: author, isbn, shelfLocation
      };

      const response = await request(app)
        .post('/api/v1/books')
        .set('Authorization', `Bearer ${authToken}`)
        .send(invalidBookData)
        .expect(400);

      expect(response.body.success).toBe(false);
      expect(response.body.message).toBe('Validation failed');
      expect(response.body.errors).toBeInstanceOf(Array);
    });

    it('should return error for duplicate ISBN', async () => {
      const bookData = {
        title: 'First Book',
        author: 'Test Author',
        isbn: '9781234567890',
        availableQuantity: 1,
        totalQuantity: 1,
        shelfLocation: 'A1-001',
      };

      // Create first book
      await request(app)
        .post('/api/v1/books')
        .set('Authorization', `Bearer ${authToken}`)
        .send(bookData)
        .expect(201);

      // Try to create second book with same ISBN
      const duplicateBookData = {
        ...bookData,
        title: 'Second Book',
      };

      const response = await request(app)
        .post('/api/v1/books')
        .set('Authorization', `Bearer ${authToken}`)
        .send(duplicateBookData)
        .expect(400);

      expect(response.body.success).toBe(false);
      expect(response.body.message).toContain('isbn');
    });

    it('should return error when available quantity exceeds total quantity', async () => {
      const invalidBookData = {
        title: 'Test Book',
        author: 'Test Author',
        isbn: '9781234567899',
        availableQuantity: 10,
        totalQuantity: 5, // Less than available quantity
        shelfLocation: 'A1-001',
      };

      const response = await request(app)
        .post('/api/v1/books')
        .set('Authorization', `Bearer ${authToken}`)
        .send(invalidBookData)
        .expect(400);

      expect(response.body.success).toBe(false);
      expect(response.body.message).toBe('Available quantity cannot exceed total quantity');
    });
  });

  describe('GET /api/v1/books', () => {
    beforeEach(async () => {
      // Create test books
      await models.Book.bulkCreate([
        {
          title: 'JavaScript Guide',
          author: 'John Doe',
          isbn: '9781111111111',
          availableQuantity: 3,
          totalQuantity: 5,
          shelfLocation: 'A1-001',
          genre: 'Programming',
        },
        {
          title: 'Python Basics',
          author: 'Jane Smith',
          isbn: '9782222222222',
          availableQuantity: 2,
          totalQuantity: 3,
          shelfLocation: 'A1-002',
          genre: 'Programming',
        },
        {
          title: 'Fiction Novel',
          author: 'Bob Wilson',
          isbn: '9783333333333',
          availableQuantity: 1,
          totalQuantity: 2,
          shelfLocation: 'B1-001',
          genre: 'Fiction',
        },
      ]);
    });

    it('should retrieve all books with pagination', async () => {
      const response = await request(app)
        .get('/api/v1/books')
        .set('Authorization', `Bearer ${authToken}`)
        .query({ page: 1, limit: 2 })
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.data.books).toHaveLength(2);
      expect(response.body.data.pagination).toHaveProperty('currentPage', 1);
      expect(response.body.data.pagination).toHaveProperty('totalPages', 2);
      expect(response.body.data.pagination).toHaveProperty('totalItems', 3);
    });

    it('should search books by title', async () => {
      const response = await request(app)
        .get('/api/v1/books')
        .set('Authorization', `Bearer ${authToken}`)
        .query({ q: 'JavaScript' })
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.data.books).toHaveLength(1);
      expect(response.body.data.books[0].title).toBe('JavaScript Guide');
    });

    it('should search books by author', async () => {
      const response = await request(app)
        .get('/api/v1/books')
        .set('Authorization', `Bearer ${authToken}`)
        .query({ q: 'Jane Smith' })
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.data.books).toHaveLength(1);
      expect(response.body.data.books[0].author).toBe('Jane Smith');
    });

    it('should sort books by author', async () => {
      const response = await request(app)
        .get('/api/v1/books')
        .set('Authorization', `Bearer ${authToken}`)
        .query({ sortBy: 'author', order: 'asc' })
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.data.books[0].author).toBe('Bob Wilson');
      expect(response.body.data.books[1].author).toBe('Jane Smith');
      expect(response.body.data.books[2].author).toBe('John Doe');
    });
  });

  describe('GET /api/v1/books/search', () => {
    beforeEach(async () => {
      await models.Book.create({
        title: 'Advanced JavaScript',
        author: 'Expert Author',
        isbn: '9784444444444',
        availableQuantity: 0, // Not available
        totalQuantity: 2,
        shelfLocation: 'A2-001',
        genre: 'Programming',
      });
    });

    it('should search books by genre', async () => {
      const response = await request(app)
        .get('/api/v1/books/search')
        .set('Authorization', `Bearer ${authToken}`)
        .query({ genre: 'Programming' })
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.data.books.length).toBeGreaterThan(0);
      expect(response.body.data.books[0].genre).toBe('Programming');
    });

    it('should filter available books', async () => {
      const response = await request(app)
        .get('/api/v1/books/search')
        .set('Authorization', `Bearer ${authToken}`)
        .query({ available: 'true' })
        .expect(200);

      expect(response.body.success).toBe(true);
      response.body.data.books.forEach(book => {
        expect(book.availableQuantity).toBeGreaterThan(0);
      });
    });

    it('should filter unavailable books', async () => {
      const response = await request(app)
        .get('/api/v1/books/search')
        .set('Authorization', `Bearer ${authToken}`)
        .query({ available: 'false' })
        .expect(200);

      expect(response.body.success).toBe(true);
      response.body.data.books.forEach(book => {
        expect(book.availableQuantity).toBe(0);
      });
    });
  });

  describe('PUT /api/v1/books/:id', () => {
    let bookToUpdate;

    beforeEach(async () => {
      bookToUpdate = await models.Book.create({
        title: 'Original Title',
        author: 'Original Author',
        isbn: '9785555555555',
        availableQuantity: 3,
        totalQuantity: 5,
        shelfLocation: 'C1-001',
      });
    });

    it('should update book details successfully', async () => {
      const updateData = {
        title: 'Updated Title',
        author: 'Updated Author',
        isbn: '9785555555555', // Same ISBN
        availableQuantity: 2,
        totalQuantity: 5,
        shelfLocation: 'C1-002',
        genre: 'Science',
      };

      const response = await request(app)
        .put(`/api/v1/books/${bookToUpdate.id}`)
        .set('Authorization', `Bearer ${authToken}`)
        .send(updateData)
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.data.book.title).toBe('Updated Title');
      expect(response.body.data.book.author).toBe('Updated Author');
      expect(response.body.data.book.genre).toBe('Science');
    });

    it('should return 404 for non-existent book', async () => {
      const nonExistentId = '123e4567-e89b-12d3-a456-426614174000';
      
      const response = await request(app)
        .put(`/api/v1/books/${nonExistentId}`)
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          title: 'Updated Title',
          author: 'Updated Author',
          isbn: '9786666666666',
          availableQuantity: 1,
          totalQuantity: 1,
          shelfLocation: 'A1-001',
        })
        .expect(404);

      expect(response.body.success).toBe(false);
      expect(response.body.message).toBe('Book not found');
    });
  });

  describe('DELETE /api/v1/books/:id', () => {
    let bookToDelete;

    beforeEach(async () => {
      bookToDelete = await models.Book.create({
        title: 'Book to Delete',
        author: 'Delete Author',
        isbn: '9787777777777',
        availableQuantity: 1,
        totalQuantity: 1,
        shelfLocation: 'D1-001',
      });
    });

    it('should delete book successfully', async () => {
      const response = await request(app)
        .delete(`/api/v1/books/${bookToDelete.id}`)
        .set('Authorization', `Bearer ${authToken}`)
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.message).toBe('Book deleted successfully');

      // Verify book is deleted
      const deletedBook = await models.Book.findByPk(bookToDelete.id);
      expect(deletedBook).toBeNull();
    });

    it('should return 404 for non-existent book', async () => {
      const nonExistentId = '123e4567-e89b-12d3-a456-426614174000';
      
      const response = await request(app)
        .delete(`/api/v1/books/${nonExistentId}`)
        .set('Authorization', `Bearer ${authToken}`)
        .expect(404);

      expect(response.body.success).toBe(false);
      expect(response.body.message).toBe('Book not found');
    });
  });

  describe('Authentication', () => {
    it('should return 401 for requests without token', async () => {
      const response = await request(app)
        .get('/api/v1/books')
        .expect(401);

      expect(response.body.success).toBe(false);
      expect(response.body.message).toContain('Access denied');
    });

    it('should return 401 for requests with invalid token', async () => {
      const response = await request(app)
        .get('/api/v1/books')
        .set('Authorization', 'Bearer invalid_token')
        .expect(401);

      expect(response.body.success).toBe(false);
      expect(response.body.message).toContain('Access denied');
    });
  });
});
