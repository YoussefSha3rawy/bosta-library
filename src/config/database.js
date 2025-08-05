const { Sequelize } = require('sequelize');

const sequelize = new Sequelize({
  host: process.env.DB_HOST || 'localhost',
  port: process.env.DB_PORT || 5432,
  database: process.env.DB_NAME || 'library_db',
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

// Import all models
const User = require('../models/User');
const Book = require('../models/Book');
const Borrower = require('../models/Borrower');
const BorrowingRecord = require('../models/BorrowingRecord');

// Initialize models
const models = {
  User: User(sequelize),
  Book: Book(sequelize),
  Borrower: Borrower(sequelize),
  BorrowingRecord: BorrowingRecord(sequelize),
};

// Setup associations
Object.keys(models).forEach(modelName => {
  if (models[modelName].associate) {
    models[modelName].associate(models);
  }
});

module.exports = {
  sequelize,
  models,
};
