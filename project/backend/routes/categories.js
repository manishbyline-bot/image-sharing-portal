import express from 'express';
import { v4 as uuidv4 } from 'uuid';
import { dbHelpers } from '../database/mysql.js';
import { authenticateToken, requireRole, logAuditEvent } from '../middleware/auth-mysql.js';
import { body, validationResult } from 'express-validator';

const router = express.Router();

// Get all categories
router.get('/', authenticateToken, async (req, res) => {
  try {
    const categories = await dbHelpers.getAll(`
      SELECT c.*, u.username as created_by_username,
             (SELECT COUNT(*) FROM images WHERE category_id = c.id AND is_active = 1) as image_count
      FROM categories c
      LEFT JOIN users u ON c.created_by = u.id
      WHERE c.is_active = 1
      ORDER BY c.level, c.name
    `);

    // Build hierarchical structure
    const categoryMap = new Map();
    const rootCategories = [];

    categories.forEach(category => {
      categoryMap.set(category.id, { ...category, children: [] });
    });

    categories.forEach(category => {
      if (category.parent_id) {
        const parent = categoryMap.get(category.parent_id);
        if (parent) {
          parent.children.push(categoryMap.get(category.id));
        }
      } else {
        rootCategories.push(categoryMap.get(category.id));
      }
    });

    res.json(rootCategories);
  } catch (error) {
    console.error('Database error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Get single category
router.get('/:id', authenticateToken, async (req, res) => {
  try {
    const categoryId = req.params.id;

    const category = await dbHelpers.getOne(`
      SELECT c.*, u.username as created_by_username,
             (SELECT COUNT(*) FROM images WHERE category_id = c.id AND is_active = 1) as image_count
      FROM categories c
      LEFT JOIN users u ON c.created_by = u.id
      WHERE c.id = ? AND c.is_active = 1
    `, [categoryId]);

    if (!category) {
      return res.status(404).json({ error: 'Category not found' });
    }

    res.json(category);
  } catch (error) {
    console.error('Database error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Create category
router.post('/', authenticateToken, requireRole(['admin']), [
  body('name').notEmpty().withMessage('Category name is required'),
  body('description').optional().isString(),
  body('parentId').optional().isString()
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { name, description, parentId } = req.body;

    // Check if category name already exists
    const existing = await dbHelpers.getOne(
      'SELECT id FROM categories WHERE name = ? AND is_active = 1', 
      [name]
    );

    if (existing) {
      return res.status(400).json({ error: 'Category name already exists' });
    }

    // Calculate level and path
    let level = 0;
    let path = name;

    if (parentId) {
      const parent = await dbHelpers.getOne(
        'SELECT level, path FROM categories WHERE id = ? AND is_active = 1', 
        [parentId]
      );

      if (!parent) {
        return res.status(400).json({ error: 'Parent category not found' });
      }

      level = parent.level + 1;
      path = `${parent.path} > ${name}`;
    }

    const categoryId = uuidv4();

    await dbHelpers.execute(`
      INSERT INTO categories (id, name, description, parent_id, level, path, created_by)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `, [categoryId, name, description, parentId, level, path, req.user.id]);

    // Log category creation event
    await logAuditEvent('create_category', req.user.id, req.user.username, {
      categoryName: name,
      parentId,
      level
    });

    res.status(201).json({
      message: 'Category created successfully',
      category: {
        id: categoryId,
        name,
        description,
        parentId,
        level,
        path,
        imageCount: 0
      }
    });
  } catch (error) {
    console.error('Error creating category:', error);
    res.status(500).json({ error: 'Failed to create category' });
  }
});

// Update category
router.put('/:id', authenticateToken, requireRole(['admin']), [
  body('name').optional().notEmpty().withMessage('Category name cannot be empty'),
  body('description').optional().isString()
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const categoryId = req.params.id;
    const { name, description } = req.body;

    // Check if category exists
    const category = await dbHelpers.getOne(
      'SELECT * FROM categories WHERE id = ? AND is_active = 1', 
      [categoryId]
    );

    if (!category) {
      return res.status(404).json({ error: 'Category not found' });
    }

    // Check if new name conflicts with existing categories
    if (name && name !== category.name) {
      const existing = await dbHelpers.getOne(
        'SELECT id FROM categories WHERE name = ? AND id != ? AND is_active = 1', 
        [name, categoryId]
      );

      if (existing) {
        return res.status(400).json({ error: 'Category name already exists' });
      }
    }

    const updateFields = [];
    const updateValues = [];

    if (name !== undefined) {
      updateFields.push('name = ?');
      updateValues.push(name);
    }

    if (description !== undefined) {
      updateFields.push('description = ?');
      updateValues.push(description);
    }

    if (updateFields.length === 0) {
      return res.status(400).json({ error: 'No fields to update' });
    }

    updateFields.push('updated_at = CURRENT_TIMESTAMP');
    updateValues.push(categoryId);

    const query = `UPDATE categories SET ${updateFields.join(', ')} WHERE id = ?`;

    await dbHelpers.execute(query, updateValues);

    // Log category update event
    await logAuditEvent('update_category', req.user.id, req.user.username, {
      categoryId,
      changes: { name, description }
    });

    res.json({ message: 'Category updated successfully' });
  } catch (error) {
    console.error('Error updating category:', error);
    res.status(500).json({ error: 'Failed to update category' });
  }
});

// Delete category
router.delete('/:id', authenticateToken, requireRole(['admin']), async (req, res) => {
  try {
    const categoryId = req.params.id;

    // Check if category exists and has no children or images
    const category = await dbHelpers.getOne(`
      SELECT c.*, 
             (SELECT COUNT(*) FROM categories WHERE parent_id = c.id AND is_active = 1) as child_count,
             (SELECT COUNT(*) FROM images WHERE category_id = c.id AND is_active = 1) as image_count
      FROM categories c
      WHERE c.id = ? AND c.is_active = 1
    `, [categoryId]);

    if (!category) {
      return res.status(404).json({ error: 'Category not found' });
    }

    if (category.child_count > 0) {
      return res.status(400).json({ error: 'Cannot delete category with subcategories' });
    }

    if (category.image_count > 0) {
      return res.status(400).json({ error: 'Cannot delete category with images. Move or delete images first.' });
    }

    // Soft delete category
    await dbHelpers.execute(
      'UPDATE categories SET is_active = 0, updated_at = CURRENT_TIMESTAMP WHERE id = ?', 
      [categoryId]
    );

    // Log category deletion event
    await logAuditEvent('delete_category', req.user.id, req.user.username, {
      categoryName: category.name,
      categoryId
    });

    res.json({ message: 'Category deleted successfully' });
  } catch (error) {
    console.error('Error deleting category:', error);
    res.status(500).json({ error: 'Failed to delete category' });
  }
});

// Get category statistics
router.get('/:id/stats', authenticateToken, async (req, res) => {
  try {
    const categoryId = req.params.id;

    const stats = await dbHelpers.getOne(`
      SELECT 
        c.name,
        COUNT(i.id) as total_images,
        SUM(i.file_size) as total_size,
        AVG(i.file_size) as avg_size,
        COUNT(DISTINCT i.uploaded_by) as unique_uploaders,
        MIN(i.uploaded_at) as first_upload,
        MAX(i.uploaded_at) as last_upload
      FROM categories c
      LEFT JOIN images i ON c.id = i.category_id AND i.is_active = 1
      WHERE c.id = ? AND c.is_active = 1
      GROUP BY c.id, c.name
    `, [categoryId]);

    if (!stats) {
      return res.status(404).json({ error: 'Category not found' });
    }

    res.json({
      categoryName: stats.name,
      totalImages: stats.total_images || 0,
      totalSize: stats.total_size || 0,
      averageSize: Math.round(stats.avg_size || 0),
      uniqueUploaders: stats.unique_uploaders || 0,
      firstUpload: stats.first_upload,
      lastUpload: stats.last_upload
    });
  } catch (error) {
    console.error('Database error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

export default router;

