import jwt from 'jsonwebtoken';
import { v4 as uuidv4 } from 'uuid';
import { db } from '../database/init.js';

const JWT_SECRET = process.env.JWT_SECRET || 'your-secret-key-change-in-production';

export const authenticateToken = (req, res, next) => {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];

  if (!token) {
    return res.status(401).json({ error: 'Access token required' });
  }

  jwt.verify(token, JWT_SECRET, (err, user) => {
    if (err) {
      return res.status(403).json({ error: 'Invalid or expired token' });
    }

    // Verify user still exists and is active
    db.get(
      'SELECT id, username, email, role, is_active FROM users WHERE id = ? AND is_active = 1',
      [user.id],
      (err, row) => {
        if (err) {
          return res.status(500).json({ error: 'Database error' });
        }

        if (!row) {
          return res.status(403).json({ error: 'User not found or inactive' });
        }

        req.user = row;
        next();
      }
    );
  });
};

export const requireRole = (roles) => {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({ error: 'Authentication required' });
    }

    if (!roles.includes(req.user.role)) {
      return res.status(403).json({ error: 'Insufficient permissions' });
    }

    next();
  };
};

export const generateToken = (user) => {
  return jwt.sign(
    { 
      id: user.id, 
      username: user.username, 
      role: user.role 
    },
    JWT_SECRET,
    { expiresIn: '24h' }
  );
};

export const logAuditEvent = (action, userId, username, details = null, fileId = null, filename = null) => {
  
  db.run(`
    INSERT INTO audit_logs (id, action, user_id, username, file_id, filename, details, ip_address, user_agent, timestamp)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, CURRENT_TIMESTAMP)
  `, [
    uuidv4(),
    action,
    userId,
    username,
    fileId,
    filename,
    details ? JSON.stringify(details) : null,
    null, // IP address would be extracted from request
    null  // User agent would be extracted from request
  ], (err) => {
    if (err) {
      console.error('Error logging audit event:', err);
    }
  });
};
