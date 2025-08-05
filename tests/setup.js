// Test setup file
process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = 'test_jwt_secret';
process.env.TEST_DB_NAME = 'library_db'; // Use existing database for now
process.env.DB_USER = 'library_user';
process.env.DB_PASSWORD = 'library_password';
process.env.DB_HOST = 'localhost';
process.env.REDIS_HOST = 'localhost';
