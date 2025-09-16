import React, { useState, useEffect } from 'react';
import { Category } from '../types';
import { api } from '../services/api';
import { useAuth } from '../contexts/AuthContext';
import { 
  FolderPlus, 
  Folder, 
  FolderOpen,
  Edit, 
  Trash2, 
  Plus,
  ChevronRight,
  ChevronDown,
  Save,
  X,
  AlertCircle,
  CheckCircle,
  Square
} from 'lucide-react';

// Transform API category data to match frontend interface
const transformApiCategory = (apiCategory: any): Category => {
  return {
    id: apiCategory.id,
    name: apiCategory.name,
    description: apiCategory.description || '',
    parentId: apiCategory.parent_id,
    level: apiCategory.level || 0,
    path: apiCategory.path ? apiCategory.path.split(' > ') : [apiCategory.name],
    imageCount: apiCategory.image_count || 0,
    isActive: apiCategory.is_active !== 0,
    createdAt: apiCategory.created_at,
    createdBy: apiCategory.created_by_username || 'Unknown',
    children: apiCategory.children ? apiCategory.children.map(transformApiCategory) : []
  };
};

interface NewCategoryForm {
  name: string;
  description: string;
  parentId: string;
}

export const CategoryManager: React.FC = () => {
  const { user, isAuthenticated } = useAuth();
  const [categories, setCategories] = useState<Category[]>([]);
  const [expandedCategories, setExpandedCategories] = useState<string[]>([]);
  const [showAddModal, setShowAddModal] = useState(false);
  const [editingCategory, setEditingCategory] = useState<Category | null>(null);
  const [newCategory, setNewCategory] = useState<NewCategoryForm>({
    name: '',
    description: '',
    parentId: ''
  });
  const [saving, setSaving] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Load categories from API
  const loadCategories = async () => {
    try {
      setLoading(true);
      setError(null);
      
      if (!isAuthenticated || !user) {
        setError('Please login to view categories.');
        setCategories([]);
        return;
      }
      
      console.log('Loading categories from API...');
      const response = await api.getCategories();
      console.log('Categories response:', response);
      
      if (response && Array.isArray(response)) {
        const transformedCategories = response.map(transformApiCategory);
        console.log('Transformed categories:', transformedCategories.length);
        setCategories(transformedCategories);
        
        // Auto-expand all main categories
        const mainCategoryIds = transformedCategories
          .filter(cat => cat.level === 0)
          .map(cat => cat.id);
        setExpandedCategories(mainCategoryIds);
      } else {
        console.log('No categories in response');
        setCategories([]);
      }
    } catch (err: any) {
      console.error('Failed to load categories:', err);
      setError(`Failed to load categories: ${err.message || 'Unknown error'}`);
      setCategories([]);
    } finally {
      setLoading(false);
    }
  };

  // Load categories on component mount
  useEffect(() => {
    if (isAuthenticated && user) {
      loadCategories();
    }
  }, [isAuthenticated, user]);

  const toggleExpanded = (categoryId: string) => {
    setExpandedCategories(prev =>
      prev.includes(categoryId)
        ? prev.filter(id => id !== categoryId)
        : [...prev, categoryId]
    );
  };

  const handleAddCategory = async () => {
    if (!newCategory.name.trim()) {
      alert('Please enter a category name');
      return;
    }

    setSaving(true);
    
    try {
      const response = await api.createCategory({
        name: newCategory.name.trim(),
        description: newCategory.description.trim(),
        parentId: newCategory.parentId || undefined
      });
      
      console.log('Category created:', response);
      alert('Category created successfully!');
      
      // Reset form
      setNewCategory({
        name: '',
        description: '',
        parentId: ''
      });
      setShowAddModal(false);
      
      // Reload categories
      await loadCategories();
    } catch (error: any) {
      console.error('Failed to create category:', error);
      alert(`Failed to create category: ${error.message || 'Unknown error'}`);
    } finally {
      setSaving(false);
    }
  };

  const handleEditCategory = async (category: Category) => {
    const newName = prompt('Enter new category name:', category.name);
    if (!newName || newName.trim() === category.name) return;

    const newDescription = prompt('Enter new category description:', category.description);
    
    try {
      await api.updateCategory(category.id, {
        name: newName.trim(),
        description: newDescription?.trim() || category.description
      });
      
      alert('Category updated successfully!');
      await loadCategories();
    } catch (error: any) {
      console.error('Failed to update category:', error);
      alert(`Failed to update category: ${error.message || 'Unknown error'}`);
    }
  };

  const handleDeleteCategory = async (category: Category) => {
    if (category.children && category.children.length > 0) {
      alert('Cannot delete category with subcategories. Please delete subcategories first.');
      return;
    }

    if (category.imageCount > 0) {
      alert('Cannot delete category with images. Please move or delete images first.');
      return;
    }

    if (confirm(`Are you sure you want to delete "${category.name}"? This action cannot be undone.`)) {
      try {
        await api.deleteCategory(category.id);
        alert('Category deleted successfully!');
        await loadCategories();
      } catch (error: any) {
        console.error('Failed to delete category:', error);
        alert(`Failed to delete category: ${error.message || 'Unknown error'}`);
      }
    }
  };

  const handleAddSubcategory = (parentCategory: Category) => {
    // Set the parent category and open the modal
    setNewCategory({
      name: '',
      description: '',
      parentId: parentCategory.id
    });
    setShowAddModal(true);
  };

  const findCategoryById = (id: string): Category | null => {
    const findInCategories = (cats: Category[]): Category | null => {
      for (const cat of cats) {
        if (cat.id === id) return cat;
        if (cat.children) {
          const found = findInCategories(cat.children);
          if (found) return found;
        }
      }
      return null;
    };
    return findInCategories(categories);
  };

  const getAllCategories = (): Category[] => {
    const all: Category[] = [];
    const collect = (cats: Category[]) => {
      cats.forEach(cat => {
        all.push(cat);
        if (cat.children) collect(cat.children);
      });
    };
    collect(categories);
    return all;
  };

  const getStats = () => {
    const allCategories = getAllCategories();
    const mainCategories = allCategories.filter(cat => cat.level === 0);
    const subcategories = allCategories.filter(cat => cat.level > 0);
    const totalImages = allCategories.reduce((sum, cat) => sum + cat.imageCount, 0);
    
    return {
      mainCategories: mainCategories.length,
      subcategories: subcategories.length,
      totalImages
    };
  };

  const stats = getStats();

  // Show loading state
  if (loading) {
    return (
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Category Management</h1>
            <p className="text-gray-600">Organize images into categories and subcategories</p>
          </div>
        </div>
        <div className="flex items-center justify-center py-12">
          <div className="text-center">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
            <p className="mt-4 text-gray-600">Loading categories...</p>
          </div>
        </div>
      </div>
    );
  }

  // Show error state
  if (error) {
    return (
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Category Management</h1>
            <p className="text-gray-600">Organize images into categories and subcategories</p>
          </div>
        </div>
        <div className="text-center py-12">
          <div className="mx-auto h-12 w-12 text-red-400 mb-4">
            <AlertCircle className="h-12 w-12" />
          </div>
          <h3 className="text-lg font-medium text-gray-900 mb-2">Error Loading Categories</h3>
          <p className="text-gray-500 mb-4">{error}</p>
          <button
            onClick={loadCategories}
            className="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700"
          >
            Try Again
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Category Management</h1>
          <p className="text-gray-600">Organize images into categories and subcategories</p>
        </div>
        <button
          onClick={() => setShowAddModal(true)}
          className="mt-4 sm:mt-0 bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 flex items-center space-x-2"
        >
          <FolderPlus className="h-4 w-4" />
          <span>Add Category</span>
        </button>
      </div>

      {/* Statistics */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-200">
          <div className="flex items-center">
            <div className="p-3 bg-blue-100 rounded-lg">
              <Folder className="h-6 w-6 text-blue-600" />
            </div>
            <div className="ml-4">
              <p className="text-2xl font-semibold text-gray-900">{stats.mainCategories}</p>
              <p className="text-sm text-gray-500">Main Categories</p>
            </div>
          </div>
        </div>

        <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-200">
          <div className="flex items-center">
            <div className="p-3 bg-green-100 rounded-lg">
              <FolderOpen className="h-6 w-6 text-green-600" />
            </div>
            <div className="ml-4">
              <p className="text-2xl font-semibold text-gray-900">{stats.subcategories}</p>
              <p className="text-sm text-gray-500">Subcategories</p>
            </div>
          </div>
        </div>

        <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-200">
          <div className="flex items-center">
            <div className="p-3 bg-purple-100 rounded-lg">
              <CheckCircle className="h-6 w-6 text-purple-600" />
            </div>
            <div className="ml-4">
              <p className="text-2xl font-semibold text-gray-900">{stats.totalImages}</p>
              <p className="text-sm text-gray-500">Total Images</p>
            </div>
          </div>
        </div>
      </div>

      {/* Categories Structure */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-200">
        <div className="p-6 border-b border-gray-200">
          <h2 className="text-lg font-semibold text-gray-900">Categories Structure</h2>
        </div>
        <div className="p-6">
          {categories.length === 0 ? (
            <div className="text-center py-12">
              <Folder className="h-12 w-12 text-gray-400 mx-auto mb-4" />
              <h3 className="text-lg font-medium text-gray-900 mb-2">No categories found</h3>
              <p className="text-gray-500 mb-4">Get started by creating your first category.</p>
              <button
                onClick={() => setShowAddModal(true)}
                className="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700"
              >
                Add Category
              </button>
            </div>
          ) : (
            <div className="space-y-2">
              {categories.map(category => (
                <CategoryItem
                  key={category.id}
                  category={category}
                  expandedCategories={expandedCategories}
                  onToggleExpanded={toggleExpanded}
                  onEdit={handleEditCategory}
                  onDelete={handleDeleteCategory}
                  onAddSubcategory={handleAddSubcategory}
                />
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Add Category Modal */}
      {showAddModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl max-w-md w-full p-6">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-semibold text-gray-900">
                {newCategory.parentId ? 'Add New Subcategory' : 'Add New Category'}
              </h3>
              <button
                onClick={() => {
                  setShowAddModal(false);
                  setNewCategory({ name: '', description: '', parentId: '' });
                }}
                className="text-gray-400 hover:text-gray-600"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Category Name *
                </label>
                <input
                  type="text"
                  value={newCategory.name}
                  onChange={(e) => setNewCategory(prev => ({ ...prev, name: e.target.value }))}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  placeholder="Enter category name"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Description
                </label>
                <textarea
                  value={newCategory.description}
                  onChange={(e) => setNewCategory(prev => ({ ...prev, description: e.target.value }))}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  rows={3}
                  placeholder="Enter category description"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Parent Category
                </label>
                {newCategory.parentId ? (
                  <div className="w-full px-3 py-2 border border-gray-300 rounded-lg bg-gray-50">
                    <span className="text-gray-700">
                      {findCategoryById(newCategory.parentId)?.name || 'Unknown Parent'}
                    </span>
                    <span className="text-sm text-gray-500 ml-2">(Selected)</span>
                  </div>
                ) : (
                  <select
                    value={newCategory.parentId}
                    onChange={(e) => setNewCategory(prev => ({ ...prev, parentId: e.target.value }))}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  >
                    <option value="">No parent (Main category)</option>
                    {getAllCategories()
                      .filter(cat => cat.level === 0)
                      .map(cat => (
                        <option key={cat.id} value={cat.id}>
                          {cat.name}
                        </option>
                      ))}
                  </select>
                )}
              </div>
            </div>

            <div className="flex justify-end space-x-3 mt-6">
              <button
                onClick={() => {
                  setShowAddModal(false);
                  setNewCategory({ name: '', description: '', parentId: '' });
                }}
                className="px-4 py-2 text-gray-700 bg-gray-100 rounded-lg hover:bg-gray-200"
                disabled={saving}
              >
                Cancel
              </button>
              <button
                onClick={handleAddCategory}
                disabled={saving || !newCategory.name.trim()}
                className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed flex items-center space-x-2"
              >
                {saving ? (
                  <>
                    <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
                    <span>Creating...</span>
                  </>
                ) : (
                  <>
                    <Save className="h-4 w-4" />
                    <span>{newCategory.parentId ? 'Create Subcategory' : 'Create Category'}</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

// Category Item Component
interface CategoryItemProps {
  category: Category;
  expandedCategories: string[];
  onToggleExpanded: (id: string) => void;
  onEdit: (category: Category) => void;
  onDelete: (category: Category) => void;
  onAddSubcategory: (parentCategory: Category) => void;
}

const CategoryItem: React.FC<CategoryItemProps> = ({
  category,
  expandedCategories,
  onToggleExpanded,
  onEdit,
  onDelete,
  onAddSubcategory
}) => {
  const isExpanded = expandedCategories.includes(category.id);
  const hasChildren = category.children && category.children.length > 0;

  return (
    <div className="border border-gray-200 rounded-lg">
      <div className="flex items-center justify-between p-4">
        <div className="flex items-center space-x-3">
          {hasChildren && (
            <button
              onClick={() => onToggleExpanded(category.id)}
              className="text-gray-400 hover:text-gray-600"
            >
              {isExpanded ? (
                <ChevronDown className="h-4 w-4" />
              ) : (
                <ChevronRight className="h-4 w-4" />
              )}
            </button>
          )}
          
          <div className="flex items-center space-x-2">
            {hasChildren ? (
              isExpanded ? (
                <FolderOpen className="h-5 w-5 text-blue-600" />
              ) : (
                <Folder className="h-5 w-5 text-blue-600" />
              )
            ) : (
              <Folder className="h-5 w-5 text-gray-400" />
            )}
            
            <div>
              <h3 className="font-medium text-gray-900">{category.name}</h3>
              {category.description && (
                <p className="text-sm text-gray-500">{category.description}</p>
              )}
            </div>
          </div>
        </div>

        <div className="flex items-center space-x-4">
          <span className="text-sm text-gray-500">
            {category.imageCount} images
          </span>
          
          <div className="flex items-center space-x-2">
            {/* Add Subcategory button for parent categories (level 0) */}
            {category.level === 0 && (
              <button
                onClick={() => onAddSubcategory(category)}
                className="flex items-center space-x-1 px-3 py-1.5 bg-green-600 text-white hover:bg-green-700 rounded-md transition-colors shadow-sm"
                title="Add subcategory"
              >
                <Square className="h-4 w-4" />
                <span className="text-xs font-medium">Add Sub-category</span>
              </button>
            )}
            <button
              onClick={() => onEdit(category)}
              className="p-2 text-gray-400 hover:text-blue-600"
              title="Edit category"
            >
              <Edit className="h-4 w-4" />
            </button>
            <button
              onClick={() => onDelete(category)}
              className="p-2 text-gray-400 hover:text-red-600"
              title="Delete category"
            >
              <Trash2 className="h-4 w-4" />
            </button>
          </div>
        </div>
      </div>

      {hasChildren && isExpanded && (
        <div className="border-t border-gray-200 bg-gray-50">
          <div className="p-4 space-y-2">
            {category.children!.map(child => (
              <CategoryItem
                key={child.id}
                category={child}
                expandedCategories={expandedCategories}
                onToggleExpanded={onToggleExpanded}
                onEdit={onEdit}
                onDelete={onDelete}
                onAddSubcategory={onAddSubcategory}
              />
            ))}
          </div>
        </div>
      )}
    </div>
  );
};