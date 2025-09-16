import express from 'express';
import os from 'os';
import fs from 'fs-extra';
import path from 'path';
import { v4 as uuidv4 } from 'uuid';
import { db } from '../database/init.js';
import { authenticateToken, requireRole, logAuditEvent } from '../middleware/auth.js';
import { body, validationResult } from 'express-validator';

const router = express.Router();

// Get all settings
router.get('/', authenticateToken, requireRole(['admin']), (req, res) => {
  db.all('SELECT * FROM settings ORDER BY key', (err, settings) => {
    if (err) {
      console.error('Database error:', err);
      return res.status(500).json({ error: 'Internal server error' });
    }

    const settingsObject = {};
    settings.forEach(setting => {
      settingsObject[setting.key] = {
        value: setting.value,
        description: setting.description,
        updatedAt: setting.updated_at
      };
    });

    res.json(settingsObject);
  });
});

// Get single setting
router.get('/:key', authenticateToken, requireRole(['admin']), (req, res) => {
  const key = req.params.key;

  db.get('SELECT * FROM settings WHERE key = ?', [key], (err, setting) => {
    if (err) {
      console.error('Database error:', err);
      return res.status(500).json({ error: 'Internal server error' });
    }

    if (!setting) {
      return res.status(404).json({ error: 'Setting not found' });
    }

    res.json({
      key: setting.key,
      value: setting.value,
      description: setting.description,
      updatedAt: setting.updated_at
    });
  });
});

// Update settings
router.put('/', authenticateToken, requireRole(['admin']), [
  body('settings').isObject().withMessage('Settings must be an object')
], (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ errors: errors.array() });
  }

  const { settings } = req.body;
  const updatedSettings = [];
  const errors_ = [];

  // Validate each setting
  const validSettings = {
    'max_file_size': (value) => {
      const size = parseInt(value);
      return size > 0 && size <= 100 * 1024 * 1024; // Max 100MB
    },
    'allowed_file_types': (value) => {
      return typeof value === 'string' && value.length > 0;
    },
    'thumbnail_size': (value) => {
      const size = parseInt(value);
      return size > 0 && size <= 1000; // Max 1000px
    },
    'storage_path': (value) => {
      return typeof value === 'string' && value.length > 0;
    },
    'app_name': (value) => {
      return typeof value === 'string' && value.length > 0 && value.length <= 100;
    },
    'app_version': (value) => {
      return typeof value === 'string' && value.length > 0;
    }
  };

  Object.entries(settings).forEach(([key, value]) => {
    if (validSettings[key]) {
      if (validSettings[key](value)) {
        updatedSettings.push({ key, value });
      } else {
        errors_.push(`Invalid value for ${key}`);
      }
    } else {
      errors_.push(`Unknown setting: ${key}`);
    }
  });

  if (errors_.length > 0) {
    return res.status(400).json({ errors: errors_ });
  }

  if (updatedSettings.length === 0) {
    return res.status(400).json({ error: 'No valid settings to update' });
  }

  // Update settings in database
  const stmt = db.prepare('UPDATE settings SET value = ?, updated_at = CURRENT_TIMESTAMP WHERE key = ?');
  
  updatedSettings.forEach(({ key, value }) => {
    stmt.run(value, key, (err) => {
      if (err) {
        console.error(`Error updating setting ${key}:`, err);
      }
    });
  });

  stmt.finalize((err) => {
    if (err) {
      console.error('Error finalizing settings update:', err);
      return res.status(500).json({ error: 'Failed to update settings' });
    }

    // Log settings update event
    logAuditEvent('update_settings', req.user.id, req.user.username, {
      updatedSettings: updatedSettings.map(s => s.key)
    });

    res.json({
      message: 'Settings updated successfully',
      updatedSettings: updatedSettings.map(s => s.key)
    });
  });
});

// Get system information
router.get('/system/info', authenticateToken, requireRole(['admin']), (req, res) => {

  // Get database size
  const dbPath = process.env.DATABASE_PATH || path.join(__dirname, '..', 'data', 'imageportal.db');
  let dbSize = 0;
  try {
    const stats = fs.statSync(dbPath);
    dbSize = stats.size;
  } catch (error) {
    console.error('Error getting database size:', error);
  }

  // Get storage usage
  const storagePath = process.env.NAS_STORAGE_PATH || path.join(process.cwd(), 'storage');
  let storageSize = 0;
  let fileCount = 0;

  try {
    const getDirectorySize = (dirPath) => {
      let size = 0;
      let count = 0;
      
      const files = fs.readdirSync(dirPath);
      files.forEach(file => {
        const filePath = path.join(dirPath, file);
        const stats = fs.statSync(filePath);
        
        if (stats.isDirectory()) {
          const subResult = getDirectorySize(filePath);
          size += subResult.size;
          count += subResult.count;
        } else {
          size += stats.size;
          count += 1;
        }
      });
      
      return { size, count };
    };

    if (fs.existsSync(storagePath)) {
      const result = getDirectorySize(storagePath);
      storageSize = result.size;
      fileCount = result.count;
    }
  } catch (error) {
    console.error('Error getting storage size:', error);
  }

  // Get database statistics
  db.get('SELECT COUNT(*) as total_images FROM images WHERE is_active = 1', (err, imageCount) => {
    if (err) {
      console.error('Database error:', err);
      return res.status(500).json({ error: 'Internal server error' });
    }

    db.get('SELECT COUNT(*) as total_users FROM users WHERE is_active = 1', (err, userCount) => {
      if (err) {
        console.error('Database error:', err);
        return res.status(500).json({ error: 'Internal server error' });
      }

      db.get('SELECT COUNT(*) as total_categories FROM categories WHERE is_active = 1', (err, categoryCount) => {
        if (err) {
          console.error('Database error:', err);
          return res.status(500).json({ error: 'Internal server error' });
        }

        res.json({
          system: {
            platform: os.platform(),
            arch: os.arch(),
            nodeVersion: process.version,
            uptime: process.uptime(),
            memoryUsage: process.memoryUsage(),
            cpuCount: os.cpus().length
          },
          database: {
            size: dbSize,
            totalImages: imageCount.total_images,
            totalUsers: userCount.total_users,
            totalCategories: categoryCount.total_categories
          },
          storage: {
            path: storagePath,
            size: storageSize,
            fileCount: fileCount
          },
          application: {
            version: process.env.APP_VERSION || '1.0.0',
            environment: process.env.NODE_ENV || 'development',
            port: process.env.PORT || 3001
          }
        });
      });
    });
  });
});

// Test storage connection
router.post('/storage/test', authenticateToken, requireRole(['admin']), (req, res) => {

  const storagePath = process.env.NAS_STORAGE_PATH || path.join(process.cwd(), 'storage');
  const testDir = path.join(storagePath, 'test');
  const testFile = path.join(testDir, `test-${uuidv4()}.txt`);

  try {
    // Test directory creation
    fs.ensureDirSync(testDir);

    // Test file write
    const testContent = `Storage test - ${new Date().toISOString()}`;
    fs.writeFileSync(testFile, testContent);

    // Test file read
    const readContent = fs.readFileSync(testFile, 'utf8');

    // Clean up test files
    fs.removeSync(testDir);

    if (readContent === testContent) {
      res.json({
        success: true,
        message: 'Storage connection test successful',
        storagePath,
        testResult: {
          directoryCreation: true,
          fileWrite: true,
          fileRead: true,
          fileDelete: true
        }
      });
    } else {
      res.status(500).json({
        success: false,
        message: 'Storage test failed - content mismatch',
        storagePath
      });
    }
  } catch (error) {
    console.error('Storage test error:', error);
    res.status(500).json({
      success: false,
      message: 'Storage connection test failed',
      error: error.message,
      storagePath
    });
  }
});

// Backup database
router.post('/backup', authenticateToken, requireRole(['admin']), (req, res) => {

  const dbPath = process.env.DATABASE_PATH || path.join(__dirname, '..', 'data', 'imageportal.db');
  const backupDir = path.join(process.cwd(), 'backups');
  const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
  const backupPath = path.join(backupDir, `imageportal-backup-${timestamp}.db`);

  try {
    // Ensure backup directory exists
    fs.ensureDirSync(backupDir);

    // Copy database file
    fs.copySync(dbPath, backupPath);

    // Log backup event
    logAuditEvent('backup_database', req.user.id, req.user.username, {
      backupPath,
      backupSize: fs.statSync(backupPath).size
    });

    res.json({
      message: 'Database backup created successfully',
      backupPath,
      backupSize: fs.statSync(backupPath).size,
      timestamp: new Date().toISOString()
    });
  } catch (error) {
    console.error('Backup error:', error);
    res.status(500).json({
      error: 'Failed to create database backup',
      message: error.message
    });
  }
});

export default router;
