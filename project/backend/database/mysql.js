import mysql from 'mysql2/promise';
import bcrypt from 'bcryptjs';
import { v4 as uuidv4 } from 'uuid';

// Database configuration
const dbConfig = {
  host: process.env.DB_HOST || 'localhost',
  port: process.env.DB_PORT || 3306,
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD || '',
  database: process.env.DB_NAME || 'image_portal',
  charset: 'utf8mb4',
  timezone: '+00:00',
  acquireTimeout: 60000,
  timeout: 60000,
  reconnect: true,
  connectionLimit: 10,
  queueLimit: 0
};

// Create connection pool
export const pool = mysql.createPool(dbConfig);

// Test database connection
export const testConnection = async () => {
  try {
    const connection = await pool.getConnection();
    console.log('✅ MySQL database connected successfully');
    connection.release();
    return true;
  } catch (error) {
    console.error('❌ MySQL database connection failed:', error.message);
    return false;
  }
};

// Initialize database with default data
export const initDatabase = async () => {
  try {
    // Test connection first
    const isConnected = await testConnection();
    if (!isConnected) {
      throw new Error('Database connection failed');
    }

    // Check if default admin user exists
    const [users] = await pool.execute(
      'SELECT COUNT(*) as count FROM users WHERE role = "admin" AND is_active = 1'
    );

    if (users[0].count === 0) {
      const defaultPassword = process.env.DEFAULT_ADMIN_PASSWORD || 'admin123';
      const hashedPassword = await bcrypt.hash(defaultPassword, 10);
      
      await pool.execute(
        `INSERT INTO users (id, username, email, password_hash, role, is_active)
         VALUES (?, ?, ?, ?, ?, 1)`,
        ['admin-001', 'admin', 'admin@company.com', hashedPassword, 'admin']
      );
      
      console.log('✅ Default admin user created (username: admin, password: admin123)');
    }

    // Check if default categories exist
    const [categories] = await pool.execute(
      'SELECT COUNT(*) as count FROM categories WHERE is_active = 1'
    );

    if (categories[0].count === 0) {
      const defaultCategories = [
        { id: 'cat-001', name: 'Marketing', description: 'Marketing materials and campaigns', level: 0, path: 'Marketing' },
        { id: 'cat-002', name: 'Corporate', description: 'Corporate images and team photos', level: 0, path: 'Corporate' },
        { id: 'cat-003', name: 'Projects', description: 'Project-specific images and assets', level: 0, path: 'Projects' },
        { id: 'cat-004', name: 'Education', description: 'Educational materials and training content', level: 0, path: 'Education' },
        { id: 'cat-005', name: 'Diversity & Inclusion', description: 'Diversity and inclusion imagery', level: 0, path: 'Diversity & Inclusion' }
      ];

      for (const category of defaultCategories) {
        await pool.execute(
          `INSERT INTO categories (id, name, description, level, path, created_by)
           VALUES (?, ?, ?, ?, ?, 'admin-001')`,
          [category.id, category.name, category.description, category.level, category.path]
        );
      }
      
      console.log('✅ Default categories created');
    }

    // Check if default settings exist
    const [settings] = await pool.execute(
      'SELECT COUNT(*) as count FROM settings'
    );

    if (settings[0].count === 0) {
      const defaultSettings = [
        { key: 'max_file_size', value: '52428800', description: 'Maximum file size in bytes (50MB)' },
        { key: 'allowed_file_types', value: 'image/jpeg,image/png,image/gif,image/svg+xml,image/tiff,application/postscript,application/pdf,application/x-photoshop,application/illustrator,application/x-indesign', description: 'Allowed file types for upload' },
        { key: 'thumbnail_size', value: '400', description: 'Thumbnail size in pixels' },
        { key: 'storage_path', value: process.env.NAS_STORAGE_PATH || '/volume1/ImageLibrary', description: 'Storage path for uploaded files' },
        { key: 'app_name', value: 'Image Portal', description: 'Application name' },
        { key: 'app_version', value: '1.0.0', description: 'Application version' }
      ];

      for (const setting of defaultSettings) {
        await pool.execute(
          'INSERT INTO settings (`key`, value, description) VALUES (?, ?, ?)',
          [setting.key, setting.value, setting.description]
        );
      }
      
      console.log('✅ Default settings created');
    }

    console.log('✅ MySQL database initialized successfully');
    return true;
  } catch (error) {
    console.error('❌ Database initialization failed:', error);
    throw error;
  }
};

// Helper functions for common database operations
export const dbHelpers = {
  // Execute query with error handling
  async execute(query, params = []) {
    try {
      const [rows] = await pool.execute(query, params);
      return rows;
    } catch (error) {
      console.error('Database query error:', error);
      throw error;
    }
  },

  // Get single row
  async getOne(query, params = []) {
    const rows = await this.execute(query, params);
    return rows[0] || null;
  },

  // Get all rows (alias for execute)
  async getAll(query, params = []) {
    return await this.execute(query, params);
  },

  // Insert and return ID
  async insert(query, params = []) {
    const [result] = await pool.execute(query, params);
    return result.insertId;
  },

  // Update and return affected rows
  async update(query, params = []) {
    const [result] = await pool.execute(query, params);
    return result.affectedRows;
  },

  // Delete and return affected rows
  async delete(query, params = []) {
    const [result] = await pool.execute(query, params);
    return result.affectedRows;
  },

  // Transaction wrapper
  async transaction(callback) {
    const connection = await pool.getConnection();
    try {
      await connection.beginTransaction();
      const result = await callback(connection);
      await connection.commit();
      return result;
    } catch (error) {
      await connection.rollback();
      throw error;
    } finally {
      connection.release();
    }
  }
};

// Close database connection
export const closeConnection = async () => {
  try {
    await pool.end();
    console.log('✅ Database connection closed');
  } catch (error) {
    console.error('❌ Error closing database connection:', error);
  }
};

export default pool;

