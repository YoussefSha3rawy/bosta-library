import express from 'express';
import { Op } from 'sequelize';
import { models } from '../config/database.js';
import { authenticate, authorize } from '../middleware/auth.js';
import createCsvWriter from 'csv-writer';
import XLSX from 'xlsx';
import fs from 'fs';
import path from 'path';

const router = express.Router();

// Ensure reports directory exists
const reportsDir = path.join(process.cwd(), 'reports');
if (!fs.existsSync(reportsDir)) {
  fs.mkdirSync(reportsDir, { recursive: true });
}

// Helper function to get date ranges
const getDateRange = (period) => {
  const now = new Date();
  let startDate, endDate;

  switch (period) {
    case 'last_month':
      startDate = new Date(now.getFullYear(), now.getMonth() - 1, 1);
      endDate = new Date(now.getFullYear(), now.getMonth(), 0);
      break;
    case 'last_3_months':
      startDate = new Date(now.getFullYear(), now.getMonth() - 3, 1);
      endDate = new Date(now.getFullYear(), now.getMonth(), 0);
      break;
    case 'last_6_months':
      startDate = new Date(now.getFullYear(), now.getMonth() - 6, 1);
      endDate = new Date(now.getFullYear(), now.getMonth(), 0);
      break;
    case 'current_month':
      startDate = new Date(now.getFullYear(), now.getMonth(), 1);
      endDate = now;
      break;
    default:
      // Default to last month
      startDate = new Date(now.getFullYear(), now.getMonth() - 1, 1);
      endDate = new Date(now.getFullYear(), now.getMonth(), 0);
  }

  return { startDate, endDate };
};

// Helper function to format borrowing data for export
const formatBorrowingData = (records) => {
  return records.map(record => ({
    borrowingId: record.id,
    borrowerName: record.user?.name || 'N/A',
    borrowerEmail: record.user?.email || 'N/A',
    bookTitle: record.book?.title || 'N/A',
    bookAuthor: record.book?.author || 'N/A',
    bookISBN: record.book?.isbn || 'N/A',
    borrowDate: record.borrow_date ? record.borrow_date.toISOString().split('T')[0] : 'N/A',
    dueDate: record.due_date ? record.due_date.toISOString().split('T')[0] : 'N/A',
    returnDate: record.return_date ? record.return_date.toISOString().split('T')[0] : 'Not Returned',
    status: record.status,
    renewalCount: record.renewal_count || 0,
    notes: record.notes || '',
    overdueDays: record.status === 'overdue' && record.due_date ? 
      Math.floor((new Date() - record.due_date) / (1000 * 60 * 60 * 24)) : 0
  }));
};

// Get analytical reports for borrowing process
router.get('/analytics/:period', authenticate, authorize(true), async (req, res, next) => {
  try {
    const { period } = req.params;
    const { startDate, endDate } = getDateRange(period);

    // Get borrowing statistics
    const totalBorrowings = await models.BorrowingRecord.count({
      where: {
        borrow_date: {
          [Op.between]: [startDate, endDate]
        }
      }
    });

    const activeBorrowings = await models.BorrowingRecord.count({
      where: {
        borrow_date: {
          [Op.between]: [startDate, endDate]
        },
        status: 'borrowed'
      }
    });

    const overdueBorrowings = await models.BorrowingRecord.count({
      where: {
        borrow_date: {
          [Op.between]: [startDate, endDate]
        },
        status: 'overdue'
      }
    });

    const returnedBorrowings = await models.BorrowingRecord.count({
      where: {
        borrow_date: {
          [Op.between]: [startDate, endDate]
        },
        status: 'returned'
      }
    });

    // Get most borrowed books
    const mostBorrowedBooks = await models.BorrowingRecord.findAll({
      where: {
        borrow_date: {
          [Op.between]: [startDate, endDate]
        }
      },
      include: [{
        model: models.Book,
        as: 'book',
        attributes: ['title', 'author', 'isbn']
      }],
      attributes: [
        'book_id',
        [models.BorrowingRecord.sequelize.fn('COUNT', models.BorrowingRecord.sequelize.col('BorrowingRecord.id')), 'borrowCount']
      ],
      group: ['book_id', 'book.id', 'book.title', 'book.author', 'book.isbn'],
      order: [[models.BorrowingRecord.sequelize.fn('COUNT', models.BorrowingRecord.sequelize.col('BorrowingRecord.id')), 'DESC']],
      limit: 10
    });

    // Get most active borrowers
    const mostActiveBorrowers = await models.BorrowingRecord.findAll({
      where: {
        borrow_date: {
          [Op.between]: [startDate, endDate]
        }
      },
      include: [{
        model: models.User,
        as: 'user',
        attributes: ['name', 'email']
      }],
      attributes: [
        'user_id',
        [models.BorrowingRecord.sequelize.fn('COUNT', models.BorrowingRecord.sequelize.col('BorrowingRecord.id')), 'borrowCount']
      ],
      group: ['user_id', 'user.id', 'user.name', 'user.email'],
      order: [[models.BorrowingRecord.sequelize.fn('COUNT', models.BorrowingRecord.sequelize.col('BorrowingRecord.id')), 'DESC']],
      limit: 10
    });

    // Calculate return rate
    const returnRate = totalBorrowings > 0 ? 
      ((returnedBorrowings / totalBorrowings) * 100).toFixed(2) : 0;

    // Calculate overdue rate
    const overdueRate = totalBorrowings > 0 ? 
      ((overdueBorrowings / totalBorrowings) * 100).toFixed(2) : 0;

    res.json({
      success: true,
      message: 'Analytics report generated successfully',
      data: {
        period,
        dateRange: {
          startDate: startDate.toISOString().split('T')[0],
          endDate: endDate.toISOString().split('T')[0]
        },
        statistics: {
          totalBorrowings,
          activeBorrowings,
          overdueBorrowings,
          returnedBorrowings,
          returnRate: `${returnRate}%`,
          overdueRate: `${overdueRate}%`
        },
        mostBorrowedBooks: mostBorrowedBooks.map(record => ({
          book: record.book,
          borrowCount: parseInt(record.get('borrowCount'))
        })),
        mostActiveBorrowers: mostActiveBorrowers.map(record => ({
          borrower: record.user,
          borrowCount: parseInt(record.get('borrowCount'))
        }))
      }
    });

  } catch (error) {
    next(error);
  }
});

// Export all borrowing processes of a specific period
router.get('/export/borrowings/:period/:format', authenticate, authorize(true), async (req, res, next) => {
  try {
    const { period, format } = req.params;
    const { startDate, endDate } = getDateRange(period);

    if (!['csv', 'xlsx'].includes(format.toLowerCase())) {
      return res.status(400).json({
        success: false,
        message: 'Invalid format. Supported formats: csv, xlsx'
      });
    }

    // Get all borrowing records for the period
    const borrowingRecords = await models.BorrowingRecord.findAll({
      where: {
        borrow_date: {
          [Op.between]: [startDate, endDate]
        }
      },
      include: [
        {
          model: models.Book,
          as: 'book',
          attributes: ['title', 'author', 'isbn']
        },
        {
          model: models.User,
          as: 'user',
          attributes: ['name', 'email']
        }
      ],
      order: [['borrow_date', 'DESC']]
    });

    const formattedData = formatBorrowingData(borrowingRecords);
    const timestamp = new Date().toISOString().replace(/[:.]/g, '-').split('T')[0];
    const filename = `borrowings_${period}_${timestamp}`;

    if (format.toLowerCase() === 'csv') {
      const csvPath = path.join(reportsDir, `${filename}.csv`);
      
      const csvWriter = createCsvWriter.createObjectCsvWriter({
        path: csvPath,
        header: [
          { id: 'borrowingId', title: 'Borrowing ID' },
          { id: 'borrowerName', title: 'Borrower Name' },
          { id: 'borrowerEmail', title: 'Borrower Email' },
          { id: 'bookTitle', title: 'Book Title' },
          { id: 'bookAuthor', title: 'Book Author' },
          { id: 'bookISBN', title: 'Book ISBN' },
          { id: 'borrowDate', title: 'Borrow Date' },
          { id: 'dueDate', title: 'Due Date' },
          { id: 'returnDate', title: 'Return Date' },
          { id: 'status', title: 'Status' },
          { id: 'renewalCount', title: 'Renewal Count' },
          { id: 'overdueDays', title: 'Overdue Days' },
          { id: 'notes', title: 'Notes' }
        ]
      });

      await csvWriter.writeRecords(formattedData);
      
      res.download(csvPath, `${filename}.csv`, (err) => {
        if (err) {
          console.error('Error downloading file:', err);
        }
        // Clean up file after download
        fs.unlink(csvPath, (unlinkErr) => {
          if (unlinkErr) console.error('Error deleting temp file:', unlinkErr);
        });
      });

    } else if (format.toLowerCase() === 'xlsx') {
      const worksheet = XLSX.utils.json_to_sheet(formattedData);
      const workbook = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(workbook, worksheet, 'Borrowing Records');

      const xlsxPath = path.join(reportsDir, `${filename}.xlsx`);
      XLSX.writeFile(workbook, xlsxPath);

      res.download(xlsxPath, `${filename}.xlsx`, (err) => {
        if (err) {
          console.error('Error downloading file:', err);
        }
        // Clean up file after download
        fs.unlink(xlsxPath, (unlinkErr) => {
          if (unlinkErr) console.error('Error deleting temp file:', unlinkErr);
        });
      });
    }

  } catch (error) {
    next(error);
  }
});

// Export overdue borrowings of a specific period
router.get('/export/overdue/:period/:format', authenticate, authorize(true), async (req, res, next) => {
  try {
    const { period, format } = req.params;
    const { startDate, endDate } = getDateRange(period);

    if (!['csv', 'xlsx'].includes(format.toLowerCase())) {
      return res.status(400).json({
        success: false,
        message: 'Invalid format. Supported formats: csv, xlsx'
      });
    }

    // Get overdue borrowing records for the period
    const overdueBorrowings = await models.BorrowingRecord.findAll({
      where: {
        [Op.and]: [
          {
            borrow_date: {
              [Op.between]: [startDate, endDate]
            }
          },
          {
            [Op.or]: [
              { status: 'overdue' },
              {
                [Op.and]: [
                  { status: 'borrowed' },
                  { due_date: { [Op.lt]: new Date() } }
                ]
              }
            ]
          }
        ]
      },
      include: [
        {
          model: models.Book,
          as: 'book',
          attributes: ['title', 'author', 'isbn']
        },
        {
          model: models.User,
          as: 'user',
          attributes: ['name', 'email']
        }
      ],
      order: [['due_date', 'ASC']]
    });

    const formattedData = formatBorrowingData(overdueBorrowings);
    const timestamp = new Date().toISOString().replace(/[:.]/g, '-').split('T')[0];
    const filename = `overdue_borrowings_${period}_${timestamp}`;

    if (format.toLowerCase() === 'csv') {
      const csvPath = path.join(reportsDir, `${filename}.csv`);
      
      const csvWriter = createCsvWriter.createObjectCsvWriter({
        path: csvPath,
        header: [
          { id: 'borrowingId', title: 'Borrowing ID' },
          { id: 'borrowerName', title: 'Borrower Name' },
          { id: 'borrowerEmail', title: 'Borrower Email' },
          { id: 'bookTitle', title: 'Book Title' },
          { id: 'bookAuthor', title: 'Book Author' },
          { id: 'bookISBN', title: 'Book ISBN' },
          { id: 'borrowDate', title: 'Borrow Date' },
          { id: 'dueDate', title: 'Due Date' },
          { id: 'returnDate', title: 'Return Date' },
          { id: 'status', title: 'Status' },
          { id: 'renewalCount', title: 'Renewal Count' },
          { id: 'overdueDays', title: 'Overdue Days' },
          { id: 'notes', title: 'Notes' }
        ]
      });

      await csvWriter.writeRecords(formattedData);
      
      res.download(csvPath, `${filename}.csv`, (err) => {
        if (err) {
          console.error('Error downloading file:', err);
        }
        // Clean up file after download
        fs.unlink(csvPath, (unlinkErr) => {
          if (unlinkErr) console.error('Error deleting temp file:', unlinkErr);
        });
      });

    } else if (format.toLowerCase() === 'xlsx') {
      const worksheet = XLSX.utils.json_to_sheet(formattedData);
      const workbook = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(workbook, worksheet, 'Overdue Borrowings');

      const xlsxPath = path.join(reportsDir, `${filename}.xlsx`);
      XLSX.writeFile(workbook, xlsxPath);

      res.download(xlsxPath, `${filename}.xlsx`, (err) => {
        if (err) {
          console.error('Error downloading file:', err);
        }
        // Clean up file after download
        fs.unlink(xlsxPath, (unlinkErr) => {
          if (unlinkErr) console.error('Error deleting temp file:', unlinkErr);
        });
      });
    }

  } catch (error) {
    next(error);
  }
});

// Get summary of available reports
router.get('/summary', authenticate, authorize(true), async (req, res, next) => {
  try {
    const availablePeriods = [
      { value: 'current_month', label: 'Current Month' },
      { value: 'last_month', label: 'Last Month' },
      { value: 'last_3_months', label: 'Last 3 Months' },
      { value: 'last_6_months', label: 'Last 6 Months' }
    ];

    const availableFormats = [
      { value: 'csv', label: 'CSV Format' },
      { value: 'xlsx', label: 'Excel Format' }
    ];

    const reportTypes = [
      {
        type: 'analytics',
        description: 'Analytical reports with statistics and insights',
        endpoint: '/api/reports/analytics/{period}',
        example: '/api/reports/analytics/last_month'
      },
      {
        type: 'borrowings_export',
        description: 'Export all borrowing records for a period',
        endpoint: '/api/reports/export/borrowings/{period}/{format}',
        example: '/api/reports/export/borrowings/last_month/csv'
      },
      {
        type: 'overdue_export',
        description: 'Export overdue borrowing records for a period',
        endpoint: '/api/reports/export/overdue/{period}/{format}',
        example: '/api/reports/export/overdue/last_month/xlsx'
      }
    ];

    res.json({
      success: true,
      message: 'Reports summary retrieved successfully',
      data: {
        availablePeriods,
        availableFormats,
        reportTypes
      }
    });

  } catch (error) {
    next(error);
  }
});

export default router;
