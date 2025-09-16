import express from 'express';
import bcrypt from 'bcryptjs';
import { v4 as uuidv4 } from 'uuid';
import { db } from '../database/init.js';
import { authenticateToken, requireRole, logAuditEvent } from '../middleware/auth.js';
import { body, validationResult } from 'express-validator';

const router = express.Router();

// Get all users (admin only)
router.get('/', authenticateToken, requireRole(['admin']), (req, res) => {
  const page = parseInt(req.query.page) || 1;
  const limit = parseInt(req.query.limit) || 20;
  const offset = (page - 1) * limit;

  db.all(`
    SELECT id, username, email, role, is_active, created_at, last_login, updated_at
    FROM users
    ORDER BY created_at DESC
    LIMIT ? OFFSET ?
  `, [limit, offset], (err, users) => {
    if (err) {
      console.error('Database error:', err);
      return res.status(500).json({ error: 'Internal server error' });
    }

    // Get total count
    db.get('SELECT COUNT(*) as total FROM users', (err, countResult) => {
      if (err) {
        console.error('Database error:', err);
        return res.status(500).json({ error: 'Internal server error' });
      }

      res.json({
        users,
        pagination: {
          page,
          limit,
          total: countResult.total,
          pages: Math.ceil(countResult.total / limit)
        }
      });
    });
  });
});

// Get single user
router.get('/:id', authenticateToken, requireRole(['admin']), (req, res) => {
  const userId = req.params.id;

  db.get(`
    SELECT id, username, email, role, is_active, created_at, last_login, updated_at
    FROM users
    WHERE id = ?
  `, [userId], (err, user) => {
    if (err) {
      console.error('Database error:', err);
      return res.status(500).json({ error: 'Internal server error' });
    }

    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    res.json(user);
  });
});

// Create user
router.post('/', authenticateToken, requireRole(['admin']), [
  body('username').isLength({ min: 3 }).withMessage('Username must be at least 3 characters'),
  body('email').isEmail().withMessage('Valid email is required'),
  body('password').isLength({ min: 6 }).withMessage('Password must be at least 6 characters'),
  body('role').isIn(['admin', 'contributor', 'viewer']).withMessage('Invalid role')
], async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ errors: errors.array() });
  }

  const { username, email, password, role } = req.body;

  // Check if user already exists
  db.get('SELECT id FROM users WHERE username = ? OR email = ?', [username, email], async (err, existingUser) => {
    if (err) {
      console.error('Database error:', err);
      return res.status(500).json({ error: 'Internal server error' });
    }

    if (existingUser) {
      return res.status(400).json({ error: 'Username or email already exists' });
    }

    // Hash password
    const hashedPassword = await bcrypt.hash(password, 10);

    // Create user
    const userId = uuidv4();

    db.run(
      'INSERT INTO users (id, username, email, password_hash, role, is_active) VALUES (?, ?, ?, ?, ?, 1)',
      [userId, username, email, hashedPassword, role],
      function(err) {
        if (err) {
          console.error('Error creating user:', err);
          return res.status(500).json({ error: 'Failed to create user' });
        }

        // Log user creation event
        logAuditEvent('create_user', req.user.id, req.user.username, { newUser: username, role });

        res.status(201).json({
          message: 'User created successfully',
          user: {
            id: userId,
            username,
            email,
            role,
            isActive: true
          }
        });
      }
    );
  });
});

// Update user
router.put('/:id', authenticateToken, requireRole(['admin']), [
  body('username').optional().isLength({ min: 3 }).withMessage('Username must be at least 3 characters'),
  body('email').optional().isEmail().withMessage('Valid email is required'),
  body('role').optional().isIn(['admin', 'contributor', 'viewer']).withMessage('Invalid role'),
  body('isActive').optional().isBoolean().withMessage('isActive must be a boolean')
], (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ errors: errors.array() });
  }

  const userId = req.params.id;
  const { username, email, role, isActive } = req.body;

  // Check if user exists
  db.get('SELECT * FROM users WHERE id = ?', [userId], (err, user) => {
    if (err) {
      console.error('Database error:', err);
      return res.status(500).json({ error: 'Internal server error' });
    }

    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    // Check for username/email conflicts
    if (username || email) {
      let conflictQuery = 'SELECT id FROM users WHERE (';
      let conflictParams = [];
      let conditions = [];

      if (username && username !== user.username) {
        conditions.push('username = ?');
        conflictParams.push(username);
      }

      if (email && email !== user.email) {
        conditions.push('email = ?');
        conflictParams.push(email);
      }

      if (conditions.length > 0) {
        conflictQuery += conditions.join(' OR ') + ') AND id != ?';
        conflictParams.push(userId);

        db.get(conflictQuery, conflictParams, (err, conflict) => {
          if (err) {
            console.error('Database error:', err);
            return res.status(500).json({ error: 'Internal server error' });
          }

          if (conflict) {
            return res.status(400).json({ error: 'Username or email already exists' });
          }

          updateUser();
        });
      } else {
        updateUser();
      }
    } else {
      updateUser();
    }
  });

  const updateUser = () => {
    const updateFields = [];
    const updateValues = [];

    if (username !== undefined) {
      updateFields.push('username = ?');
      updateValues.push(username);
    }

    if (email !== undefined) {
      updateFields.push('email = ?');
      updateValues.push(email);
    }

    if (role !== undefined) {
      updateFields.push('role = ?');
      updateValues.push(role);
    }

    if (isActive !== undefined) {
      updateFields.push('is_active = ?');
      updateValues.push(isActive ? 1 : 0);
    }

    if (updateFields.length === 0) {
      return res.status(400).json({ error: 'No fields to update' });
    }

    updateFields.push('updated_at = CURRENT_TIMESTAMP');
    updateValues.push(userId);

    const query = `UPDATE users SET ${updateFields.join(', ')} WHERE id = ?`;

    db.run(query, updateValues, (err) => {
      if (err) {
        console.error('Error updating user:', err);
        return res.status(500).json({ error: 'Failed to update user' });
      }

      // Log user update event
      logAuditEvent('update_user', req.user.id, req.user.username, {
        targetUser: userId,
        changes: { username, email, role, isActive }
      });

      res.json({ message: 'User updated successfully' });
    });
  };
});

// Delete user (hard delete)
router.delete('/:id', authenticateToken, requireRole(['admin']), (req, res) => {
  const userId = req.params.id;

  // Prevent deleting self
  if (userId === req.user.id) {
    return res.status(400).json({ error: 'Cannot delete your own account' });
  }

  // Check if user exists
  db.get('SELECT * FROM users WHERE id = ?', [userId], (err, user) => {
    if (err) {
      console.error('Database error:', err);
      return res.status(500).json({ error: 'Internal server error' });
    }

    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    // Check if user has uploaded images
    db.get('SELECT COUNT(*) as count FROM images WHERE uploaded_by = ? AND is_active = 1', [userId], (err, result) => {
      if (err) {
        console.error('Database error:', err);
        return res.status(500).json({ error: 'Internal server error' });
      }

      if (result.count > 0) {
        return res.status(400).json({ 
          error: 'Cannot delete user with uploaded images. Transfer ownership or delete images first.' 
        });
      }

      // Log user deletion event before deletion
      logAuditEvent('delete_user', req.user.id, req.user.username, {
        deletedUser: user.username,
        deletedUserId: userId
      });

      // Hard delete - completely remove from database
      db.run('DELETE FROM users WHERE id = ?', [userId], (err) => {
        if (err) {
          console.error('Error deleting user:', err);
          return res.status(500).json({ error: 'Failed to delete user' });
        }

        console.log(`User deleted successfully: ${user.username} (ID: ${userId})`);
        res.json({ message: 'User deleted successfully' });
      });
    });
  });
});

// Reset user password
router.post('/:id/reset-password', authenticateToken, requireRole(['admin']), [
  body('newPassword').isLength({ min: 6 }).withMessage('New password must be at least 6 characters')
], async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ errors: errors.array() });
  }

  const userId = req.params.id;
  const { newPassword } = req.body;

  // Check if user exists
  db.get('SELECT * FROM users WHERE id = ?', [userId], async (err, user) => {
    if (err) {
      console.error('Database error:', err);
      return res.status(500).json({ error: 'Internal server error' });
    }

    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    // Hash new password
    const hashedPassword = await bcrypt.hash(newPassword, 10);

    // Update password
    db.run(
      'UPDATE users SET password_hash = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?',
      [hashedPassword, userId],
      (err) => {
        if (err) {
          console.error('Error resetting password:', err);
          return res.status(500).json({ error: 'Failed to reset password' });
        }

        // Log password reset event
        logAuditEvent('reset_password', req.user.id, req.user.username, {
          targetUser: user.username,
          targetUserId: userId
        });

        res.json({ message: 'Password reset successfully' });
      }
    );
  });
});

// Get user statistics
router.get('/:id/stats', authenticateToken, requireRole(['admin']), (req, res) => {
  const userId = req.params.id;

  db.get(`
    SELECT 
      u.username,
      COUNT(i.id) as total_uploads,
      SUM(i.file_size) as total_size,
      SUM(i.download_count) as total_downloads,
      MIN(i.uploaded_at) as first_upload,
      MAX(i.uploaded_at) as last_upload,
      u.created_at as account_created,
      u.last_login
    FROM users u
    LEFT JOIN images i ON u.id = i.uploaded_by AND i.is_active = 1
    WHERE u.id = ?
    GROUP BY u.id, u.username, u.created_at, u.last_login
  `, [userId], (err, stats) => {
    if (err) {
      console.error('Database error:', err);
      return res.status(500).json({ error: 'Internal server error' });
    }

    if (!stats) {
      return res.status(404).json({ error: 'User not found' });
    }

    res.json({
      username: stats.username,
      totalUploads: stats.total_uploads || 0,
      totalSize: stats.total_size || 0,
      totalDownloads: stats.total_downloads || 0,
      firstUpload: stats.first_upload,
      lastUpload: stats.last_upload,
      accountCreated: stats.account_created,
      lastLogin: stats.last_login
    });
  });
});

export default router;

