import express from 'express';
import multer from 'multer';
import path from 'path';
import fs from 'fs-extra';
import sharp from 'sharp';
import { v4 as uuidv4 } from 'uuid';
import { dbHelpers } from '../database/mysql.js';
import { authenticateToken, requireRole, logAuditEvent } from '../middleware/auth-mysql.js';
import { body, validationResult } from 'express-validator';

const router = express.Router();

// Configure multer for file uploads
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    const storagePath = process.env.NAS_STORAGE_PATH || path.join(process.cwd(), 'storage');
    const uploadPath = path.join(storagePath, 'uploads', new Date().getFullYear().toString(), (new Date().getMonth() + 1).toString().padStart(2, '0'));
    fs.ensureDirSync(uploadPath);
    cb(null, uploadPath);
  },
  filename: (req, file, cb) => {
    const uniqueName = `${uuidv4()}${path.extname(file.originalname)}`;
    cb(null, uniqueName);
  }
});

const fileFilter = (req, file, cb) => {
  const allowedTypes = [
    'image/jpeg', 'image/png', 'image/gif', 'image/svg+xml', 'image/tiff',
    'application/postscript', 'application/pdf',
    'application/x-photoshop', 'application/illustrator', 'application/x-indesign'
  ];
  
  if (allowedTypes.includes(file.mimetype) || file.originalname.match(/\.(eps|psd|ai|indd|raw)$/i)) {
    cb(null, true);
  } else {
    cb(new Error('Invalid file type'), false);
  }
};

const upload = multer({
  storage,
  fileFilter,
  limits: {
    fileSize: 50 * 1024 * 1024 // 50MB limit
  }
});

// Get all images with pagination and filtering
router.get('/', authenticateToken, (req, res) => {
  const page = parseInt(req.query.page) || 1;
  const limit = parseInt(req.query.limit) || 20;
  const offset = (page - 1) * limit;
  const category = req.query.category;
  const search = req.query.search;
  const sortBy = req.query.sortBy || 'uploaded_at';
  const sortOrder = req.query.sortOrder || 'DESC';

  let query = `
    SELECT i.*, c.name as category_name, u.username as uploaded_by_username
    FROM images i
    LEFT JOIN categories c ON i.category_id = c.id
    LEFT JOIN users u ON i.uploaded_by = u.id
    WHERE i.is_active = 1
  `;
  let params = [];

  if (category && category !== 'all') {
    query += ' AND c.name = ?';
    params.push(category);
  }

  if (search) {
    query += ' AND (i.original_name LIKE ? OR i.tags LIKE ? OR i.description LIKE ?)';
    const searchTerm = `%${search}%`;
    params.push(searchTerm, searchTerm, searchTerm);
  }

  query += ` ORDER BY i.${sortBy} ${sortOrder} LIMIT ? OFFSET ?`;
  params.push(limit, offset);

  db.all(query, params, (err, images) => {
    if (err) {
      console.error('Database error:', err);
      return res.status(500).json({ error: 'Internal server error' });
    }

    // Get total count for pagination
    let countQuery = 'SELECT COUNT(*) as total FROM images i LEFT JOIN categories c ON i.category_id = c.id WHERE i.is_active = 1';
    let countParams = [];

    if (category && category !== 'all') {
      countQuery += ' AND c.name = ?';
      countParams.push(category);
    }

    if (search) {
      countQuery += ' AND (i.original_name LIKE ? OR i.tags LIKE ? OR i.description LIKE ?)';
      const searchTerm = `%${search}%`;
      countParams.push(searchTerm, searchTerm, searchTerm);
    }

    db.get(countQuery, countParams, (err, countResult) => {
      if (err) {
        console.error('Database error:', err);
        return res.status(500).json({ error: 'Internal server error' });
      }

      const processedImages = images.map(image => ({
        ...image,
        tags: image.tags ? JSON.parse(image.tags) : [],
        thumbnailUrl: `/storage/thumbnails/${path.basename(image.thumbnail_path)}`,
        downloadUrl: `/api/images/${image.id}/download`
      }));

      res.json({
        images: processedImages,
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

// Get single image details
router.get('/:id', authenticateToken, (req, res) => {
  const imageId = req.params.id;

  db.get(`
    SELECT i.*, c.name as category_name, u.username as uploaded_by_username
    FROM images i
    LEFT JOIN categories c ON i.category_id = c.id
    LEFT JOIN users u ON i.uploaded_by = u.id
    WHERE i.id = ? AND i.is_active = 1
  `, [imageId], (err, image) => {
    if (err) {
      console.error('Database error:', err);
      return res.status(500).json({ error: 'Internal server error' });
    }

    if (!image) {
      return res.status(404).json({ error: 'Image not found' });
    }

    const processedImage = {
      ...image,
      tags: image.tags ? JSON.parse(image.tags) : [],
      thumbnailUrl: `/storage/thumbnails/${path.basename(image.thumbnail_path)}`,
      downloadUrl: `/api/images/${image.id}/download`
    };

    res.json(processedImage);
  });
});

// Upload images
router.post('/upload', authenticateToken, requireRole(['admin', 'contributor']), upload.array('images', 10), async (req, res) => {
  try {
    if (!req.files || req.files.length === 0) {
      return res.status(400).json({ error: 'No files uploaded' });
    }

    const uploadedImages = [];
    const storagePath = process.env.NAS_STORAGE_PATH || path.join(process.cwd(), 'storage');

    for (const file of req.files) {
      const imageId = uuidv4();
      const thumbnailPath = path.join(storagePath, 'thumbnails', `${imageId}.jpg`);

      // Generate thumbnail for image files
      if (file.mimetype.startsWith('image/') && file.mimetype !== 'image/svg+xml') {
        try {
          await sharp(file.path)
            .resize(400, 400, { fit: 'inside', withoutEnlargement: true })
            .jpeg({ quality: 80 })
            .toFile(thumbnailPath);
        } catch (error) {
          console.error('Error generating thumbnail:', error);
        }
      }

      // Get image dimensions
      let dimensions = { width: null, height: null };
      if (file.mimetype.startsWith('image/') && file.mimetype !== 'image/svg+xml') {
        try {
          const metadata = await sharp(file.path).metadata();
          dimensions = { width: metadata.width, height: metadata.height };
        } catch (error) {
          console.error('Error getting image dimensions:', error);
        }
      }

      // Determine orientation
      let orientation = 'square';
      if (dimensions.width && dimensions.height) {
        if (dimensions.width > dimensions.height) {
          orientation = 'landscape';
        } else if (dimensions.height > dimensions.width) {
          orientation = 'portrait';
        }
      }

      // Parse tags from request body
      const tags = req.body.tags ? JSON.parse(req.body.tags) : [];
      const categoryId = req.body.categoryId || null;
      const description = req.body.description || null;

      // Insert image record
      await new Promise((resolve, reject) => {
        db.run(`
          INSERT INTO images (
            id, filename, original_name, file_type, file_size, width, height,
            orientation, tags, category_id, uploaded_by, file_path, thumbnail_path,
            description
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        `, [
          imageId,
          file.filename,
          file.originalname,
          file.mimetype,
          file.size,
          dimensions.width,
          dimensions.height,
          orientation,
          JSON.stringify(tags),
          categoryId,
          req.user.id,
          file.path,
          thumbnailPath,
          description
        ], function(err) {
          if (err) {
            console.error('Error inserting image:', err);
            reject(err);
            return;
          }

          // Log upload event
          logAuditEvent('upload', req.user.id, req.user.username, {
            filename: file.originalname,
            fileSize: file.size,
            fileType: file.mimetype
          }, imageId, file.originalname);

          uploadedImages.push({
            id: imageId,
            filename: file.filename,
            originalName: file.originalname,
            fileType: file.mimetype,
            fileSize: file.size,
            dimensions,
            orientation,
            tags,
            categoryId,
            description,
            thumbnailUrl: `/api/images/${imageId}/thumbnail`,
            downloadUrl: `/api/images/${imageId}/download`
          });

          resolve();
        });
      });
    }

    res.status(201).json({
      message: 'Images uploaded successfully',
      images: uploadedImages
    });
  } catch (error) {
    console.error('Upload error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Serve thumbnail
router.get('/:id/thumbnail', authenticateToken, (req, res) => {
  const imageId = req.params.id;

  db.get('SELECT thumbnail_path FROM images WHERE id = ? AND is_active = 1', [imageId], (err, image) => {
    if (err) {
      console.error('Database error:', err);
      return res.status(500).json({ error: 'Internal server error' });
    }

    if (!image || !image.thumbnail_path) {
      return res.status(404).json({ error: 'Thumbnail not found' });
    }

    // Check if thumbnail file exists
    if (!fs.existsSync(image.thumbnail_path)) {
      return res.status(404).json({ error: 'Thumbnail file not found on disk' });
    }

    // Set appropriate headers and send thumbnail
    res.setHeader('Content-Type', 'image/jpeg');
    res.setHeader('Cache-Control', 'public, max-age=31536000'); // Cache for 1 year
    res.sendFile(path.resolve(image.thumbnail_path));
  });
});

// Download image
router.get('/:id/download', authenticateToken, (req, res) => {
  const imageId = req.params.id;

  db.get('SELECT * FROM images WHERE id = ? AND is_active = 1', [imageId], (err, image) => {
    if (err) {
      console.error('Database error:', err);
      return res.status(500).json({ error: 'Internal server error' });
    }

    if (!image) {
      return res.status(404).json({ error: 'Image not found' });
    }

    // Check if file exists
    if (!fs.existsSync(image.file_path)) {
      return res.status(404).json({ error: 'File not found on disk' });
    }

    // Increment download count
    db.run('UPDATE images SET download_count = download_count + 1 WHERE id = ?', [imageId]);

    // Log download event
    logAuditEvent('download', req.user.id, req.user.username, {
      filename: image.original_name,
      fileSize: image.file_size
    }, imageId, image.original_name);

    // Set appropriate headers and send file
    res.setHeader('Content-Disposition', `attachment; filename="${image.original_name}"`);
    res.setHeader('Content-Type', image.file_type);
    res.sendFile(path.resolve(image.file_path));
  });
});

// Delete image
router.delete('/:id', authenticateToken, requireRole(['admin']), (req, res) => {
  const imageId = req.params.id;

  db.get('SELECT * FROM images WHERE id = ? AND is_active = 1', [imageId], (err, image) => {
    if (err) {
      console.error('Database error:', err);
      return res.status(500).json({ error: 'Internal server error' });
    }

    if (!image) {
      return res.status(404).json({ error: 'Image not found' });
    }

    // Log delete event before deletion
    logAuditEvent('delete', req.user.id, req.user.username, {
      filename: image.original_name,
      fileSize: image.file_size
    }, imageId, image.original_name);

    // Delete physical files from storage
    const filesToDelete = [];
    
    if (image.file_path && fs.existsSync(image.file_path)) {
      filesToDelete.push(image.file_path);
    }
    
    if (image.thumbnail_path && fs.existsSync(image.thumbnail_path)) {
      filesToDelete.push(image.thumbnail_path);
    }

    // Delete files from filesystem
    filesToDelete.forEach(filePath => {
      try {
        fs.unlinkSync(filePath);
        console.log(`Deleted file: ${filePath}`);
      } catch (fileError) {
        console.error(`Failed to delete file ${filePath}:`, fileError);
        // Continue with database deletion even if file deletion fails
      }
    });

    // Hard delete - completely remove from database
    db.run('DELETE FROM images WHERE id = ?', [imageId], (err) => {
      if (err) {
        console.error('Error deleting image:', err);
        return res.status(500).json({ error: 'Failed to delete image' });
      }

      res.json({ 
        message: 'Image deleted successfully',
        deletedFiles: filesToDelete.length
      });
    });
  });
});

// Update image metadata
router.put('/:id', authenticateToken, requireRole(['admin', 'contributor']), [
  body('tags').optional().isArray().withMessage('Tags must be an array'),
  body('description').optional().isString().withMessage('Description must be a string'),
  body('categoryId').optional().isString().withMessage('Category ID must be a string')
], (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ errors: errors.array() });
  }

  const imageId = req.params.id;
  const { tags, description, categoryId } = req.body;

  // Check if user can edit this image (admin or original uploader)
  db.get('SELECT * FROM images WHERE id = ? AND is_active = 1', [imageId], (err, image) => {
    if (err) {
      console.error('Database error:', err);
      return res.status(500).json({ error: 'Internal server error' });
    }

    if (!image) {
      return res.status(404).json({ error: 'Image not found' });
    }

    // Check permissions
    if (req.user.role !== 'admin' && image.uploaded_by !== req.user.id) {
      return res.status(403).json({ error: 'Insufficient permissions' });
    }

    // Update image
    const updateFields = [];
    const updateValues = [];

    if (tags !== undefined) {
      updateFields.push('tags = ?');
      updateValues.push(JSON.stringify(tags));
    }

    if (description !== undefined) {
      updateFields.push('description = ?');
      updateValues.push(description);
    }

    if (categoryId !== undefined) {
      updateFields.push('category_id = ?');
      updateValues.push(categoryId);
    }

    if (updateFields.length === 0) {
      return res.status(400).json({ error: 'No fields to update' });
    }

    updateFields.push('updated_at = CURRENT_TIMESTAMP');
    updateValues.push(imageId);

    const query = `UPDATE images SET ${updateFields.join(', ')} WHERE id = ?`;

    db.run(query, updateValues, (err) => {
      if (err) {
        console.error('Error updating image:', err);
        return res.status(500).json({ error: 'Failed to update image' });
      }

      // Log update event
      logAuditEvent('update', req.user.id, req.user.username, {
        filename: image.original_name,
        changes: { tags, description, categoryId }
      }, imageId, image.original_name);

      res.json({ message: 'Image updated successfully' });
    });
  });
});

export default router;

