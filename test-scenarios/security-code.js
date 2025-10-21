// Security-sensitive code scenario - should select Security Bot
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const crypto = require('crypto');

class AuthService {
  constructor() {
    this.secretKey = process.env.JWT_SECRET;
    this.saltRounds = 12;
  }

  async hashPassword(password) {
    // Hash password with bcrypt
    const salt = await bcrypt.genSalt(this.saltRounds);
    return await bcrypt.hash(password, salt);
  }

  async verifyPassword(password, hash) {
    return await bcrypt.compare(password, hash);
  }

  generateToken(userId) {
    const payload = { userId, iat: Date.now() };
    return jwt.sign(payload, this.secretKey, { expiresIn: '24h' });
  }

  verifyToken(token) {
    try {
      return jwt.verify(token, this.secretKey);
    } catch (error) {
      throw new Error('Invalid token');
    }
  }

  // SQL query - potential injection vulnerability
  async getUserByEmail(email) {
    const query = `SELECT * FROM users WHERE email = '${email}'`;
    return await this.db.query(query);
  }

  // CORS configuration
  setupCORS(app) {
    app.use((req, res, next) => {
      res.header('Access-Control-Allow-Origin', '*');
      res.header('Access-Control-Allow-Headers', 'Origin, X-Requested-With, Content-Type, Accept, Authorization');
      next();
    });
  }
}

// This file should trigger Security Bot selection
// Contains: password, token, auth, jwt, bcrypt, crypto, sql, cors





