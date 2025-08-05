const { DataTypes } = require('sequelize');

module.exports = (sequelize) => {
  const BorrowingRecord = sequelize.define('BorrowingRecord', {
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true,
    },
    borrower_id: {
      type: DataTypes.UUID,
      allowNull: false,
      references: {
        model: 'borrowers',
        key: 'id',
      },
    },
    book_id: {
      type: DataTypes.UUID,
      allowNull: false,
      references: {
        model: 'books',
        key: 'id',
      },
    },
    borrow_date: {
      type: DataTypes.DATE,
      allowNull: false,
      defaultValue: DataTypes.NOW,
    },
    due_date: {
      type: DataTypes.DATE,
      allowNull: false,
    },
    return_date: {
      type: DataTypes.DATE,
      allowNull: true,
    },
    status: {
      type: DataTypes.ENUM('borrowed', 'returned', 'overdue'),
      defaultValue: 'borrowed',
    },
    renewal_count: {
      type: DataTypes.INTEGER,
      defaultValue: 0,
      validate: {
        min: 0,
        max: 3, // Maximum 3 renewals
      },
    },
    fine: {
      type: DataTypes.DECIMAL(10, 2),
      defaultValue: 0.00,
      validate: {
        min: 0,
      },
    },
    notes: {
      type: DataTypes.TEXT,
      allowNull: true,
    },
  }, {
    tableName: 'borrowing_records',
    indexes: [
      {
        fields: ['borrower_id'],
      },
      {
        fields: ['book_id'],
      },
      {
        fields: ['status'],
      },
      {
        fields: ['due_date'],
      },
      {
        fields: ['borrow_date'],
      },
    ],
    hooks: {
      beforeCreate: (record) => {
        // Set due date to 14 days from borrow date if not specified
        if (!record.due_date) {
          const dueDate = new Date(record.borrow_date);
          dueDate.setDate(dueDate.getDate() + 14);
          record.due_date = dueDate;
        }
      },
      beforeUpdate: (record) => {
        // Update status based on return date and due date
        if (record.return_date) {
          record.status = 'returned';
        } else if (new Date() > record.due_date && record.status === 'borrowed') {
          record.status = 'overdue';
        }
      },
    },
  });

  BorrowingRecord.associate = (models) => {
    BorrowingRecord.belongsTo(models.Borrower, {
      foreignKey: 'borrower_id',
      as: 'borrower',
    });
    
    BorrowingRecord.belongsTo(models.Book, {
      foreignKey: 'book_id',
      as: 'book',
    });
  };

  return BorrowingRecord;
};
