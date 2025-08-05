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
-- CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_borrowers_is_admin ON borrowers(is_admin);

-- Borrowing records table indexes:
-- CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_borrowing_records_borrower_id ON borrowing_records(borrower_id);
-- CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_borrowing_records_book_id ON borrowing_records(book_id);
-- CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_borrowing_records_status ON borrowing_records(status);
-- CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_borrowing_records_due_date ON borrowing_records(due_date);
-- CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_borrowing_records_borrow_date ON borrowing_records(borrow_date);

-- Create a default admin user after tables are set up by Sequelize
-- Note: Run this manually after the application creates the tables
-- INSERT INTO borrowers (id, name, email, registered_date, is_admin, created_at, updated_at) 
-- VALUES (
--   uuid_generate_v4(),
--   'Admin User',
--   'admin@library.com',
--   NOW(),
--   TRUE,
--   NOW(),
--   NOW()
-- ) ON CONFLICT (email) DO NOTHING;
