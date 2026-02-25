const express = require('express');
const cors = require('cors');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
require('dotenv').config();
const db = require('./db');

const app = express();
app.use(cors());
app.use(express.json());

// --- AUTHENTICATION ROUTES ---

// SIGNUP
app.post('/api/auth/signup', async (req, res) => {
    const { username, email, password } = req.body;
    try {
        const hashedPassword = await bcrypt.hash(password, 10);
        const [result] = await db.query(
            'INSERT INTO users (username, email, password_hash) VALUES (?, ?, ?)',
            [username, email, hashedPassword]
        );
        res.status(201).json({ message: 'User created successfully' });
    } catch (err) {
        if (err.code === 'ER_DUP_ENTRY') {
            return res.status(400).json({ error: 'Email already exists' });
        }
        res.status(500).json({ error: 'Database error' });
    }
});

// LOGIN
app.post('/api/auth/login', async (req, res) => {
    const { email, password } = req.body;
    try {
        const [users] = await db.query('SELECT * FROM users WHERE email = ?', [email]);
        if (users.length === 0) return res.status(400).json({ error: 'User not found' });

        const user = users[0];
        const isMatch = await bcrypt.compare(password, user.password_hash);
        if (!isMatch) return res.status(400).json({ error: 'Invalid credentials' });

        const token = jwt.sign({ id: user.id, username: user.username }, process.env.JWT_SECRET, { expiresIn: '1h' });
        res.json({ token, user: { id: user.id, username: user.username, email: user.email } });
    } catch (err) {
        res.status(500).json({ error: 'Server error' });
    }
});

// --- AUTHENTICATION MIDDLEWARE ---
const authenticateToken = (req, res, next) => {
    const authHeader = req.header('Authorization');
    if (!authHeader) return res.status(401).json({ error: 'Access denied. No token provided.' });
    
    const token = authHeader.split(' ')[1]; // Expecting "Bearer <token>"
    if (!token) return res.status(401).json({ error: 'Access denied. Invalid token format.' });

    try {
        const verified = jwt.verify(token, process.env.JWT_SECRET);
        req.user = verified;
        next();
    } catch (err) {
        res.status(400).json({ error: 'Invalid token.' });
    }
};

// --- ARTICLE ROUTES ---

// CREATE Article (Protected)
app.post('/api/articles', authenticateToken, async (req, res) => {
    const { title, category, content, tags, summary } = req.body;
    try {
        const [result] = await db.query(
            'INSERT INTO articles (title, category, content, tags, summary, author_id) VALUES (?, ?, ?, ?, ?, ?)',
            [title, category, content, tags, summary, req.user.id]
        );
        res.status(201).json({ message: 'Article created', articleId: result.insertId });
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Database error while creating article' });
    }
});

// GET All Articles (Public - For Home Page & Search)
app.get('/api/articles', async (req, res) => {
    const { search, category } = req.query;
    let query = `
        SELECT a.id, a.title, a.category, a.tags, a.summary, a.created_at, u.username as author 
        FROM articles a 
        JOIN users u ON a.author_id = u.id
        WHERE 1=1
    `;
    const queryParams = [];

    // Search & Filter Logic
    if (search) {
        query += ` AND (a.title LIKE ? OR a.content LIKE ? OR a.tags LIKE ?)`;
        const searchTerm = `%${search}%`;
        queryParams.push(searchTerm, searchTerm, searchTerm);
    }
    if (category) {
        query += ` AND a.category = ?`;
        queryParams.push(category);
    }

    query += ` ORDER BY a.created_at DESC`;

    try {
        const [articles] = await db.query(query, queryParams);
        res.json(articles);
    } catch (err) {
        res.status(500).json({ error: 'Database error' });
    }
});

// GET Single Article (Public - Full Content View)
app.get('/api/articles/:id', async (req, res) => {
    try {
        const [articles] = await db.query(`
            SELECT a.*, u.username as author 
            FROM articles a 
            JOIN users u ON a.author_id = u.id 
            WHERE a.id = ?`, 
            [req.params.id]
        );
        if (articles.length === 0) return res.status(404).json({ error: 'Article not found' });
        res.json(articles[0]);
    } catch (err) {
        res.status(500).json({ error: 'Database error' });
    }
});

// UPDATE Article (Protected - Only original author)
app.put('/api/articles/:id', authenticateToken, async (req, res) => {
    const { title, category, content, tags, summary } = req.body;
    const articleId = req.params.id;

    try {
        // Verify authorship
        const [articles] = await db.query('SELECT author_id FROM articles WHERE id = ?', [articleId]);
        if (articles.length === 0) return res.status(404).json({ error: 'Article not found' });
        if (articles[0].author_id !== req.user.id) {
            return res.status(403).json({ error: 'Unauthorized. You can only edit your own articles.' });
        }

        await db.query(
            'UPDATE articles SET title = ?, category = ?, content = ?, tags = ?, summary = ? WHERE id = ?',
            [title, category, content, tags, summary, articleId]
        );
        res.json({ message: 'Article updated successfully' });
    } catch (err) {
        res.status(500).json({ error: 'Database error' });
    }
});

// DELETE Article (Protected - Only original author)
app.delete('/api/articles/:id', authenticateToken, async (req, res) => {
    const articleId = req.params.id;

    try {
        // Verify authorship
        const [articles] = await db.query('SELECT author_id FROM articles WHERE id = ?', [articleId]);
        if (articles.length === 0) return res.status(404).json({ error: 'Article not found' });
        if (articles[0].author_id !== req.user.id) {
            return res.status(403).json({ error: 'Unauthorized. You can only delete your own articles.' });
        }

        await db.query('DELETE FROM articles WHERE id = ?', [articleId]);
        res.json({ message: 'Article deleted successfully' });
    } catch (err) {
        res.status(500).json({ error: 'Database error' });
    }
});

// --- AI MOCK ROUTES ---

// AI Writing Assistant
app.post('/api/ai/improve', authenticateToken, (req, res) => {
    const { text, action } = req.body;
    let improvedText = text;
    
    // Simulate AI improving the content based on the requested action
    switch(action) {
        case 'rewrite':
            improvedText = `[AI Rewritten for Clarity]: ${text}`;
            break;
        case 'grammar':
            improvedText = `[AI Grammar Corrected]: ${text}`;
            break;
        case 'concise':
            improvedText = `[AI Concise Version]: ${text.substring(0, Math.floor(text.length / 2))}...`;
            break;
        case 'title':
            improvedText = `The Ultimate Guide to ${text.split(' ')[0] || 'Tech'}`;
            break;
        default:
            improvedText = `[AI Improved]: ${text}`;
    }
    
    // Simulate network delay to make the UI feel like it's calling an external AI API
    setTimeout(() => {
        res.json({ result: improvedText });
    }, 1000);
});

// AI Summary Generator
app.post('/api/ai/summarize', authenticateToken, (req, res) => {
    const { content } = req.body;
    
    // Mock extracting the main points for a short summary
    const summary = content.substring(0, 100) + '... [AI Generated Summary]';
    
    setTimeout(() => {
        res.json({ summary });
    }, 1000);
});

// Start Server
const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
});