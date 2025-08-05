import { models, sequelize } from './src/config/database.js';
import { Op } from 'sequelize';
import bcrypt from 'bcrypt';

const seedData = async () => {
  try {
    console.log('🌱 Starting database seeding...');

    // Clear existing test data (only the seeded data, not the admin user)
    console.log('🧹 Cleaning existing test data...');
    await models.BorrowingRecord.destroy({ where: {} });
    await models.Book.destroy({ 
      where: {
        isbn: {
          [Op.or]: [
            '978-0-7432-7356-5',
            '978-0-06-112008-4', 
            '978-0-452-28423-4',
            '978-0-14-143951-8',
            '978-0-316-76948-0'
          ]
        }
      }
    });
    await models.User.destroy({ 
      where: {
        email: {
          [Op.or]: [
            'alice@example.com',
            'bob@example.com', 
            'carol@example.com',
            'david@example.com'
          ]
        }
      }
    });

    // Create test users
    const users = [
      {
        name: 'Alice Johnson',
        email: 'alice@example.com',
        password: await bcrypt.hash('password123', 10),
        isAdmin: false
      },
      {
        name: 'Bob Smith',
        email: 'bob@example.com',
        password: await bcrypt.hash('password123', 10),
        isAdmin: false
      },
      {
        name: 'Carol Davis',
        email: 'carol@example.com',
        password: await bcrypt.hash('password123', 10),
        isAdmin: false
      },
      {
        name: 'David Wilson',
        email: 'david@example.com',
        password: await bcrypt.hash('password123', 10),
        isAdmin: false
      }
    ];

    const createdUsers = await models.User.bulkCreate(users, { returning: true });
    console.log(`✅ Created ${createdUsers.length} users`);

    // Create test books
    const books = [
      {
        title: 'The Great Gatsby',
        author: 'F. Scott Fitzgerald',
        isbn: '978-0-7432-7356-5',
        availableQuantity: 3,
        totalQuantity: 5,
        genre: 'Classic Literature',
        publicationYear: 1925,
        description: 'A classic American novel set in the Jazz Age'
      },
      {
        title: 'To Kill a Mockingbird',
        author: 'Harper Lee',
        isbn: '978-0-06-112008-4',
        availableQuantity: 2,
        totalQuantity: 4,
        genre: 'Classic Literature',
        publicationYear: 1960,
        description: 'A gripping tale of inequality and courage'
      },
      {
        title: '1984',
        author: 'George Orwell',
        isbn: '978-0-452-28423-4',
        availableQuantity: 1,
        totalQuantity: 3,
        genre: 'Dystopian Fiction',
        publicationYear: 1949,
        description: 'A dystopian social science fiction novel'
      },
      {
        title: 'Pride and Prejudice',
        author: 'Jane Austen',
        isbn: '978-0-14-143951-8',
        availableQuantity: 4,
        totalQuantity: 4,
        genre: 'Romance',
        publicationYear: 1813,
        description: 'A romantic novel of manners'
      },
      {
        title: 'The Catcher in the Rye',
        author: 'J.D. Salinger',
        isbn: '978-0-316-76948-0',
        availableQuantity: 2,
        totalQuantity: 3,
        genre: 'Coming-of-Age',
        publicationYear: 1951,
        description: 'A coming-of-age story in post-war America'
      }
    ];

    const createdBooks = await models.Book.bulkCreate(books, { returning: true });
    console.log(`✅ Created ${createdBooks.length} books`);

    // Create borrowing records with various dates and statuses
    const now = new Date();
    const borrowingRecords = [];

    // Last month records
    const lastMonth = new Date(now.getFullYear(), now.getMonth() - 1, 15);
    const lastMonthDue = new Date(lastMonth.getTime() + (14 * 24 * 60 * 60 * 1000)); // 14 days later

    // Current month records
    const currentMonth = new Date(now.getFullYear(), now.getMonth(), 10);
    const currentMonthDue = new Date(currentMonth.getTime() + (14 * 24 * 60 * 60 * 1000));

    // Create various borrowing scenarios
    borrowingRecords.push(
      // Last month - returned
      {
        user_id: createdUsers[0].id,
        book_id: createdBooks[0].id,
        borrow_date: lastMonth,
        due_date: lastMonthDue,
        return_date: new Date(lastMonth.getTime() + (10 * 24 * 60 * 60 * 1000)),
        status: 'returned',
        renewal_count: 0,
        notes: 'Returned early'
      },
      // Last month - overdue
      {
        user_id: createdUsers[1].id,
        book_id: createdBooks[1].id,
        borrow_date: lastMonth,
        due_date: lastMonthDue,
        return_date: null,
        status: 'overdue',
        renewal_count: 1,
        notes: 'Customer notified multiple times'
      },
      // Last month - returned late
      {
        user_id: createdUsers[2].id,
        book_id: createdBooks[2].id,
        borrow_date: lastMonth,
        due_date: lastMonthDue,
        return_date: new Date(lastMonthDue.getTime() + (5 * 24 * 60 * 60 * 1000)),
        status: 'returned',
        renewal_count: 0,
        notes: 'Returned 5 days late'
      },
      // Current month - active
      {
        user_id: createdUsers[0].id,
        book_id: createdBooks[3].id,
        borrow_date: currentMonth,
        due_date: currentMonthDue,
        return_date: null,
        status: 'borrowed',
        renewal_count: 0,
        notes: 'Currently borrowed'
      },
      // Current month - renewed
      {
        user_id: createdUsers[3].id,
        book_id: createdBooks[4].id,
        borrow_date: currentMonth,
        due_date: new Date(currentMonthDue.getTime() + (14 * 24 * 60 * 60 * 1000)), // Extended due date
        return_date: null,
        status: 'borrowed',
        renewal_count: 1,
        notes: 'Renewed once'
      },
      // 3 months ago
      {
        user_id: createdUsers[1].id,
        book_id: createdBooks[0].id,
        borrow_date: new Date(now.getFullYear(), now.getMonth() - 3, 5),
        due_date: new Date(now.getFullYear(), now.getMonth() - 3, 19),
        return_date: new Date(now.getFullYear(), now.getMonth() - 3, 18),
        status: 'returned',
        renewal_count: 0,
        notes: 'Historical record'
      },
      // More last month records to make Alice the most active borrower
      {
        user_id: createdUsers[0].id, // Alice
        book_id: createdBooks[1].id,
        borrow_date: new Date(now.getFullYear(), now.getMonth() - 1, 5),
        due_date: new Date(now.getFullYear(), now.getMonth() - 1, 19),
        return_date: new Date(now.getFullYear(), now.getMonth() - 1, 17),
        status: 'returned',
        renewal_count: 0,
        notes: 'Alice\'s second book last month'
      },
      {
        user_id: createdUsers[0].id, // Alice
        book_id: createdBooks[2].id,
        borrow_date: new Date(now.getFullYear(), now.getMonth() - 1, 20),
        due_date: new Date(now.getFullYear(), now.getMonth() - 1 + 1, 3),
        return_date: new Date(now.getFullYear(), now.getMonth() - 1 + 1, 1),
        status: 'returned',
        renewal_count: 1,
        notes: 'Alice\'s third book last month'
      }
    );

    await models.BorrowingRecord.bulkCreate(borrowingRecords);
    console.log(`✅ Created ${borrowingRecords.length} borrowing records`);

    console.log('🎉 Database seeding completed successfully!');
    console.log('\n📊 Summary:');
    console.log(`- Users: ${createdUsers.length}`);
    console.log(`- Books: ${createdBooks.length}`);
    console.log(`- Borrowing Records: ${borrowingRecords.length}`);

  } catch (error) {
    console.error('❌ Error seeding database:', error);
    throw error;
  } finally {
    await sequelize.close();
  }
};

// Run the seeding
seedData().catch(console.error);
