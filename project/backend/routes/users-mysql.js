import express from 'express';
import bcrypt from 'bcryptjs';
import { v4 as uuidv4 } from 'uuid';
import { dbHelpers } from '../database/mysql.js';
import { authenticateToken, requireRole, logAuditEvent } from '../middleware/auth-mysql.js';
import { body, validationResult } from 'express-validator';

const router = express.Router();

// Get all users (admin only)
router.get('/', authenticateToken, requireRole(['admin']), async (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 20;
    const offset = (page - 1) * limit;

    const users = await dbHelpers.execute(`
      SELECT id, username, email, role, is_active, created_at, last_login
      FROM users 
      WHERE is_active = 1
      ORDER BY created_at DESC
      LIMIT ${limit} OFFSET ${offset}
    `);

    const countResult = await dbHelpers.getOne('SELECT COUNT(*) as total FROM users WHERE is_active = 1');

    res.json({
      users,
      pagination: {
        page,
        limit,
        total: countResult.total,
        pages: Math.ceil(countResult.total / limit)
      }
    });
  } catch (error) {
    console.error('Get users error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Get single user
router.get('/:id', authenticateToken, requireRole(['admin']), async (req, res) => {
  try {
    const userId = req.params.id;

    const user = await dbHelpers.getOne(`
      SELECT id, username, email, role, is_active, created_at, last_login
      FROM users 
      WHERE id = ? AND is_active = 1
    `, [userId]);

    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    res.json({ user });
  } catch (error) {
    console.error('Get user error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Create new user (admin only)
router.post('/', authenticateToken, requireRole(['admin']), [
  body('username').isLength({ min: 3 }).withMessage('Username must be at least 3 characters'),
  body('email').isEmail().withMessage('Valid email is required'),
  body('password').isLength({ min: 6 }).withMessage('Password must be at least 6 characters'),
  body('role').isIn(['admin', 'contributor', 'viewer']).withMessage('Invalid role')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { username, email, password, role } = req.body;

    // Check if username already exists (only for active users)
    const existingUser = await dbHelpers.getOne(
      'SELECT id FROM users WHERE (username = ? OR email = ?) AND is_active = 1',
      [username, email]
    );

    if (existingUser) {
      return res.status(400).json({ error: 'Username or email already exists' });
    }

    // Hash password
    const hashedPassword = await bcrypt.hash(password, 10);

    // Create user
    const userId = uuidv4();
    await dbHelpers.execute(`
      INSERT INTO users (id, username, email, password_hash, role, is_active)
      VALUES (?, ?, ?, ?, ?, 1)
    `, [userId, username, email, hashedPassword, role]);

    // Log user creation event
    await logAuditEvent('create_user', req.user.id, req.user.username, {
      newUser: { username, email, role }
    }, userId, username);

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
  } catch (error) {
    console.error('Create user error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Update user (admin only)
router.put('/:id', authenticateToken, requireRole(['admin']), [
  body('username').optional().isLength({ min: 3 }).withMessage('Username must be at least 3 characters'),
  body('email').optional().isEmail().withMessage('Valid email is required'),
  body('role').optional().isIn(['admin', 'contributor', 'viewer']).withMessage('Invalid role'),
  body('isActive').optional().isBoolean().withMessage('isActive must be boolean')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const userId = req.params.id;
    const { username, email, role, isActive } = req.body;

    // Check if user exists
    const existingUser = await dbHelpers.getOne(
      'SELECT username, email FROM users WHERE id = ?',
      [userId]
    );

    if (!existingUser) {
      return res.status(404).json({ error: 'User not found' });
    }

    // Check if username/email already exists (excluding current user, only active users)
    if (username || email) {
      const duplicateUser = await dbHelpers.getOne(
        'SELECT id FROM users WHERE (username = ? OR email = ?) AND id != ? AND is_active = 1',
        [username || existingUser.username, email || existingUser.email, userId]
      );

      if (duplicateUser) {
        return res.status(400).json({ error: 'Username or email already exists' });
      }
    }

    // Build update query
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

    updateFields.push('updated_at = NOW()');
    updateValues.push(userId);

    const query = `UPDATE users SET ${updateFields.join(', ')} WHERE id = ?`;

    await dbHelpers.execute(query, updateValues);

    // Log update event
    await logAuditEvent('update_user', req.user.id, req.user.username, {
      targetUser: userId,
      changes: { username, email, role, isActive }
    }, userId, existingUser.username);

    res.json({ message: 'User updated successfully' });
  } catch (error) {
    console.error('Update user error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Delete user (admin only) - Hard delete
router.delete('/:id', authenticateToken, requireRole(['admin']), async (req, res) => {
  try {
    const userId = req.params.id;

    // Check if user exists
    const user = await dbHelpers.getOne(
      'SELECT username FROM users WHERE id = ?',
      [userId]
    );

    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    // Prevent admin from deleting themselves
    if (userId === req.user.id) {
      return res.status(400).json({ error: 'Cannot delete your own account' });
    }

    // Check if user has uploaded images
    const imageCount = await dbHelpers.getOne(
      'SELECT COUNT(*) as count FROM images WHERE uploaded_by = ? AND is_active = 1',
      [userId]
    );

    if (imageCount && imageCount.count > 0) {
      return res.status(400).json({ 
        error: 'Cannot delete user with uploaded images. Transfer ownership or delete images first.' 
      });
    }

    // Log delete event before deletion
    await logAuditEvent('delete_user', req.user.id, req.user.username, {
      deletedUser: user.username,
      deletedUserId: userId
    }, userId, user.username);

    // Hard delete - completely remove from database
    await dbHelpers.execute(
      'DELETE FROM users WHERE id = ?',
      [userId]
    );

    console.log(`User deleted successfully: ${user.username} (ID: ${userId})`);
    res.json({ message: 'User deleted successfully' });
  } catch (error) {
    console.error('Delete user error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Reset user password (admin only)
router.post('/:id/reset-password', authenticateToken, requireRole(['admin']), [
  body('newPassword').isLength({ min: 6 }).withMessage('Password must be at least 6 characters')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const userId = req.params.id;
    const { newPassword } = req.body;

    // Check if user exists
    const user = await dbHelpers.getOne(
      'SELECT username FROM users WHERE id = ? AND is_active = 1',
      [userId]
    );

    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    // Hash new password
    const hashedPassword = await bcrypt.hash(newPassword, 10);

    // Update password
    await dbHelpers.execute(
      'UPDATE users SET password_hash = ?, updated_at = NOW() WHERE id = ?',
      [hashedPassword, userId]
    );

    // Log password reset event
    await logAuditEvent('update_user', req.user.id, req.user.username, {
      targetUser: userId,
      action: 'password_reset'
    }, userId, user.username);

    res.json({ message: 'Password reset successfully' });
  } catch (error) {
    console.error('Reset password error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Get user statistics
router.get('/:id/stats', authenticateToken, requireRole(['admin']), async (req, res) => {
  try {
    const userId = req.params.id;

    // Check if user exists
    const user = await dbHelpers.getOne(
      'SELECT username FROM users WHERE id = ? AND is_active = 1',
      [userId]
    );

    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    // Get user statistics
    const stats = await dbHelpers.getOne(`
      SELECT 
        COUNT(i.id) as total_uploads,
        COALESCE(SUM(i.file_size), 0) as total_size,
        COALESCE(SUM(i.download_count), 0) as total_downloads,
        MIN(i.uploaded_at) as first_upload,
        MAX(i.uploaded_at) as last_upload
      FROM users u
      LEFT JOIN images i ON u.id = i.uploaded_by AND i.is_active = 1
      WHERE u.id = ?
    `, [userId]);

    res.json({ stats });
  } catch (error) {
    console.error('Get user stats error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

export default router;
