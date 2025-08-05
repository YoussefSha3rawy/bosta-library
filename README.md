# Library Management System

A comprehensive library management system built with Node.js, PostgreSQL, Redis, and Docker. This system manages books, borrowers, and borrowing processes with features like authentication, rate limiting, and comprehensive API documentation.

## Features

### 📚 Book Management
- Add, update, delete, and list books
- Search books by title, author, ISBN, or genre
- Track book availability and quantities
- Shelf location management

### 👥 Borrower Management
- Register and manage borrowers
- Different membership types (regular, premium, student)
- Track borrower details and borrowing limits

### 🔄 Borrowing Process
- Check out and return books
- Automatic due date tracking
- Book renewal system (up to 3 renewals)
- Overdue book tracking with fine calculation
- Borrowing history

### 🔐 Security & Performance
- JWT-based authentication
- Role-based access control (admin, librarian)
- Rate limiting with Redis
- Input validation and sanitization
- SQL injection protection

### 🐳 DevOps & Infrastructure
- Dockerized application with docker-compose
- PostgreSQL database with optimized indexes
- Redis for caching and rate limiting
- Comprehensive API documentation with Swagger
- Unit tests with Jest

## Database Schema

```mermaid
erDiagram
    users {
        uuid id PK
        string username
        string email
        string password
        enum role
        boolean is_active
        timestamp created_at
        timestamp updated_at
    }
    
    books {
        uuid id PK
        string title
        string author
        string isbn
        integer available_quantity
        integer total_quantity
        string shelf_location
        string genre
        integer publication_year
        text description
        timestamp created_at
        timestamp updated_at
    }
    
    borrowers {
        uuid id PK
        string name
        string email
        string phone
        date registered_date
        boolean is_active
        enum membership_type
        integer max_books_allowed
        timestamp created_at
        timestamp updated_at
    }
    
    borrowing_records {
        uuid id PK
        uuid borrower_id FK
        uuid book_id FK
        date borrow_date
        date due_date
        date return_date
        enum status
        integer renewal_count
        decimal fine
        text notes
        timestamp created_at
        timestamp updated_at
    }
    
    borrowers ||--o{ borrowing_records : has
    books ||--o{ borrowing_records : borrowed_in
```

## Installation & Setup

### Prerequisites
- Node.js 18+ 
- Docker and Docker Compose
- PostgreSQL (if running locally)
- Redis (if running locally)

### Quick Start with Docker

1. **Clone the repository**
   ```bash
   git clone <repository-url>
   cd bosta-library
   ```

2. **Copy environment variables**
   ```bash
   cp .env.example .env
   ```

3. **Start with Docker Compose**
   ```bash
   docker-compose up -d
   ```

4. **Access the application**
   - API: http://localhost:3000
   - API Documentation: http://localhost:3000/api-docs
   - Health Check: http://localhost:3000/health

### Local Development Setup

1. **Install dependencies**
   ```bash
   npm install
   ```

2. **Set up environment variables**
   ```bash
   cp .env.example .env
   # Edit .env with your local database credentials
   ```

3. **Start PostgreSQL and Redis**
   ```bash
   # Using Docker for databases only
   docker-compose up postgres redis -d
   ```

4. **Run the application**
   ```bash
   npm run dev
   ```

## API Endpoints

### Authentication
- `POST /api/v1/auth/login` - User login
- `POST /api/v1/auth/register` - Register new user (Admin only)
- `GET /api/v1/auth/profile` - Get current user profile
- `POST /api/v1/auth/change-password` - Change password

### Books
- `GET /api/v1/books` - List all books (with pagination and search)
- `GET /api/v1/books/search` - Advanced book search (Rate limited)
- `GET /api/v1/books/:id` - Get book by ID
- `POST /api/v1/books` - Add new book
- `PUT /api/v1/books/:id` - Update book
- `DELETE /api/v1/books/:id` - Delete book

### Borrowers
- `GET /api/v1/borrowers` - List all borrowers
- `GET /api/v1/borrowers/:id` - Get borrower by ID
- `GET /api/v1/borrowers/:id/books` - Get books borrowed by borrower
- `POST /api/v1/borrowers` - Register new borrower
- `PUT /api/v1/borrowers/:id` - Update borrower
- `DELETE /api/v1/borrowers/:id` - Delete borrower

### Borrowing
- `POST /api/v1/borrowing/checkout` - Check out a book
- `POST /api/v1/borrowing/return/:id` - Return a book
- `POST /api/v1/borrowing/renew/:id` - Renew a borrowed book
- `GET /api/v1/borrowing/overdue` - Get overdue books
- `GET /api/v1/borrowing/records` - Get borrowing records

## Rate Limiting

The system implements rate limiting on two endpoints:

1. **Authentication endpoints** (`/api/v1/auth/login`): 5 requests per 15 minutes
2. **Book search endpoints** (`/api/v1/books/search`): 30 requests per minute

## Authentication

The API uses JWT (JSON Web Tokens) for authentication. Include the token in the Authorization header:

```
Authorization: Bearer <your-jwt-token>
```

### Default Admin User
After starting the application, create an admin user:

```bash
curl -X POST http://localhost:3000/api/v1/auth/register \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer <admin-token>" \
  -d '{
    "username": "admin",
    "email": "admin@library.com",
    "password": "admin123",
    "role": "admin"
  }'
```

## Testing

### Run Tests
```bash
# Run all tests
npm test

# Run tests with coverage
npm run test:coverage

# Run tests in watch mode
npm run test:watch
```

### Test Structure
- `tests/books.test.js` - Comprehensive tests for book management
- `tests/setup.js` - Test configuration and setup

## Environment Variables

| Variable | Description | Default |
|----------|-------------|---------|
| `NODE_ENV` | Environment mode | development |
| `PORT` | Server port | 3000 |
| `DB_HOST` | PostgreSQL host | localhost |
| `DB_PORT` | PostgreSQL port | 5432 |
| `DB_NAME` | Database name | library_db |
| `DB_USER` | Database user | library_user |
| `DB_PASSWORD` | Database password | library_password |
| `REDIS_HOST` | Redis host | localhost |
| `REDIS_PORT` | Redis port | 6379 |
| `JWT_SECRET` | JWT secret key | (required) |
| `JWT_EXPIRES_IN` | JWT expiration time | 24h |

## Development Scripts

```bash
# Start development server with auto-reload
npm run dev

# Start production server
npm start

# Run database migrations
npm run db:migrate

# Seed database with sample data
npm run db:seed

# Build and start with Docker
npm run docker:build
npm run docker:up

# Stop Docker containers
npm run docker:down
```

## API Documentation

Interactive API documentation is available at `/api-docs` when the server is running. The documentation includes:

- All endpoint descriptions
- Request/response schemas
- Authentication requirements
- Example requests and responses

## Performance Optimizations

1. **Database Indexes**: Optimized indexes for frequent search operations
2. **Rate Limiting**: Prevents API abuse with Redis-based rate limiting
3. **Pagination**: All list endpoints support pagination
4. **Connection Pooling**: PostgreSQL connection pooling for better performance
5. **Caching**: Redis for session management and rate limiting

## Security Features

1. **Input Validation**: Comprehensive request validation with express-validator
2. **SQL Injection Prevention**: Sequelize ORM with parameterized queries
3. **Authentication**: JWT-based authentication
4. **Authorization**: Role-based access control
5. **Rate Limiting**: Prevents brute force attacks
6. **Helmet**: Security headers for Express.js
7. **Password Hashing**: bcrypt for secure password storage

## Contributing

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add some amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

## License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

## Support

For support and questions, please open an issue in the repository or contact the development team.
