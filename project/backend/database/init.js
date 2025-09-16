import sqlite3 from 'sqlite3';
import path from 'path';
import { fileURLToPath } from 'url';
import fs from 'fs-extra';
import bcrypt from 'bcryptjs';
import { v4 as uuidv4 } from 'uuid';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const dbPath = process.env.DATABASE_PATH || path.join(__dirname, '..', 'data', 'imageportal.db');

// Ensure data directory exists
const dataDir = path.dirname(dbPath);
fs.ensureDirSync(dataDir);

export const db = new sqlite3.Database(dbPath);

export const initDatabase = () => {
  return new Promise((resolve, reject) => {
    db.serialize(() => {
      // Users table
      db.run(`
        CREATE TABLE IF NOT EXISTS users (
          id TEXT PRIMARY KEY,
          username TEXT UNIQUE NOT NULL,
          email TEXT UNIQUE NOT NULL,
          password_hash TEXT NOT NULL,
          role TEXT NOT NULL CHECK(role IN ('admin', 'contributor', 'viewer')),
          is_active BOOLEAN DEFAULT 1,
          created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
          last_login DATETIME,
          updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
        )
      `);

      // Categories table
      db.run(`
        CREATE TABLE IF NOT EXISTS categories (
          id TEXT PRIMARY KEY,
          name TEXT NOT NULL,
          description TEXT,
          parent_id TEXT,
          level INTEGER DEFAULT 0,
          path TEXT,
          image_count INTEGER DEFAULT 0,
          is_active BOOLEAN DEFAULT 1,
          created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
          created_by TEXT,
          updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
          FOREIGN KEY (parent_id) REFERENCES categories(id),
          FOREIGN KEY (created_by) REFERENCES users(id)
        )
      `);

      // Images table
      db.run(`
        CREATE TABLE IF NOT EXISTS images (
          id TEXT PRIMARY KEY,
          filename TEXT NOT NULL,
          original_name TEXT NOT NULL,
          file_type TEXT NOT NULL,
          file_size INTEGER NOT NULL,
          width INTEGER,
          height INTEGER,
          orientation TEXT CHECK(orientation IN ('portrait', 'landscape', 'square')),
          tags TEXT, -- JSON array
          category_id TEXT,
          uploaded_by TEXT NOT NULL,
          uploaded_at DATETIME DEFAULT CURRENT_TIMESTAMP,
          download_count INTEGER DEFAULT 0,
          thumbnail_path TEXT,
          file_path TEXT NOT NULL,
          source_file_path TEXT,
          description TEXT,
          is_active BOOLEAN DEFAULT 1,
          updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
          FOREIGN KEY (category_id) REFERENCES categories(id),
          FOREIGN KEY (uploaded_by) REFERENCES users(id)
        )
      `);

      // Icons table
      db.run(`
        CREATE TABLE IF NOT EXISTS icons (
          id TEXT PRIMARY KEY,
          filename TEXT NOT NULL,
          original_name TEXT NOT NULL,
          file_type TEXT NOT NULL,
          file_size INTEGER NOT NULL,
          width INTEGER,
          height INTEGER,
          tags TEXT, -- JSON array
          category_id TEXT,
          style TEXT CHECK(style IN ('outline', 'filled', 'duotone', 'color', 'hand-drawn')),
          uploaded_by TEXT NOT NULL,
          uploaded_at DATETIME DEFAULT CURRENT_TIMESTAMP,
          download_count INTEGER DEFAULT 0,
          thumbnail_path TEXT,
          file_path TEXT NOT NULL,
          formats TEXT, -- JSON array
          colors TEXT, -- JSON array
          description TEXT,
          is_active BOOLEAN DEFAULT 1,
          updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
          FOREIGN KEY (category_id) REFERENCES categories(id),
          FOREIGN KEY (uploaded_by) REFERENCES users(id)
        )
      `);

      // Audit logs table
      db.run(`
        CREATE TABLE IF NOT EXISTS audit_logs (
          id TEXT PRIMARY KEY,
          action TEXT NOT NULL CHECK(action IN ('upload', 'download', 'delete', 'login', 'logout', 'create_user', 'update_user', 'delete_user')),
          user_id TEXT,
          username TEXT,
          file_id TEXT,
          filename TEXT,
          details TEXT,
          ip_address TEXT,
          user_agent TEXT,
          timestamp DATETIME DEFAULT CURRENT_TIMESTAMP,
          FOREIGN KEY (user_id) REFERENCES users(id)
        )
      `);

      // Settings table
      db.run(`
        CREATE TABLE IF NOT EXISTS settings (
          key TEXT PRIMARY KEY,
          value TEXT,
          description TEXT,
          updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
        )
      `);

      // Create indexes for better performance
      db.run(`CREATE INDEX IF NOT EXISTS idx_images_category ON images(category_id)`);
      db.run(`CREATE INDEX IF NOT EXISTS idx_images_uploaded_by ON images(uploaded_by)`);
      db.run(`CREATE INDEX IF NOT EXISTS idx_images_uploaded_at ON images(uploaded_at)`);
      db.run(`CREATE INDEX IF NOT EXISTS idx_icons_category ON icons(category_id)`);
      db.run(`CREATE INDEX IF NOT EXISTS idx_icons_uploaded_by ON icons(uploaded_by)`);
      db.run(`CREATE INDEX IF NOT EXISTS idx_audit_logs_user_id ON audit_logs(user_id)`);
      db.run(`CREATE INDEX IF NOT EXISTS idx_audit_logs_timestamp ON audit_logs(timestamp)`);

      // Insert default admin user if no users exist
      db.get('SELECT COUNT(*) as count FROM users', (err, row) => {
        if (err) {
          reject(err);
          return;
        }

        if (row.count === 0) {
          const defaultPassword = process.env.DEFAULT_ADMIN_PASSWORD || 'admin123';
          const hashedPassword = bcrypt.hashSync(defaultPassword, 10);
          
          db.run(`
            INSERT INTO users (id, username, email, password_hash, role, is_active)
            VALUES ('admin-001', 'admin', 'admin@company.com', ?, 'admin', 1)
          `, [hashedPassword], (err) => {
            if (err) {
              console.error('Error creating default admin user:', err);
            } else {
              console.log('✅ Default admin user created (username: admin, password: admin123)');
            }
          });
        }
      });

      // Insert default categories
      db.get('SELECT COUNT(*) as count FROM categories', (err, row) => {
        if (err) {
          reject(err);
          return;
        }

        if (row.count === 0) {
          const defaultCategories = [
            { id: 'cat-001', name: 'Marketing', description: 'Marketing materials and campaigns', level: 0, path: 'Marketing' },
            { id: 'cat-002', name: 'Corporate', description: 'Corporate images and team photos', level: 0, path: 'Corporate' },
            { id: 'cat-003', name: 'Projects', description: 'Project-specific images and assets', level: 0, path: 'Projects' },
            { id: 'cat-004', name: 'Education', description: 'Educational materials and training content', level: 0, path: 'Education' },
            { id: 'cat-005', name: 'Diversity & Inclusion', description: 'Diversity and inclusion imagery', level: 0, path: 'Diversity & Inclusion' }
          ];

          const stmt = db.prepare(`
            INSERT INTO categories (id, name, description, level, path, created_by)
            VALUES (?, ?, ?, ?, ?, 'admin-001')
          `);

          defaultCategories.forEach(category => {
            stmt.run(category.id, category.name, category.description, category.level, category.path);
          });

          stmt.finalize();
          console.log('✅ Default categories created');
        }
      });

      // Insert default settings
      db.get('SELECT COUNT(*) as count FROM settings', (err, row) => {
        if (err) {
          reject(err);
          return;
        }

        if (row.count === 0) {
          const defaultSettings = [
            { key: 'max_file_size', value: '52428800', description: 'Maximum file size in bytes (50MB)' },
            { key: 'allowed_file_types', value: 'image/jpeg,image/png,image/gif,image/svg+xml,image/tiff,application/postscript,application/pdf,application/x-photoshop,application/illustrator', description: 'Allowed file types for upload' },
            { key: 'thumbnail_size', value: '400', description: 'Thumbnail size in pixels' },
            { key: 'storage_path', value: 'database', description: 'Storage method - database BLOB storage' },
            { key: 'app_name', value: 'Image Portal', description: 'Application name' },
            { key: 'app_version', value: '1.0.0', description: 'Application version' }
          ];

          const stmt = db.prepare(`
            INSERT INTO settings (key, value, description)
            VALUES (?, ?, ?)
          `);

          defaultSettings.forEach(setting => {
            stmt.run(setting.key, setting.value, setting.description);
          });

          stmt.finalize();
          console.log('✅ Default settings created');
        }
      });

      console.log('✅ Database initialized successfully');
      resolve();
    });
  });
};

export default db;
