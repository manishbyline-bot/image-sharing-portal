import express from 'express';
import { db } from '../database/init.js';
import { authenticateToken, requireRole, logAuditEvent } from '../middleware/auth.js';

const router = express.Router();

// Get audit logs with filtering and pagination
router.get('/', authenticateToken, requireRole(['admin']), (req, res) => {
  const page = parseInt(req.query.page) || 1;
  const limit = parseInt(req.query.limit) || 50;
  const offset = (page - 1) * limit;
  const action = req.query.action;
  const userId = req.query.userId;
  const startDate = req.query.startDate;
  const endDate = req.query.endDate;
  const search = req.query.search;

  let query = `
    SELECT al.*, u.username as user_username
    FROM audit_logs al
    LEFT JOIN users u ON al.user_id = u.id
    WHERE 1=1
  `;
  let params = [];

  if (action) {
    query += ' AND al.action = ?';
    params.push(action);
  }

  if (userId) {
    query += ' AND al.user_id = ?';
    params.push(userId);
  }

  if (startDate) {
    query += ' AND al.timestamp >= ?';
    params.push(startDate);
  }

  if (endDate) {
    query += ' AND al.timestamp <= ?';
    params.push(endDate);
  }

  if (search) {
    query += ' AND (al.username LIKE ? OR al.filename LIKE ? OR al.details LIKE ?)';
    const searchTerm = `%${search}%`;
    params.push(searchTerm, searchTerm, searchTerm);
  }

  query += ' ORDER BY al.timestamp DESC LIMIT ? OFFSET ?';
  params.push(limit, offset);

  db.all(query, params, (err, logs) => {
    if (err) {
      console.error('Database error:', err);
      return res.status(500).json({ error: 'Internal server error' });
    }

    // Get total count for pagination
    let countQuery = 'SELECT COUNT(*) as total FROM audit_logs al WHERE 1=1';
    let countParams = [];

    if (action) {
      countQuery += ' AND al.action = ?';
      countParams.push(action);
    }

    if (userId) {
      countQuery += ' AND al.user_id = ?';
      countParams.push(userId);
    }

    if (startDate) {
      countQuery += ' AND al.timestamp >= ?';
      countParams.push(startDate);
    }

    if (endDate) {
      countQuery += ' AND al.timestamp <= ?';
      countParams.push(endDate);
    }

    if (search) {
      countQuery += ' AND (al.username LIKE ? OR al.filename LIKE ? OR al.details LIKE ?)';
      const searchTerm = `%${search}%`;
      countParams.push(searchTerm, searchTerm, searchTerm);
    }

    db.get(countQuery, countParams, (err, countResult) => {
      if (err) {
        console.error('Database error:', err);
        return res.status(500).json({ error: 'Internal server error' });
      }

      const processedLogs = logs.map(log => ({
        ...log,
        details: log.details ? JSON.parse(log.details) : null
      }));

      res.json({
        logs: processedLogs,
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

// Get audit log statistics
router.get('/stats', authenticateToken, requireRole(['admin']), (req, res) => {
  const period = req.query.period || '7'; // days
  const startDate = new Date();
  startDate.setDate(startDate.getDate() - parseInt(period));

  // Get action counts
  db.all(`
    SELECT action, COUNT(*) as count
    FROM audit_logs
    WHERE timestamp >= ?
    GROUP BY action
    ORDER BY count DESC
  `, [startDate.toISOString()], (err, actionStats) => {
    if (err) {
      console.error('Database error:', err);
      return res.status(500).json({ error: 'Internal server error' });
    }

    // Get user activity
    db.all(`
      SELECT username, COUNT(*) as activity_count
      FROM audit_logs
      WHERE timestamp >= ? AND username IS NOT NULL
      GROUP BY username
      ORDER BY activity_count DESC
      LIMIT 10
    `, [startDate.toISOString()], (err, userStats) => {
      if (err) {
        console.error('Database error:', err);
        return res.status(500).json({ error: 'Internal server error' });
      }

      // Get daily activity
      db.all(`
        SELECT DATE(timestamp) as date, COUNT(*) as count
        FROM audit_logs
        WHERE timestamp >= ?
        GROUP BY DATE(timestamp)
        ORDER BY date DESC
      `, [startDate.toISOString()], (err, dailyStats) => {
        if (err) {
          console.error('Database error:', err);
          return res.status(500).json({ error: 'Internal server error' });
        }

        res.json({
          period: `${period} days`,
          actionStats,
          userStats,
          dailyStats
        });
      });
    });
  });
});

// Get recent activity
router.get('/recent', authenticateToken, (req, res) => {
  const limit = parseInt(req.query.limit) || 20;

  db.all(`
    SELECT al.*, u.username as user_username
    FROM audit_logs al
    LEFT JOIN users u ON al.user_id = u.id
    ORDER BY al.timestamp DESC
    LIMIT ?
  `, [limit], (err, logs) => {
    if (err) {
      console.error('Database error:', err);
      return res.status(500).json({ error: 'Internal server error' });
    }

    const processedLogs = logs.map(log => ({
      ...log,
      details: log.details ? JSON.parse(log.details) : null
    }));

    res.json(processedLogs);
  });
});

// Export audit logs
router.get('/export', authenticateToken, requireRole(['admin']), (req, res) => {
  const format = req.query.format || 'json';
  const startDate = req.query.startDate;
  const endDate = req.query.endDate;

  let query = `
    SELECT al.*, u.username as user_username
    FROM audit_logs al
    LEFT JOIN users u ON al.user_id = u.id
    WHERE 1=1
  `;
  let params = [];

  if (startDate) {
    query += ' AND al.timestamp >= ?';
    params.push(startDate);
  }

  if (endDate) {
    query += ' AND al.timestamp <= ?';
    params.push(endDate);
  }

  query += ' ORDER BY al.timestamp DESC';

  db.all(query, params, (err, logs) => {
    if (err) {
      console.error('Database error:', err);
      return res.status(500).json({ error: 'Internal server error' });
    }

    const processedLogs = logs.map(log => ({
      ...log,
      details: log.details ? JSON.parse(log.details) : null
    }));

    if (format === 'csv') {
      // Convert to CSV format
      const csvHeaders = ['Timestamp', 'Action', 'User', 'Filename', 'Details'];
      const csvRows = processedLogs.map(log => [
        log.timestamp,
        log.action,
        log.user_username || log.username,
        log.filename || '',
        log.details ? JSON.stringify(log.details) : ''
      ]);

      const csvContent = [csvHeaders, ...csvRows]
        .map(row => row.map(field => `"${field}"`).join(','))
        .join('\n');

      res.setHeader('Content-Type', 'text/csv');
      res.setHeader('Content-Disposition', `attachment; filename="audit-logs-${new Date().toISOString().split('T')[0]}.csv"`);
      res.send(csvContent);
    } else {
      // JSON format
      res.setHeader('Content-Type', 'application/json');
      res.setHeader('Content-Disposition', `attachment; filename="audit-logs-${new Date().toISOString().split('T')[0]}.json"`);
      res.json(processedLogs);
    }
  });
});

// Clean old audit logs (admin only)
router.delete('/cleanup', authenticateToken, requireRole(['admin']), (req, res) => {
  const daysToKeep = parseInt(req.query.days) || 90;
  const cutoffDate = new Date();
  cutoffDate.setDate(cutoffDate.getDate() - daysToKeep);

  db.run(
    'DELETE FROM audit_logs WHERE timestamp < ?',
    [cutoffDate.toISOString()],
    function(err) {
      if (err) {
        console.error('Database error:', err);
        return res.status(500).json({ error: 'Internal server error' });
      }

      // Log cleanup event
      logAuditEvent('cleanup_audit_logs', req.user.id, req.user.username, {
        daysToKeep,
        recordsDeleted: this.changes
      });

      res.json({
        message: 'Audit logs cleaned up successfully',
        recordsDeleted: this.changes,
        cutoffDate: cutoffDate.toISOString()
      });
    }
  );
});

export default router;
