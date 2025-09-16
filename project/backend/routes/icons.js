import express from 'express';
import multer from 'multer';
import path from 'path';
import fs from 'fs-extra';
import sharp from 'sharp';
import { v4 as uuidv4 } from 'uuid';
import { fileURLToPath } from 'url';
import { pool, dbHelpers } from '../database/mysql.js';
import { authenticateToken, requireRole, logAuditEvent } from '../middleware/auth-mysql.js';
import { body, validationResult } from 'express-validator';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const router = express.Router();

// Configure multer for icon storage
const storage = multer.diskStorage({
  destination: async (req, file, cb) => {
    const uploadPath = path.join(process.env.NAS_STORAGE_PATH || path.join(__dirname, '..', 'storage'), 'icons');
    await fs.ensureDir(uploadPath);
    cb(null, uploadPath);
  },
  filename: (req, file, cb) => {
    const uniqueName = `${uuidv4()}${path.extname(file.originalname)}`;
    cb(null, uniqueName);
  }
});

const upload = multer({
  storage: storage,
  fileFilter: (req, file, cb) => {
    // Allow SVG, PNG, ICO, and other icon formats
    const allowedTypes = [
      'image/svg+xml',
      'image/png',
      'image/x-icon',
      'image/vnd.microsoft.icon',
      'image/jpeg',
      'image/gif'
    ];
    
    if (allowedTypes.includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new Error('Invalid file type. Only SVG, PNG, ICO, JPEG, and GIF files are allowed.'), false);
    }
  },
  limits: {
    fileSize: 10 * 1024 * 1024 // 10MB limit for icons
  }
});

// Get all icons with pagination and filtering
router.get('/', authenticateToken, async (req, res) => {
  try {
    console.log('Icons API called');
    
    // Simple query first to test
    const icons = await dbHelpers.execute(`
      SELECT 
        i.id,
        i.filename as name,
        i.original_name,
        i.description,
        i.file_path,
        i.file_type,
        i.file_size,
        i.width,
        i.height,
        i.style,
        i.tags,
        i.download_count,
        i.uploaded_at as created_at,
        i.updated_at,
        u.username as uploaded_by_username,
        CONCAT('/api/icons/', i.id, '/download') as downloadUrl,
        CONCAT('/api/icons/', i.id, '/preview') as previewUrl,
        CONCAT('/api/icons/', i.id, '/preview') as thumbnailUrl
      FROM icons i
      LEFT JOIN users u ON i.uploaded_by = u.id
      WHERE i.is_active = 1
      ORDER BY i.uploaded_at DESC
      LIMIT 20
    `);

    console.log('Icons query successful, found:', icons.length);

    // Transform tags from JSON string to array
    const transformedIcons = icons.map(icon => ({
      ...icon,
      tags: icon.tags ? JSON.parse(icon.tags) : []
    }));

    res.json({
      icons: transformedIcons,
      pagination: {
        page: 1,
        limit: 20,
        total: icons.length,
        pages: 1
      }
    });
  } catch (error) {
    console.error('Error fetching icons:', error);
    console.error('Error stack:', error.stack);
    res.status(500).json({ 
      error: 'Internal server error',
      message: error.message,
      details: process.env.NODE_ENV === 'development' ? error.stack : undefined
    });
  }
});

// Get single icon details
router.get('/:id', authenticateToken, async (req, res) => {
  try {
    const iconId = req.params.id;

    const icon = await dbHelpers.getOne(`
      SELECT 
        i.id,
        i.filename as name,
        i.original_name,
        i.description,
        i.file_path,
        i.file_type,
        i.file_size,
        i.width,
        i.height,
        i.style,
        i.tags,
        i.download_count,
        i.uploaded_at as created_at,
        i.updated_at,
        u.username as uploaded_by_username,
        CONCAT('/api/icons/', i.id, '/download') as downloadUrl,
        CONCAT('/api/icons/', i.id, '/preview') as previewUrl,
        CONCAT('/api/icons/', i.id, '/preview') as thumbnailUrl
      FROM icons i
      LEFT JOIN users u ON i.uploaded_by = u.id
      WHERE i.id = ? AND i.is_active = 1
    `, [iconId]);

    if (!icon) {
      return res.status(404).json({ error: 'Icon not found' });
    }

    // Transform tags from JSON string to array
    icon.tags = icon.tags ? JSON.parse(icon.tags) : [];

    res.json(icon);
  } catch (error) {
    console.error('Error fetching icon:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Upload icons
router.post('/upload', authenticateToken, requireRole(['admin', 'contributor']), upload.array('icons', 20), async (req, res) => {
  try {
    if (!req.files || req.files.length === 0) {
      return res.status(400).json({ error: 'No files uploaded' });
    }

    const uploadedIcons = [];
    const errors = [];

    for (const file of req.files) {
      try {
        const iconId = uuidv4();
        const iconData = {
          id: iconId,
          filename: req.body[`name_${file.fieldname}`] || path.parse(file.originalname).name,
          original_name: file.originalname,
          description: req.body[`description_${file.fieldname}`] || '',
          file_path: file.path,
          file_type: file.mimetype,
          file_size: file.size,
          style: req.body[`style_${file.fieldname}`] || 'outline',
          tags: req.body[`tags_${file.fieldname}`] || '[]',
          uploaded_by: req.user.id,
          uploaded_at: new Date(),
          updated_at: new Date()
        };

        // Insert into database
        await dbHelpers.execute(`
          INSERT INTO icons (
            id, filename, original_name, description, file_path, file_type, file_size, 
            style, tags, uploaded_by, uploaded_at, updated_at, is_active
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1)
        `, [
          iconData.id,
          iconData.filename,
          iconData.original_name,
          iconData.description,
          iconData.file_path,
          iconData.file_type,
          iconData.file_size,
          iconData.style,
          iconData.tags,
          iconData.uploaded_by,
          iconData.uploaded_at,
          iconData.updated_at
        ]);

        uploadedIcons.push({
          id: iconData.id,
          name: iconData.filename,
          originalName: iconData.original_name,
          fileType: iconData.file_type,
          fileSize: iconData.file_size,
          style: iconData.style,
          tags: JSON.parse(iconData.tags),
          downloadUrl: `/api/icons/${iconData.id}/download`,
          previewUrl: `/api/icons/${iconData.id}/preview`,
          thumbnailUrl: `/api/icons/${iconData.id}/preview`
        });

        // Log audit event (with error handling)
        try {
          await logAuditEvent(req.user.id, 'icon_upload', `Uploaded icon: ${iconData.filename}`, {
            iconId: iconData.id,
            fileName: file.originalname,
            fileSize: file.size
          });
        } catch (auditError) {
          console.error('Error logging audit event:', auditError);
          // Continue even if audit logging fails
        }

      } catch (fileError) {
        console.error(`Error processing file ${file.originalname}:`, fileError);
        errors.push({
          fileName: file.originalname,
          error: fileError.message
        });
      }
    }

    if (uploadedIcons.length === 0) {
      return res.status(400).json({ 
        error: 'No icons were uploaded successfully',
        details: errors
      });
    }

    res.json({
      message: `Successfully uploaded ${uploadedIcons.length} icon(s)`,
      icons: uploadedIcons,
      errors: errors.length > 0 ? errors : undefined
    });

  } catch (error) {
    console.error('Error uploading icons:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Download icon
router.get('/:id/download', authenticateToken, async (req, res) => {
  try {
    const iconId = req.params.id;

    const icon = await dbHelpers.getOne(`
      SELECT file_path, file_type, filename, original_name
      FROM icons 
      WHERE id = ? AND is_active = 1
    `, [iconId]);

    if (!icon) {
      return res.status(404).json({ error: 'Icon not found' });
    }

    // Check if file exists
    if (!await fs.pathExists(icon.file_path)) {
      return res.status(404).json({ error: 'Icon file not found' });
    }

    // Increment download count
    await dbHelpers.execute(`
      UPDATE icons 
      SET download_count = download_count + 1, updated_at = NOW()
      WHERE id = ?
    `, [iconId]);

    // Set appropriate headers
    res.setHeader('Content-Type', icon.file_type);
    res.setHeader('Content-Disposition', `attachment; filename="${icon.filename || icon.original_name}"`);

    // Send file
    res.sendFile(path.resolve(icon.file_path));

  } catch (error) {
    console.error('Error downloading icon:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Preview icon (serve without download) - Public endpoint for frontend display
router.get('/:id/preview', async (req, res) => {
  try {
    const iconId = req.params.id;

    const icon = await dbHelpers.getOne(`
      SELECT file_path, file_type
      FROM icons 
      WHERE id = ? AND is_active = 1
    `, [iconId]);

    if (!icon) {
      return res.status(404).json({ error: 'Icon not found' });
    }

    // Check if file exists
    if (!await fs.pathExists(icon.file_path)) {
      return res.status(404).json({ error: 'Icon file not found' });
    }

    // Set appropriate headers
    res.setHeader('Content-Type', icon.file_type);
    res.setHeader('Cache-Control', 'public, max-age=3600'); // Cache for 1 hour

    // Send file
    res.sendFile(path.resolve(icon.file_path));

  } catch (error) {
    console.error('Error previewing icon:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Delete icon
router.delete('/:id', authenticateToken, requireRole(['admin']), async (req, res) => {
  try {
    const iconId = req.params.id;

    const icon = await dbHelpers.getOne(`
      SELECT filename, file_path, file_size
      FROM icons 
      WHERE id = ? AND is_active = 1
    `, [iconId]);

    if (!icon) {
      return res.status(404).json({ error: 'Icon not found' });
    }

    // Log audit event before deletion
    await logAuditEvent(req.user.id, 'icon_delete', `Deleted icon: ${icon.filename}`, {
      iconId: iconId,
      fileName: icon.filename,
      fileSize: icon.file_size
    });

    // Delete physical file
    try {
      if (await fs.pathExists(icon.file_path)) {
        await fs.remove(icon.file_path);
        console.log(`Deleted icon file: ${icon.file_path}`);
      }
    } catch (fileError) {
      console.error('Error deleting icon file:', fileError);
      // Continue with database deletion even if file deletion fails
    }

    // Hard delete - completely remove from database
    await dbHelpers.execute(`
      DELETE FROM icons 
      WHERE id = ?
    `, [iconId]);

    res.json({ 
      message: 'Icon deleted successfully',
      deletedFile: icon.file_path
    });

  } catch (error) {
    console.error('Error deleting icon:', error);
    res.status(500).json({ error: 'Failed to delete icon' });
  }
});

// Update icon metadata
router.put('/:id', authenticateToken, requireRole(['admin', 'contributor']), [
  body('filename').optional().isString().withMessage('Filename must be a string'),
  body('description').optional().isString().withMessage('Description must be a string'),
  body('tags').optional().isArray().withMessage('Tags must be an array'),
  body('style').optional().isIn(['outline', 'filled', 'duotone', 'color', 'hand-drawn']).withMessage('Invalid style')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const iconId = req.params.id;
    const { filename, description, tags, style } = req.body;

    const icon = await dbHelpers.getOne(`
      SELECT id FROM icons WHERE id = ? AND is_active = 1
    `, [iconId]);

    if (!icon) {
      return res.status(404).json({ error: 'Icon not found' });
    }

    // Build update query dynamically
    const updates = [];
    const params = [];

    if (filename !== undefined) {
      updates.push('filename = ?');
      params.push(filename);
    }
    if (description !== undefined) {
      updates.push('description = ?');
      params.push(description);
    }
    if (tags !== undefined) {
      updates.push('tags = ?');
      params.push(JSON.stringify(tags));
    }
    if (style !== undefined) {
      updates.push('style = ?');
      params.push(style);
    }

    if (updates.length === 0) {
      return res.status(400).json({ error: 'No fields to update' });
    }

    updates.push('updated_at = NOW()');
    params.push(iconId);

    await dbHelpers.execute(`
      UPDATE icons 
      SET ${updates.join(', ')}
      WHERE id = ?
    `, params);

    // Log audit event
    await logAuditEvent(req.user.id, 'icon_update', `Updated icon metadata: ${filename || iconId}`, {
      iconId: iconId,
      updatedFields: Object.keys(req.body)
    });

    res.json({ message: 'Icon updated successfully' });

  } catch (error) {
    console.error('Error updating icon:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

export default router;
