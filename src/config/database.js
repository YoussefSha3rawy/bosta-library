import { Sequelize } from 'sequelize';
import Book from '../models/Book.js';
import User from '../models/User.js';
import BorrowingRecord from '../models/BorrowingRecord.js';

// Use test database when in test environment
const getDatabaseName = () => {
  if (process.env.NODE_ENV === 'test') {
    return process.env.TEST_DB_NAME || 'library_test_db';
  }
  return process.env.DB_NAME || 'library_db';
};

const sequelize = new Sequelize({
  host: process.env.DB_HOST || 'localhost',
  port: process.env.DB_PORT || 5432,
  database: getDatabaseName(),
  username: process.env.DB_USER || 'library_user',
  password: process.env.DB_PASSWORD || 'library_password',
  dialect: 'postgres',
  logging: process.env.NODE_ENV === 'development' ? console.log : false,
  pool: {
    max: 5,
    min: 0,
    acquire: 30000,
    idle: 10000,
  },
  define: {
    timestamps: true,
    underscored: true,
    freezeTableName: true,
  },
});

// Initialize models
const models = {
  Book: Book(sequelize),
  User: User(sequelize),
  BorrowingRecord: BorrowingRecord(sequelize),
};

// Setup associations
Object.keys(models).forEach(modelName => {
  if (models[modelName].associate) {
    models[modelName].associate(models);
  }
});

// Create the database connection
const connectDB = async () => {
  try {
    await sequelize.authenticate();
    console.log('Database connection has been established successfully.');
    
    if (process.env.NODE_ENV !== 'production') {
      await sequelize.sync({ alter: true });
      console.log('Database synchronized.');
    }
  } catch (error) {
    console.error('Unable to connect to the database:', error);
    process.exit(1);
  }
};

export { sequelize, models, connectDB };
