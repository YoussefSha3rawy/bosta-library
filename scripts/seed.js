const { models } = require('../src/config/database');

const seedData = async () => {
  try {
    console.log('🌱 Starting database seeding...');

    // Create admin user
    const adminUser = await models.User.findOrCreate({
      where: { email: 'admin@library.com' },
      defaults: {
        username: 'admin',
        email: 'admin@library.com',
        password: 'admin123',
        role: 'admin',
      },
    });

    // Create librarian user
    const librarianUser = await models.User.findOrCreate({
      where: { email: 'librarian@library.com' },
      defaults: {
        username: 'librarian',
        email: 'librarian@library.com',
        password: 'librarian123',
        role: 'librarian',
      },
    });

    console.log('✅ Users created');

    // Create sample books
    const books = await models.Book.bulkCreate([
      {
        title: 'The Great Gatsby',
        author: 'F. Scott Fitzgerald',
        isbn: '9780743273565',
        availableQuantity: 3,
        totalQuantity: 5,
        shelfLocation: 'A1-001',
        genre: 'Classic Literature',
        publicationYear: 1925,
        description: 'A classic American novel set in the Jazz Age.',
      },
      {
        title: 'To Kill a Mockingbird',
        author: 'Harper Lee',
        isbn: '9780061120084',
        availableQuantity: 2,
        totalQuantity: 3,
        shelfLocation: 'A1-002',
        genre: 'Classic Literature',
        publicationYear: 1960,
        description: 'A gripping tale of racial injustice and childhood innocence.',
      },
      {
        title: 'JavaScript: The Good Parts',
        author: 'Douglas Crockford',
        isbn: '9780596517748',
        availableQuantity: 4,
        totalQuantity: 4,
        shelfLocation: 'B2-015',
        genre: 'Programming',
        publicationYear: 2008,
        description: 'A comprehensive guide to JavaScript programming.',
      },
      {
        title: 'Clean Code',
        author: 'Robert C. Martin',
        isbn: '9780132350884',
        availableQuantity: 2,
        totalQuantity: 3,
        shelfLocation: 'B2-020',
        genre: 'Programming',
        publicationYear: 2008,
        description: 'A handbook of agile software craftsmanship.',
      },
      {
        title: '1984',
        author: 'George Orwell',
        isbn: '9780451524935',
        availableQuantity: 1,
        totalQuantity: 2,
        shelfLocation: 'A2-005',
        genre: 'Dystopian Fiction',
        publicationYear: 1949,
        description: 'A dystopian social science fiction novel.',
      },
    ], { ignoreDuplicates: true });

    console.log('✅ Books created');

    // Create sample borrowers
    const borrowers = await models.Borrower.bulkCreate([
      {
        name: 'John Doe',
        email: 'john.doe@email.com',
        phone: '1234567890',
        membershipType: 'regular',
        maxBooksAllowed: 5,
      },
      {
        name: 'Jane Smith',
        email: 'jane.smith@email.com',
        phone: '0987654321',
        membershipType: 'premium',
        maxBooksAllowed: 10,
      },
      {
        name: 'Bob Wilson',
        email: 'bob.wilson@email.com',
        phone: '5555555555',
        membershipType: 'student',
        maxBooksAllowed: 3,
      },
    ], { ignoreDuplicates: true });

    console.log('✅ Borrowers created');

    console.log('🎉 Database seeding completed successfully!');
    console.log('📋 Sample data created:');
    console.log('   - 2 users (admin, librarian)');
    console.log('   - 5 books');
    console.log('   - 3 borrowers');
    console.log('');
    console.log('🔑 Login credentials:');
    console.log('   Admin: admin@library.com / admin123');
    console.log('   Librarian: librarian@library.com / librarian123');

  } catch (error) {
    console.error('❌ Error seeding database:', error);
  }
};

module.exports = seedData;

// Run seeding if this file is executed directly
if (require.main === module) {
  const { sequelize } = require('../src/config/database');
  
  seedData().finally(() => {
    sequelize.close();
  });
}
