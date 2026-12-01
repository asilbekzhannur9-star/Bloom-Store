
const express = require("express");
const { Pool } = require("pg");
const cors = require("cors");
require("dotenv").config();
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");

// JWT арқылы қолданушыны тексеру
function authenticateToken(req, res, next) {
    const authHeader = req.headers["authorization"];
    const token = authHeader && authHeader.split(" ")[1];

    if (!token) {
        return res.status(401).json({
            message: "Алдымен жүйеге кіріңіз!"
        });
    }

    jwt.verify(token, process.env.JWT_SECRET, (error, user) => {
        if (error) {
            return res.status(403).json({
                message: "Токен жарамсыз немесе мерзімі өткен!"
            });
        }

        req.user = user;
        next();
    });
}


const app = express();

app.use(cors());
app.use(express.json());
app.use(express.static("public"));

// PostgreSQL байланысы
const db = new Pool({
    host: process.env.DB_HOST,
    port: process.env.DB_PORT,
    database: process.env.DB_NAME,
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD
});

// Қолданушыны тіркеу
app.post("/api/register", async (req, res) => {
    try {
        const { name, email, password } = req.body;

        if (!name || !email || !password) {
            return res.status(400).json({
                message: "Барлық өрістерді толтырыңыз"
            });
        }

        if (password.length < 6) {
            return res.status(400).json({
                message: "Құпиясөз кемінде 6 таңбадан тұруы керек"
            });
        }

        const existingUser = await db.query(
            "SELECT id FROM users WHERE email = $1",
            [email.toLowerCase().trim()]
        );

        if (existingUser.rows.length > 0) {
            return res.status(409).json({
                message: "Бұл email бұрын тіркелген"
            });
        }

        const hashedPassword = await bcrypt.hash(password, 10);

        const result = await db.query(
            `INSERT INTO users (name, email, password)
             VALUES ($1, $2, $3)
             RETURNING id, name, email`,
            [name.trim(), email.toLowerCase().trim(), hashedPassword]
        );

        res.status(201).json({
            message: "Тіркелу сәтті аяқталды!",
            user: result.rows[0]
        });

    } catch (error) {
        console.error(error);

        res.status(500).json({
            message: "Тіркелу кезінде қате пайда болды"
        });
    }
});

// Қолданушының жүйеге кіруі
app.post("/api/login", async (req, res) => {
    try {
        const { email, password } = req.body;

        if (!email || !password) {
            return res.status(400).json({
                message: "Email мен құпиясөзді енгізіңіз"
            });
        }

        const result = await db.query(
            "SELECT * FROM users WHERE email = $1",
            [email.toLowerCase().trim()]
        );

        if (result.rows.length === 0) {
            return res.status(401).json({
                message: "Email немесе құпиясөз қате"
            });
        }

        const user = result.rows[0];

        const isMatch = await bcrypt.compare(
            password,
            user.password
        );

        if (!isMatch) {
            return res.status(401).json({
                message: "Email немесе құпиясөз қате"
            });
        }

        const token = jwt.sign(
            { id: user.id, email: user.email },
            process.env.JWT_SECRET,
            { expiresIn: "1d" }
        );

        res.json({
            message: "Жүйеге сәтті кірдіңіз!",
            token: token,
            user: {
                id: user.id,
                name: user.name,
                email: user.email
            }
        });

    } catch (error) {
        console.error(error);

        res.status(500).json({
            message: "Жүйеге кіру кезінде қате пайда болды"
        });
    }
});

// Серверді тексеру
app.get("/api/test", async (req, res) => {
    try {
        const result = await db.query("SELECT NOW()");
        res.json({
            message: "Bloom Store сервері жұмыс істеп тұр!",
            database: "PostgreSQL қосылды",
            time: result.rows[0].now
        });
    } catch (error) {
        console.error(error);
        res.status(500).json({
            message: "Деректер қорына қосылу қатесі"
        });
    }
});
// Барлық гүлдерді алу
app.get("/api/flowers", async (req, res) => {
    try {
        const result = await db.query(
            "SELECT * FROM flowers ORDER BY id DESC"
        );

        res.json(result.rows);
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: "Гүлдерді алу мүмкін болмады" });
    }
});
// Жаңа гүл қосу
app.post("/api/flowers", authenticateToken, async (req, res) => {
    try {
        const { name, category, price, image, description } = req.body;

        if (!name || price === undefined || Number(price) <= 0) {
            return res.status(400).json({
                message: "Гүл атауы мен дұрыс бағасын енгізіңіз"
            });
        }

        const result = await db.query(
            `INSERT INTO flowers (name, category, price, image, description)
             VALUES ($1, $2, $3, $4, $5)
             RETURNING *`,
            [name, category, price, image, description]
        );

        res.status(201).json(result.rows[0]);
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: "Гүл қосылмады" });
    }
});
// Гүлді өзгерту
app.put("/api/flowers/:id", authenticateToken, async (req, res) => {
    try {
        const { id } = req.params;
        const { name, category, price, image, description } = req.body;

        const result = await db.query(
            `UPDATE flowers
             SET name = $1, category = $2, price = $3,
                 image = $4, description = $5
             WHERE id = $6
             RETURNING *`,
            [name, category, price, image, description, id]
        );

        if (result.rows.length === 0) {
            return res.status(404).json({ message: "Гүл табылмады" });
        }

        res.json(result.rows[0]);
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: "Гүлді өзгерту мүмкін болмады" });
    }
});
// Гүлді өшіру
app.delete("/api/flowers/:id", authenticateToken, async (req, res) => {
    try {
        const { id } = req.params;

        const result = await db.query(
            "DELETE FROM flowers WHERE id = $1 RETURNING *",
            [id]
        );

        if (result.rows.length === 0) {
            return res.status(404).json({ message: "Гүл табылмады" });
        }

        res.json({ message: "Гүл сәтті өшірілді" });
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: "Гүлді өшіру мүмкін болмады" });
    }
});

// =====================================
// ТАПСЫРЫС БЕРУ
// =====================================

app.post("/api/orders", authenticateToken, async (req, res) => {
    try {
        const { flower_id, quantity } = req.body;

        const flowerId = Number(flower_id);
        const flowerQuantity = Number(quantity);

        if (
            !Number.isInteger(flowerId) ||
            flowerId <= 0 ||
            !Number.isInteger(flowerQuantity) ||
            flowerQuantity <= 0
        ) {
            return res.status(400).json({
                message: "Гүл мен санын дұрыс таңдаңыз!"
            });
        }

        // Гүлдің бағасын деректер қорынан алу
        const flowerResult = await db.query(
            "SELECT id, price FROM flowers WHERE id = $1",
            [flowerId]
        );

        if (flowerResult.rows.length === 0) {
            return res.status(404).json({
                message: "Мұндай гүл табылмады!"
            });
        }

        const price = Number(flowerResult.rows[0].price);
        const totalPrice = price * flowerQuantity;

        // Тапсырысты деректер қорына сақтау
        const orderResult = await db.query(
            `INSERT INTO orders (user_id, flower_id, quantity, total_price)
             VALUES ($1, $2, $3, $4)
             RETURNING *`,
            [
                req.user.id,
                flowerId,
                flowerQuantity,
                totalPrice
            ]
        );

        res.status(201).json({
            message: "Тапсырыс сәтті қабылданды!",
            order: orderResult.rows[0]
        });

    } catch (error) {
        console.error("Тапсырыс қатесі:", error);

        res.status(500).json({
            message: "Тапсырысты сақтау кезінде қате пайда болды."
        });
    }
});


// =====================================
// ҚОЛДАНУШЫНЫҢ ТАПСЫРЫСТАРЫН АЛУ
// =====================================

app.get("/api/orders", authenticateToken, async (req, res) => {
    try {
        const result = await db.query(
            `SELECT
                o.id,
                o.flower_id,
                f.name AS flower_name,
                f.image,
                o.quantity,
                o.total_price,
                o.status,
                o.created_at
             FROM orders o
             JOIN flowers f ON o.flower_id = f.id
             WHERE o.user_id = $1
             ORDER BY o.created_at DESC`,
            [req.user.id]
        );

        res.json(result.rows);

    } catch (error) {
        console.error("Тапсырыстарды алу қатесі:", error);

        res.status(500).json({
            message: "Тапсырыстарды жүктеу мүмкін болмады."
        });
    }
});


// Серверді іске қосу
const PORT = process.env.PORT || 3000;

app.listen(PORT, () => {
    console.log(`Сервер іске қосылды: http://localhost:${PORT}`);
});
