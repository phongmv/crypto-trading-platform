import bcryptjs from 'bcryptjs';
import jwt from 'jsonwebtoken';
import Decimal from 'decimal.js';
import prisma from '../db.js';
import config from '../config/index.js';

/** Build an Error carrying the HTTP status that errorHandler should return. */
const httpError = (status, message) => Object.assign(new Error(message), { status });

/**
 * Authentication Service
 * Handles user registration, login, and token validation
 */
class AuthService {
  /** Load the JWT settings and starting balance from the central config. */
  constructor() {
    this.jwtSecret = config.jwt.secret;
    this.tokenExpiry = config.jwt.expiresIn;
    this.initialBalance = new Decimal(config.trading.defaultBalance);
  }

  /**
   * Register a new user
   * Creates user account with $10,000 starting balance
   */
  async register(email, password) {
    try {
      // Check if user already exists
      const existingUser = await prisma.user.findUnique({
        where: { email },
      });

      if (existingUser) {
        throw httpError(409, 'Email already registered');
      }

      // Validate email format
      if (!this.isValidEmail(email)) {
        throw httpError(400, 'Invalid email format');
      }

      // Validate password strength
      if (!this.isValidPassword(password)) {
        throw httpError(
          400,
          'Password must be at least 8 characters with uppercase, lowercase, and numbers'
        );
      }

      // Hash password
      const hashedPassword = await bcryptjs.hash(password, 10);

      // Create user with $10,000 starting balance
      const user = await prisma.user.create({
        data: {
          email,
          password: hashedPassword,
          balance: this.initialBalance,
        },
      });

      // Generate JWT token
      const token = this.generateToken(user.id, user.email);

      return {
        success: true,
        user: {
          id: user.id,
          email: user.email,
          balance: user.balance.toString(),
        },
        token,
        message: 'Registration successful! You now have $10,000 to trade with.',
      };
    } catch (error) {
      console.error('Registration error:', error.message);
      throw error;
    }
  }

  /**
   * Login a user
   * Validates credentials and returns JWT token
   */
  async login(email, password) {
    try {
      // Find user by email
      const user = await prisma.user.findUnique({
        where: { email },
      });

      if (!user) {
        throw httpError(401, 'Invalid email or password');
      }

      // Verify password
      const isPasswordValid = await bcryptjs.compare(password, user.password);

      if (!isPasswordValid) {
        throw httpError(401, 'Invalid email or password');
      }

      // Generate JWT token
      const token = this.generateToken(user.id, user.email);

      return {
        success: true,
        user: {
          id: user.id,
          email: user.email,
          balance: user.balance.toString(),
        },
        token,
        message: 'Login successful!',
      };
    } catch (error) {
      console.error('Login error:', error.message);
      throw error;
    }
  }

  /**
   * Verify and decode JWT token
   */
  async verifyToken(token) {
    try {
      const decoded = jwt.verify(token, this.jwtSecret);
      return decoded;
    } catch (error) {
      throw httpError(401, 'Invalid or expired token');
    }
  }

  /**
   * Generate JWT token
   */
  generateToken(userId, email) {
    return jwt.sign({ userId, email }, this.jwtSecret, {
      expiresIn: this.tokenExpiry,
    });
  }

  /**
   * Validate email format
   */
  isValidEmail(email) {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(email);
  }

  /**
   * Validate password strength
   * Requires: 8+ chars, uppercase, lowercase, numbers
   */
  isValidPassword(password) {
    return (
      password.length >= 8 &&
      /[A-Z]/.test(password) &&
      /[a-z]/.test(password) &&
      /[0-9]/.test(password)
    );
  }

  /**
   * Get user by ID
   */
  async getUserById(userId) {
    try {
      const user = await prisma.user.findUnique({
        where: { id: userId },
        select: {
          id: true,
          email: true,
          balance: true,
          createdAt: true,
        },
      });

      if (!user) {
        throw httpError(404, 'User not found');
      }

      return {
        success: true,
        user: {
          ...user,
          balance: user.balance.toString(),
        },
      };
    } catch (error) {
      console.error('Get user error:', error.message);
      throw error;
    }
  }

  /**
   * Verify token and get user
   */
  async verifyAndGetUser(token) {
    const decoded = await this.verifyToken(token);
    return this.getUserById(decoded.userId);
  }
}

export default new AuthService();

