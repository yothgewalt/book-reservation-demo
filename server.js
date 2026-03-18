const express = require('express');
const { Sequelize, DataTypes } = require('sequelize');

const sequelize = new Sequelize({
    dialect: 'sqlite',
    storage: './library.sqlite',
    logging: false
});

const User = sequelize.define("user", {
    id: {
        type: DataTypes.INTEGER,
        autoIncrement: true,
        primaryKey: true
    },
    name: {
        type: DataTypes.STRING,
        allowNull: false
    },
    phoneNumber: {
        type: DataTypes.STRING,
        allowNull: false
    }
}, {
    timestamps: false
});

const Book = sequelize.define("book", {
    id: {
        type: DataTypes.INTEGER,
        autoIncrement: true,
        primaryKey: true
    },
    title: {
        type: DataTypes.STRING,
        allowNull: false
    },
    author: {
        type: DataTypes.STRING,
        defaultValue: "Unknown"
    },
    totalCopies: {
        type: DataTypes.INTEGER,
        defaultValue: 1
    },
    isAvailable: {
        type: DataTypes.BOOLEAN,
        defaultValue: true
    }
}, {
    timestamps: false
});

const BookBorrow = sequelize.define("book_borrow", {
    id: {
        type: DataTypes.INTEGER,
        autoIncrement: true,
        primaryKey: true
    },
    userId: {
        type: DataTypes.INTEGER,
        allowNull: false,
        references: {
            model: User,
            key: "id"
        }
    },
    bookId: {
        type: DataTypes.INTEGER,
        allowNull: false,
        references: {
            model: Book,
            key: "id"
        }
    },
    borrowDate: {
        type: DataTypes.DATE,
        defaultValue: Sequelize.NOW,
        allowNull: false
    },
    returnDate: {
        type: DataTypes.DATE,
        allowNull: false
    }
}, {
    timestamps: false
})

// Important: Define associations
User.hasMany(BookBorrow, { foreignKey: "userId" });
Book.hasMany(BookBorrow, { foreignKey: "bookId" });
BookBorrow.belongsTo(User, { foreignKey: "userId" });
BookBorrow.belongsTo(Book, { foreignKey: "bookId" });

sequelize.sync().then(() => {
    console.log("Database synced successfully.");
})

const app = express();

app.use(express.json())

app.post("/users", async (req, res) => {
    const body = req.body;

    if (!body.name || !body.phoneNumber) {
        return res.status(400).json({ error: "Name and phone number are required." });
    }

    if (body.name.length < 3) {
        return res.status(400).json({ error: "Name must be at least 3 characters long." });
    }

    if (body.phoneNumber.length !== 10) {
        return res.status(400).json({ error: "Phone number must be exactly 10 digits long." });
    }

    try {
        const user = await User.create(body);
        return res.status(201).json(user);
    } catch (error) {
        return res.status(500).json({ error: "An error occurred while creating the user." });
    }
});

app.get("/users", async (_, res) => {
    try {
        const users = await User.findAll();
        return res.json(users);
    } catch (error) {
        return res.status(500).json({ error: "An error occurred while fetching the users." });
    }
});

app.put("/users/:id", async (req, res) => {
    const userId = req.params.id;
    const body = req.body;

    if (!body.name || !body.phoneNumber) {
        return res.status(400).json({ error: "Name and phone number are required." });
    }

    if (body.name.length < 3) {
        return res.status(400).json({ error: "Name must be at least 3 characters long." });
    }

    if (body.phoneNumber.length !== 10) {
        return res.status(400).json({ error: "Phone number must be exactly 10 digits long." });
    }

    try {
        const user = await User.findByPk(userId);
        if (!user) {
            return res.status(404).json({ error: "User not found." });
        }
        await User.update(body, { where: { id: userId } });

        return res.json({ message: "User updated successfully." });
    } catch (error) {
        return res.status(500).json({ error: "An error occurred while updating the user." });
    }
});

app.delete("/users/:id", async (req, res) => {
    const userId = req.params.id;

    try {
        const user = await User.findByPk(userId);
        if (!user) {
            return res.status(404).json({ error: "User not found." });
        }

        await User.destroy({ where: { id: userId }})
        return res.json({ message: "User deleted successfully." });
    } catch (error) {
        return res.status(500).json({ error: "An error occurred while deleting the user." });
    }
})

app.post("/books", async (req, res) => {
    const body = req.body;
    try {
        const book = await Book.create(body);
        return res.status(201).json(book);
    } catch (error) {
        return res.status(500).json({ error: "An error occurred while creating the book." });
    }
});

app.get("/books", async (_, res) => {
    try { 
        const books = await Book.findAll();
        return res.json(books);
    } catch (error) {
        return res.status(500).json({ error: "An error occurred while fetching the books." });
    }
});

app.put("/books/:id", async (req, res) => {
    const bookId = req.params.id;
    const body = req.body;

    try {
        const book = await Book.findByPk(bookId);
        if (!book) {
            return res.status(404).json({ error: "Book not found." });
        }
        await Book.update(body, { where: { id: bookId } });

        return res.json({ message: "Book updated successfully." });
    } catch (error) {
        return res.status(500).json({ error: "An error occurred while updating the book." });
    }
});

app.delete("/books/:id", async (req, res) => {
    const bookId = req.params.id;

    try {
        const book = await Book.findByPk(bookId);
        if (!book) {
            return res.status(404).json({ error: "Book not found." });
        }

        await Book.destroy({ where: { id: bookId }})
        return res.json({ message: "Book deleted successfully." });
    } catch (error) {
        return res.status(500).json({ error: "An error occurred while deleting the book." });
    }
});

app.post("/library/:user_id/borrow/:book_id", async (req, res) => {
    const userId = req.params.user_id
    const bookId = req.params.book_id

    try {
        const user = await User.findByPk(userId);
        if (!user) {
            return res.status(404).json({ error: "User not found." });
        }

        const book = await Book.findByPk(bookId);
        if (!book) {
            return res.status(404).json({ error: "Book not found." });
        }

        if (!book.isAvailable) {
            return res.status(400).json({ error: "Book is currently not available." });
        }

        if (book.totalCopies < 1) {
            return res.status(400).json({ error: "No copies of the book are currently available." });
        }

        await BookBorrow.create({
            userId: userId,
            bookId: bookId,
            returnDate: new Date(Date.now() + 5 * 24 * 60 * 60 * 1000)
        })

        await Book.update({
            totalCopies: book.totalCopies - 1,
            isAvailable: book.totalCopies - 1 > 0
        }, { where: { id: bookId } })

        return res.json({ message: "Book borrowed successfully." });

    } catch (error) {
        console.error(error);
        return res.status(500).json({ error: "An error occurred while borrowing the book." });
    }
});

app.get("/library/:user_id/borrowed", async (req, res) => {
    const userId = req.params.user_id;

    try { 
        const user = await User.findByPk(userId);
        if (!user) {
            return res.status(404).json({ error: "User not found." });
        }

        const borrowedBooks = await BookBorrow.findAll({
            where: { userId: userId },
            include: [
                {
                    model: Book,
                    attributes: ["title", "author"]
                },
                {
                    model: User,
                    attributes: ["name"]
                }
            ]
        });

        return res.json([
            ...borrowedBooks.map(
                (borrow) => {
                    return {
                        bookTitle: borrow.book.title,
                        bookAuthor: borrow.book.author,
                        borrowDate: borrow.borrowDate,
                        returnDate: borrow.returnDate,
                        borrowerName: borrow.user.name
                    }
                }
            )
        ]);
    } catch (error) {
        console.error(error);
        return res.status(500).json({ error: "An error occurred while fetching the borrowed books." });
    }
});

app.get('/library/books/:book_id/borrowers', async (req, res) => {
    const bookId = req.params.book_id;

    try {
        const book = await Book.findByPk(bookId);
        if (!book) {
            return res.status(404).json({ error: "Book not found." });
        }

        const borrowers = await BookBorrow.findAll({
            where: { bookId: bookId },
            include: [
                {
                    model: User,
                    attributes: ["name", "phoneNumber"]
                }
            ]
        });

        return res.json({
            bookTitle: book.title,
            borrowers: [
                ...borrowers.map(
                    (borrow) => {
                        return {
                            borrowerName: borrow.user.name,
                            borrowerPhoneNumber: borrow.user.phoneNumber,
                            borrowDate: borrow.borrowDate,
                            returnDate: borrow.returnDate
                        }
                    }
                )
            ]
        });
    } catch (error) {
        console.error(error);
        return res.status(500).json({ error: "An error occurred while fetching the borrowers of the book." });
    }
})

app.listen(8080, () => {
    console.log("Server is running on port 8080");
});
