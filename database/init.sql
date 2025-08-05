-- Library Management System Database Schema
-- This script initializes the PostgreSQL database with necessary extensions

-- Create extensions
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pg_trgm";

-- Create indexes for better search performance
-- These will be created automatically by Sequelize, but listing for reference

-- Books table indexes:
-- CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_books_title ON books USING gin(title gin_trgm_ops);
-- CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_books_author ON books USING gin(author gin_trgm_ops);
-- CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_books_isbn ON books(isbn);
-- CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_books_genre ON books(genre);
-- CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_books_available_quantity ON books(available_quantity);

-- Borrowers table indexes:
-- CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_borrowers_email ON borrowers(email);
-- CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_borrowers_name ON borrowers USING gin(name gin_trgm_ops);
-- CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_borrowers_active ON borrowers(is_active);

-- Borrowing records table indexes:
-- CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_borrowing_records_borrower_id ON borrowing_records(borrower_id);
-- CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_borrowing_records_book_id ON borrowing_records(book_id);
-- CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_borrowing_records_status ON borrowing_records(status);
-- CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_borrowing_records_due_date ON borrowing_records(due_date);
-- CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_borrowing_records_borrow_date ON borrowing_records(borrow_date);

-- Create a default admin user (password: admin123)
-- Note: This will be created after tables are set up by Sequelize
-- INSERT INTO users (id, username, email, password, role, created_at, updated_at) 
-- VALUES (
--   uuid_generate_v4(),
--   'admin',
--   'admin@library.com',
--   '$2a$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', -- bcrypt hash of 'admin123'
--   'admin',
--   NOW(),
--   NOW()
-- ) ON CONFLICT (email) DO NOTHING;
