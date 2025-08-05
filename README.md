# Library Management System

A comprehensive Library Management System built with Node.js, Express.js, PostgreSQL, Redis, and Docker. This system provides complete functionality for managing books, users, and borrowing operations with authentication, rate limiting, and comprehensive testing.

## 🚀 Features

- **Book Management**: Complete CRUD operations for books with search and filtering
- **User Management**: User registration, authentication, and profile management
- **Authentication**: JWT-based authentication with bcrypt password hashing
- **Authorization**: Role-based access control (Admin/Regular users)
- **Rate Limiting**: Custom Redis-based rate limiting for API protection
- **Borrowing System**: Book checkout, return, and renewal functionality
- **Search & Filter**: Advanced book search by title, author, genre, and ISBN
- **Docker Support**: Fully containerized application with docker-compose
- **Comprehensive Testing**: Unit tests with Jest and Supertest
- **Security**: Helmet security headers, CORS, input validation

## 🏗️ Architecture

- **Backend**: Node.js with Express.js (ES6 modules)
- **Database**: PostgreSQL with Sequelize ORM
- **Caching/Rate Limiting**: Redis
- **Authentication**: JWT (JSON Web Tokens)
- **Password Security**: bcrypt hashing
- **Containerization**: Docker with docker-compose
- **Testing**: Jest with Supertest
- **Validation**: Express-validator for input sanitization

## 📋 Prerequisites

- Node.js 18+
- Docker and Docker Compose
- PostgreSQL (if running without Docker)
- Redis (if running without Docker)

## 🛠️ Installation & Setup

### Option 1: Docker (Recommended)

1. **Clone the repository**

   ```bash
   git clone <repository-url>
   cd bosta-library
   ```

2. **Create environment file**

   ```bash
   cp .env.example .env
   ```

3. **Update environment variables in `.env`**

   ```env
   # Database Configuration
   DB_HOST=postgres
   DB_PORT=5432
   DB_NAME=library_db
   DB_USER=library_user
   DB_PASS=library_password
   TEST_DB_NAME=library_test_db

   # Redis Configuration
   REDIS_HOST=redis
   REDIS_PORT=6379

   # JWT Configuration
   JWT_SECRET=your-super-secret-jwt-key-change-this-in-production

   # Server Configuration
   NODE_ENV=development
   PORT=3000
   ```

4. **Start the application**

   ```bash
   docker-compose up --build
   ```

5. **Access the application**
   - API: http://localhost:3000
   - Database: localhost:5432
   - Redis: localhost:6379

### Option 2: Local Development

1. **Install dependencies**

   ```bash
   npm install
   ```

2. **Set up PostgreSQL and Redis locally**

3. **Update `.env` with your local database credentials**

4. **Start the application**
   ```bash
   npm run dev
   ```

## 📊 Database Schema

The application uses Sequelize ORM with the following models:

### User Model

```javascript
{
  id: UUID (Primary Key)
  name: String
  email: String (Unique)
  password: String (Hashed)
  registeredDate: Date
  isAdmin: Boolean
}
```

### Book Model

```javascript
{
  id: UUID (Primary Key)
  title: String
  author: String
  isbn: String (Unique)
  availableQuantity: Integer
  totalQuantity: Integer
  shelfLocation: String
  genre: String
  publicationYear: Integer
  description: Text
}
```

### BorrowingRecord Model

```javascript
{
  id: UUID (Primary Key)
  borrowerId: UUID (Foreign Key)
  bookId: UUID (Foreign Key)
  borrowDate: Date
  dueDate: Date
  returnDate: Date
  status: Enum ('borrowed', 'returned', 'overdue')
  renewalCount: Integer
  notes: Text
}
```

## 🔒 Rate Limiting

The application implements custom Redis-based rate limiting on the following endpoints:

### Book Search Endpoints (30 requests/minute)

- `GET /api/books` - Get all books with filtering
- `GET /api/books/:id` - Get specific book

### Authentication Endpoints (5 requests/15 minutes)

- `POST /api/auth/login` - User login
- `POST /api/auth/register` - User registration

Rate limiting headers are included in responses:

- `X-RateLimit-Limit`: Maximum requests allowed
- `X-RateLimit-Remaining`: Requests remaining in current window
- `X-RateLimit-Reset`: Timestamp when limit resets

## 📚 API Documentation

### Authentication Endpoints

#### Register User

```http
POST /api/auth/register
Content-Type: application/json

{
  "name": "John Doe",
  "email": "john@example.com",
  "password": "securePassword123",
  "isAdmin": false
}
```

**Response:**

```json
{
  "success": true,
  "message": "User registered successfully",
  "data": {
    "user": {
      "id": "uuid",
      "name": "John Doe",
      "email": "john@example.com",
      "registeredDate": "2025-08-05T20:00:00.000Z",
      "isAdmin": false
    }
  }
}
```

#### Login User

```http
POST /api/auth/login
Content-Type: application/json

{
  "email": "john@example.com",
  "password": "securePassword123"
}
```

**Response:**

```json
{
  "success": true,
  "message": "Login successful",
  "data": {
    "token": "jwt-token-here",
    "user": {
      "id": "uuid",
      "name": "John Doe",
      "email": "john@example.com",
      "isAdmin": false
    }
  }
}
```

#### Get Profile

```http
GET /api/auth/profile
Authorization: Bearer <jwt-token>
```

#### Change Password

```http
POST /api/auth/change-password
Authorization: Bearer <jwt-token>
Content-Type: application/json

{
  "currentPassword": "oldPassword",
  "newPassword": "newSecurePassword123"
}
```

### Book Endpoints

#### Get All Books (Rate Limited: 30/minute)

```http
GET /api/books?title=search&author=author&genre=fiction&page=1&limit=10
```

**Response:**

```json
{
  "books": [
    {
      "id": "uuid",
      "title": "Book Title",
      "author": "Author Name",
      "isbn": "9781234567890",
      "availableQuantity": 5,
      "totalQuantity": 5,
      "shelfLocation": "A1-001",
      "genre": "Fiction",
      "publicationYear": 2023,
      "description": "Book description"
    }
  ],
  "totalCount": 100,
  "currentPage": 1,
  "totalPages": 10
}
```

#### Get Book by ID (Rate Limited: 30/minute)

```http
GET /api/books/:id
```

#### Create Book (Admin Only)

```http
POST /api/books
Authorization: Bearer <admin-jwt-token>
Content-Type: application/json

{
  "title": "New Book",
  "author": "Author Name",
  "isbn": "9781234567890",
  "availableQuantity": 5,
  "totalQuantity": 5,
  "shelfLocation": "A1-001",
  "genre": "Fiction",
  "publicationYear": 2023,
  "description": "Book description"
}
```

#### Update Book (Admin Only)

```http
PUT /api/books/:id
Authorization: Bearer <admin-jwt-token>
Content-Type: application/json
```

#### Delete Book (Admin Only)

```http
DELETE /api/books/:id
Authorization: Bearer <admin-jwt-token>
```

### User Management Endpoints (Admin Only)

#### Get All Users

```http
GET /api/users
Authorization: Bearer <admin-jwt-token>
```

#### Get User by ID

```http
GET /api/users/:id
Authorization: Bearer <admin-jwt-token>
```

#### Update User

```http
PUT /api/users/:id
Authorization: Bearer <admin-jwt-token>
Content-Type: application/json

{
  "name": "Updated Name",
  "email": "updated@example.com",
  "isAdmin": true
}
```

#### Delete User

```http
DELETE /api/users/:id
Authorization: Bearer <admin-jwt-token>
```

#### Get User Borrowing History

```http
GET /api/users/:id/borrowing-history
Authorization: Bearer <admin-jwt-token>
```

### Borrowing Endpoints

#### Checkout Book

```http
POST /api/borrowing/checkout
Authorization: Bearer <jwt-token>
Content-Type: application/json

{
  "bookId": "book-uuid",
  "notes": "Optional notes"
}
```

#### Return Book

```http
POST /api/borrowing/return/:borrowingId
Authorization: Bearer <jwt-token>
Content-Type: application/json

{
  "notes": "Return notes"
}
```

#### Renew Book

```http
POST /api/borrowing/renew/:borrowingId
Authorization: Bearer <jwt-token>
```

#### Get Overdue Books

```http
GET /api/borrowing/overdue
Authorization: Bearer <jwt-token>
```

#### Get Borrowing Records

```http
GET /api/borrowing/records?status=borrowed&userId=uuid&bookId=uuid&page=1&limit=10
Authorization: Bearer <jwt-token>
```

## 🧪 Testing

The application includes comprehensive tests using Jest and Supertest.

### Run Tests

```bash
# Run all tests
npm test

# Run tests in watch mode
npm run test:watch

# Run tests with coverage
npm run test:coverage

# Run specific test file
npm test -- --testPathPattern=books.test.js
```

### Test Coverage

- **Book Management**: Complete CRUD operations and authorization
- **Rate Limiting**: Custom Redis-based rate limiting functionality
- **Authentication**: JWT token handling and user authentication
- **Authorization**: Admin and user role permissions

## 🚀 Scripts

```bash
# Development
npm run dev          # Start with nodemon
npm start           # Start production server

# Testing
npm test            # Run all tests
npm run test:watch  # Watch mode
npm run test:coverage # With coverage

# Database
npm run seed        # Seed database with sample data

# Docker
npm run docker:up   # Start Docker containers
npm run docker:down # Stop Docker containers
npm run docker:build # Build Docker images
```

## 🔧 Environment Variables

Create a `.env` file in the root directory:

```env
# Database Configuration
DB_HOST=localhost
DB_PORT=5432
DB_NAME=library_db
DB_USER=your_db_user
DB_PASS=your_db_password
TEST_DB_NAME=library_test_db

# Redis Configuration
REDIS_HOST=localhost
REDIS_PORT=6379

# JWT Configuration
JWT_SECRET=your-super-secret-jwt-key-change-this-in-production

# Server Configuration
NODE_ENV=development
PORT=3000
```

## 🐛 Error Handling

The application includes comprehensive error handling:

- **400 Bad Request**: Invalid input data
- **401 Unauthorized**: Missing or invalid authentication
- **403 Forbidden**: Insufficient permissions
- **404 Not Found**: Resource not found
- **429 Too Many Requests**: Rate limit exceeded
- **500 Internal Server Error**: Server errors

All errors return a consistent format:

```json
{
  "success": false,
  "message": "Error description",
  "error": "Detailed error information (development only)"
}
```

## 🛡️ Security Features

- **JWT Authentication**: Secure token-based authentication
- **Password Hashing**: bcrypt with salt rounds
- **Rate Limiting**: Custom Redis-based rate limiting
- **Input Validation**: Express-validator for all inputs
- **Security Headers**: Helmet.js for security headers
- **CORS**: Configurable CORS policy
- **Environment Variables**: Sensitive data protection

## 📁 Project Structure

```
src/
├── config/          # Database and Redis configuration
├── middleware/      # Authentication, validation, rate limiting
├── models/          # Sequelize database models
├── routes/          # API route handlers
└── app.js          # Express application setup

tests/              # Test files
scripts/            # Utility scripts
docker-compose.yml  # Docker container configuration
Dockerfile         # Docker image configuration
```

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

## 📝 License

This project is licensed under the MIT License - see the LICENSE file for details.

## 👥 Authors

- **Bosta Library Management Team**

## 🙏 Acknowledgments

- Express.js for the web framework
- Sequelize for ORM functionality
- Redis for caching and rate limiting
- Docker for containerization
- Jest for testing framework
