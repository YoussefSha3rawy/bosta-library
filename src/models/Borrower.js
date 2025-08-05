const { DataTypes } = require('sequelize');

module.exports = (sequelize) => {
  const Borrower = sequelize.define('Borrower', {
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true,
    },
    name: {
      type: DataTypes.STRING,
      allowNull: false,
      validate: {
        len: [1, 100],
      },
    },
    email: {
      type: DataTypes.STRING,
      allowNull: false,
      unique: true,
      validate: {
        isEmail: true,
      },
    },
    phone: {
      type: DataTypes.STRING,
      allowNull: true,
      validate: {
        len: [10, 15],
      },
    },
    registeredDate: {
      type: DataTypes.DATE,
      allowNull: false,
      defaultValue: DataTypes.NOW,
    },
    isActive: {
      type: DataTypes.BOOLEAN,
      defaultValue: true,
    },
    membershipType: {
      type: DataTypes.ENUM('regular', 'premium', 'student'),
      defaultValue: 'regular',
    },
    maxBooksAllowed: {
      type: DataTypes.INTEGER,
      defaultValue: 5,
      validate: {
        min: 1,
        max: 20,
      },
    },
  }, {
    tableName: 'borrowers',
    indexes: [
      {
        fields: ['email'],
        unique: true,
      },
      {
        fields: ['name'],
      },
    ],
  });

  Borrower.associate = (models) => {
    Borrower.hasMany(models.BorrowingRecord, {
      foreignKey: 'borrower_id',
      as: 'borrowingRecords',
    });
  };

  return Borrower;
};
