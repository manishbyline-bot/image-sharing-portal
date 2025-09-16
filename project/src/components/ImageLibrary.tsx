import React, { useState, useEffect } from 'react';
import { ImageFile, Category } from '../types';
import { useAuth } from '../contexts/AuthContext';
import { api } from '../services/api';
import { 
  Download, 
  Eye, 
  Heart, 
  Search, 
  Filter,
  Grid3X3,
  List,
  Image as ImageIcon,
  FileText,
  Calendar,
  X,
  ExternalLink,
  Copy,
  Trash2,
  CheckSquare,
  Square,
  AlertTriangle,
  Upload
} from 'lucide-react';

// Category interface for API data
interface Category {
  id: string;
  name: string;
  description?: string;
  level: number;
  parentId?: string;
  imageCount?: number;
  children?: Category[];
  path?: string[];
}

// Transform API category response to frontend interface
const transformApiCategory = (apiCategory: any): Category => {
  // Ensure path is always an array
  let path = [apiCategory.name];
  if (apiCategory.path) {
    if (Array.isArray(apiCategory.path)) {
      path = apiCategory.path;
    } else if (typeof apiCategory.path === 'string') {
      path = apiCategory.path.split(' > ');
    }
  }
  
  return {
    id: apiCategory.id,
    name: apiCategory.name,
    description: apiCategory.description,
    level: apiCategory.level || 0,
    parentId: apiCategory.parent_id,
    imageCount: apiCategory.image_count || 0,
    children: apiCategory.children ? apiCategory.children.map(transformApiCategory) : [],
    path: path
  };
};

const getAllCategoryOptions = (categories: Category[], images: ImageFile[]) => {
  const options: { value: string; label: string; count: number }[] = [];
  
  // Handle undefined or empty categories array
  if (!categories || !Array.isArray(categories)) {
    console.log('No categories available for dropdown');
    return options;
  }
  
  console.log('Generating category options from:', categories);
  
  categories.forEach(parent => {
    // Add only parent categories (no sub-categories)
    options.push({ value: parent.name, label: parent.name, count: parent.imageCount || 0 });
    console.log(`Added parent category: ${parent.name} with count: ${parent.imageCount || 0}`);
  });
  
  console.log('Generated category options (parent categories only):', options);
  return options;
};

const mockImages: ImageFile[] = [
  {
    id: '1',
    filename: 'team-meeting-2024.jpg',
    originalName: 'team-meeting-2024.jpg',
    fileType: 'JPG',
    fileSize: 2456789,
    dimensions: { width: 1920, height: 1280 },
    orientation: 'landscape',
    tags: ['team', 'meeting', 'office', 'collaboration'],
    category: 'Team Photos',
    uploadedBy: 'contributor',
    uploadedAt: '2024-12-15T10:30:00Z',
    downloadCount: 12,
    thumbnailUrl: 'https://images.pexels.com/photos/3184360/pexels-photo-3184360.jpeg?auto=compress&cs=tinysrgb&w=400'
  },
  {
    id: '2',
    filename: 'product-hero-banner.png',
    originalName: 'product-hero-banner.png',
    fileType: 'PNG',
    fileSize: 890123,
    dimensions: { width: 1600, height: 900 },
    orientation: 'landscape',
    tags: ['product', 'banner', 'hero', 'marketing'],
    category: 'Marketing',
    uploadedBy: 'admin',
    uploadedAt: '2024-12-10T14:20:00Z',
    downloadCount: 28,
    thumbnailUrl: 'https://images.pexels.com/photos/3184298/pexels-photo-3184298.jpeg?auto=compress&cs=tinysrgb&w=400'
  },
  {
    id: '3',
    filename: 'company-logo-variations.svg',
    originalName: 'company-logo-variations.svg',
    fileType: 'SVG',
    fileSize: 45678,
    dimensions: { width: 800, height: 800 },
    orientation: 'square',
    tags: ['logo', 'branding', 'vector', 'identity'],
    category: 'Marketing',
    uploadedBy: 'contributor',
    uploadedAt: '2024-12-08T09:15:00Z',
    downloadCount: 45,
    thumbnailUrl: 'https://images.pexels.com/photos/3184465/pexels-photo-3184465.jpeg?auto=compress&cs=tinysrgb&w=400'
  },
  {
    id: '4',
    filename: 'office-workspace.jpg',
    originalName: 'office-workspace.jpg',
    fileType: 'JPG',
    fileSize: 1789234,
    dimensions: { width: 1200, height: 1800 },
    orientation: 'portrait',
    tags: ['office', 'workspace', 'modern', 'clean'],
    category: 'Office Spaces',
    uploadedBy: 'admin',
    uploadedAt: '2024-12-05T16:45:00Z',
    downloadCount: 8,
    thumbnailUrl: 'https://images.pexels.com/photos/3184287/pexels-photo-3184287.jpeg?auto=compress&cs=tinysrgb&w=400'
  },
  {
    id: '5',
    filename: 'illustration-teamwork.ai',
    originalName: 'illustration-teamwork.ai',
    fileType: 'AI',
    fileSize: 5432109,
    dimensions: { width: 2000, height: 1500 },
    orientation: 'landscape',
    tags: ['illustration', 'teamwork', 'vector', 'concept'],
    category: 'Training Materials',
    uploadedBy: 'contributor',
    uploadedAt: '2024-12-03T11:30:00Z',
    downloadCount: 15,
    thumbnailUrl: 'https://images.pexels.com/photos/3184339/pexels-photo-3184339.jpeg?auto=compress&cs=tinysrgb&w=400'
  },
  {
    id: '6',
    filename: 'product-showcase.psd',
    originalName: 'product-showcase.psd',
    fileType: 'PSD',
    fileSize: 12345678,
    dimensions: { width: 3000, height: 2000 },
    orientation: 'landscape',
    tags: ['product', 'showcase', 'photoshop', 'mockup'],
    category: 'Project Alpha',
    uploadedBy: 'admin',
    uploadedAt: '2024-12-01T13:20:00Z',
    downloadCount: 22,
    thumbnailUrl: 'https://images.pexels.com/photos/3184317/pexels-photo-3184317.jpeg?auto=compress&cs=tinysrgb&w=400'
  }
];

interface ImageLibraryProps {
  onNavigate?: (view: string) => void;
}

export const ImageLibrary: React.FC<ImageLibraryProps> = ({ onNavigate }) => {
  const { user, isAuthenticated } = useAuth();
  const [images, setImages] = useState<ImageFile[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
  const [sortBy, setSortBy] = useState('newest');
  const [selectedImage, setSelectedImage] = useState<ImageFile | null>(null);
  const [favorites, setFavorites] = useState<string[]>([]);
  const [showSimilarImages, setShowSimilarImages] = useState<ImageFile | null>(null);
  const [showFavoritesOnly, setShowFavoritesOnly] = useState(false);
  const [selectedImages, setSelectedImages] = useState<string[]>([]);
  const [showBulkActions, setShowBulkActions] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [imageToDelete, setImageToDelete] = useState<ImageFile | null>(null);
  const [categories, setCategories] = useState<Category[]>([]);
  const [loadingCategories, setLoadingCategories] = useState(false);

  // Transform API response to match frontend interface
  const transformApiImage = (apiImage: any): ImageFile => {
    // Convert relative URLs to absolute URLs
    const baseUrl = import.meta.env.VITE_API_URL || 'http://localhost:3001/api';
    const thumbnailUrl = apiImage.thumbnailUrl || apiImage.thumbnail_url || '';
    const downloadUrl = apiImage.downloadUrl || apiImage.download_url || '';
    const fullThumbnailUrl = thumbnailUrl.startsWith('http') ? thumbnailUrl : `${baseUrl.replace('/api', '')}${thumbnailUrl}`;
    const fullDownloadUrl = downloadUrl.startsWith('http') ? downloadUrl : `${baseUrl.replace('/api', '')}${downloadUrl}`;
    
    return {
      id: apiImage.id,
      filename: apiImage.filename,
      originalName: apiImage.original_name,
      fileType: apiImage.file_type,
      fileSize: apiImage.file_size,
      dimensions: {
        width: apiImage.width || 0,
        height: apiImage.height || 0
      },
      orientation: apiImage.orientation || 'square',
      tags: Array.isArray(apiImage.tags) ? apiImage.tags : [],
      category: apiImage.category_name || 'Uncategorized',
      uploadedBy: apiImage.uploaded_by_username || 'Unknown',
      uploadedAt: apiImage.uploaded_at || new Date().toISOString(),
      downloadCount: apiImage.download_count || 0,
      thumbnailUrl: fullThumbnailUrl,
      downloadUrl: fullDownloadUrl
    };
  };

  // Load images from API
  const loadImages = async () => {
    try {
      setLoading(true);
      setError(null);
      
      if (!isAuthenticated || !user) {
        setError('Please login to view images.');
        setImages([]);
        return;
      }
      
      console.log('Loading images from API...');
      console.log('User role:', user.role);
      console.log('User authenticated:', isAuthenticated);
      
      const response = await api.getImages();
      console.log('Images response:', response);
      
      if (response && response.images) {
        // Transform API response to match frontend interface
        const transformedImages = response.images.map(transformApiImage);
        console.log('Transformed images:', transformedImages.length);
        console.log('Sample image categories:', transformedImages.slice(0, 3).map(img => ({ id: img.id, category: img.category })));
        setImages(transformedImages);
      } else {
        console.log('No images in response');
        setImages([]);
      }
    } catch (err: any) {
      console.error('Failed to load images:', err);
      console.error('Error details:', {
        status: err.status,
        message: err.message,
        stack: err.stack
      });
      
      if (err.status === 401) {
        setError('Authentication required. Please login again.');
        localStorage.removeItem('token');
        localStorage.removeItem('user');
      } else if (err.status === 403) {
        setError('Access denied. You do not have permission to view images.');
      } else {
        setError(`Failed to load images: ${err.message || 'Unknown error'}`);
      }
      
      // Fallback to mock data for development
      if (import.meta.env.DEV) {
        console.log('Using mock images for development');
        setImages(mockImages);
      } else {
        setImages([]);
      }
    } finally {
      setLoading(false);
    }
  };

  // Load categories from API
  const loadCategories = async () => {
    try {
      setLoadingCategories(true);
      const response = await api.getCategories();
      if (response && Array.isArray(response)) {
        const transformedCategories = response.map(transformApiCategory);
        console.log('Loaded categories:', transformedCategories);
        setCategories(transformedCategories);
      }
    } catch (error) {
      console.error('Failed to load categories:', error);
    } finally {
      setLoadingCategories(false);
    }
  };

  // Load images on component mount and when authentication changes
  useEffect(() => {
    if (isAuthenticated && user) {
      loadImages();
      loadCategories();
    }
  }, [isAuthenticated, user]);

  // Expose loadImages function for external refresh
  const refreshImages = () => {
    loadImages();
  };

  // Use images from API
  const allImages = images;

  const formatFileSize = (bytes: number) => {
    const sizes = ['B', 'KB', 'MB', 'GB'];
    if (bytes === 0) return '0 B';
    const i = Math.floor(Math.log(bytes) / Math.log(1024));
    return Math.round(bytes / Math.pow(1024, i) * 100) / 100 + ' ' + sizes[i];
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    });
  };

  const filteredImages = allImages.filter(image => {
    const matchesSearch = searchQuery === '' || 
      (image.filename && image.filename.toLowerCase().includes(searchQuery.toLowerCase())) ||
      (image.originalName && image.originalName.toLowerCase().includes(searchQuery.toLowerCase())) ||
      (image.tags && Array.isArray(image.tags) && image.tags.some(tag => tag.toLowerCase().includes(searchQuery.toLowerCase())));
    
    // Simple category matching (parent categories only)
    const matchesCategory = selectedCategory === 'all' || image.category === selectedCategory;
    
    const matchesFavorites = !showFavoritesOnly || favorites.includes(image.id);
    
    return matchesSearch && matchesCategory && matchesFavorites;
  }).sort((a, b) => {
    switch (sortBy) {
      case 'newest':
        return new Date(b.uploadedAt || b.createdAt || 0).getTime() - new Date(a.uploadedAt || a.createdAt || 0).getTime();
      case 'oldest':
        return new Date(a.uploadedAt || a.createdAt || 0).getTime() - new Date(b.uploadedAt || b.createdAt || 0).getTime();
      case 'mostDownloaded':
        return (b.downloadCount || 0) - (a.downloadCount || 0);
      case 'filename':
        const nameA = (a.filename || a.originalName || '').toLowerCase();
        const nameB = (b.filename || b.originalName || '').toLowerCase();
        const result = nameA.localeCompare(nameB, 'en', { numeric: true, sensitivity: 'base' });
        console.log(`Sorting: "${nameA}" vs "${nameB}" = ${result}`);
        return result;
      default:
        return 0;
    }
  });

  const handleViewImage = (image: ImageFile) => {
    setSelectedImage(image);
  };

  const handleDownloadImage = async (image: ImageFile) => {
    try {
      // Get the authentication token
      const token = localStorage.getItem('token');
      if (!token) {
        alert('Please login to download images.');
        return;
      }

      // Use the download URL from the API response
      const downloadUrl = image.downloadUrl || `/api/images/${image.id}/download`;
      const fullDownloadUrl = downloadUrl.startsWith('http') ? downloadUrl : `http://localhost:3001${downloadUrl}`;

      // Create a fetch request with authentication
      const response = await fetch(fullDownloadUrl, {
        method: 'GET',
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });

      if (!response.ok) {
        throw new Error(`Download failed: ${response.status} ${response.statusText}`);
      }

      // Get the file blob
      const blob = await response.blob();
      
      // Create a download link
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = image.originalName || image.filename || 'download';
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      
      // Clean up the URL object
      window.URL.revokeObjectURL(url);
      
      // Show success message
      alert(`Download completed: ${image.originalName || image.filename}`);
      
      // Reload images to update download count
      await loadImages();
      
    } catch (error) {
      console.error('Download failed:', error);
      alert(`Download failed: ${error.message}`);
    }
  };

  const handleToggleFavorite = (image: ImageFile) => {
    setFavorites(prev => 
      prev.includes(image.id) 
        ? prev.filter(id => id !== image.id)
        : [...prev, image.id]
    );
  };

  const handleFindSimilar = (image: ImageFile) => {
    // Find similar images based on tags and category
    setShowSimilarImages(image);
  };

  const handleSelectImage = (imageId: string) => {
    setSelectedImages(prev => 
      prev.includes(imageId) 
        ? prev.filter(id => id !== imageId)
        : [...prev, imageId]
    );
  };

  const handleSelectAll = () => {
    if (selectedImages.length === filteredImages.length) {
      setSelectedImages([]);
    } else {
      setSelectedImages(filteredImages.map(img => img.id));
    }
  };

  const handleDeleteImage = (image: ImageFile) => {
    setImageToDelete(image);
    setShowDeleteConfirm(true);
  };

  const confirmDelete = async () => {
    if (imageToDelete) {
      try {
        // Call backend API to delete the image from database
        await api.deleteImage(imageToDelete.id);
        
        // Remove from localStorage if it's an uploaded image
        const storedImages = JSON.parse(localStorage.getItem('uploadedImages') || '[]');
        const updatedStoredImages = storedImages.filter((img: any) => img.id !== imageToDelete.id);
        localStorage.setItem('uploadedImages', JSON.stringify(updatedStoredImages));
        
        // Update the images state to remove the deleted image
        setImages(prev => prev.filter(img => img.id !== imageToDelete.id));
        
        setSelectedImages(prev => prev.filter(id => id !== imageToDelete.id));
        setImageToDelete(null);
        setShowDeleteConfirm(false);
        
        // Show success message
        alert('Image deleted successfully!');
      } catch (error) {
        console.error('Failed to delete image:', error);
        alert('Failed to delete image. Please try again.');
      }
    }
  };

  const handleBulkDelete = async () => {
    if (selectedImages.length > 0 && confirm(`Are you sure you want to delete ${selectedImages.length} selected images? This action cannot be undone.`)) {
      try {
        // Call backend API to delete each selected image from database
        const deletePromises = selectedImages.map(imageId => api.deleteImage(imageId));
        await Promise.all(deletePromises);
        
        // Remove from uploaded images in localStorage
        const storedImages = JSON.parse(localStorage.getItem('uploadedImages') || '[]');
        const updatedStoredImages = storedImages.filter((img: any) => !selectedImages.includes(img.id));
        localStorage.setItem('uploadedImages', JSON.stringify(updatedStoredImages));
        
        // Update the images state to remove the deleted images
        setImages(prev => prev.filter(img => !selectedImages.includes(img.id)));
        
        setSelectedImages([]);
        setShowBulkActions(false);
        
        // Show success message
        alert(`${selectedImages.length} images deleted successfully!`);
      } catch (error) {
        console.error('Failed to delete images:', error);
        alert('Failed to delete some images. Please try again.');
      }
    }
  };

  const handleBulkDownload = async () => {
    if (selectedImages.length === 0) {
      alert('Please select images to download.');
      return;
    }

    try {
      // Download each selected image
      for (const imageId of selectedImages) {
        const image = allImages.find(img => img.id === imageId);
        if (image) {
          await handleDownloadImage(image);
          // Add a small delay between downloads to avoid overwhelming the server
          await new Promise(resolve => setTimeout(resolve, 500));
        }
      }
      
      alert(`${selectedImages.length} images downloaded successfully!`);
    } catch (error) {
      console.error('Bulk download failed:', error);
      alert('Some downloads may have failed. Please try again.');
    }
  };

  const handleBulkFavorite = () => {
    const allSelected = selectedImages.every(id => favorites.includes(id));
    if (allSelected) {
      // Remove all from favorites
      setFavorites(prev => prev.filter(id => !selectedImages.includes(id)));
    } else {
      // Add all to favorites
      setFavorites(prev => [...new Set([...prev, ...selectedImages])]);
    }
  };
  const getSimilarImages = (baseImage: ImageFile) => {
    return allImages.filter(image => {
      if (image.id === baseImage.id) return false;
      
      // Check for similar category
      const sameCategory = image.category === baseImage.category;
      
      // Check for common tags
      const baseTags = baseImage.tags && Array.isArray(baseImage.tags) ? baseImage.tags : [];
      const imageTags = image.tags && Array.isArray(image.tags) ? image.tags : [];
      const commonTags = imageTags.filter(tag => baseTags.includes(tag));
      const hasCommonTags = commonTags.length > 0;
      
      // Check for similar orientation
      const sameOrientation = image.orientation === baseImage.orientation;
      
      return sameCategory || hasCommonTags || sameOrientation;
    }).slice(0, 6); // Limit to 6 similar images
  };

  const isAdmin = user?.role === 'admin';
  
  // Debug information
  console.log('ImageLibrary Debug Info:', {
    isAuthenticated,
    user: user ? { id: user.id, username: user.username, role: user.role } : null,
    imagesCount: images.length,
    loading,
    error
  });
  
  // Show loading state
  if (loading) {
    return (
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Image Library</h1>
            <p className="text-gray-600">Browse and download team images</p>
          </div>
        </div>
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-12">
          <div className="text-center">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
            <p className="text-gray-600">Loading images...</p>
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
            <h1 className="text-2xl font-bold text-gray-900">Image Library</h1>
            <p className="text-gray-600">Browse and download team images</p>
          </div>
        </div>
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-12">
          <div className="text-center">
            <AlertTriangle className="h-12 w-12 text-red-500 mx-auto mb-4" />
            <p className="text-red-600 mb-4">{error}</p>
            <button
              onClick={loadImages}
              className="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition-colors"
            >
              Try Again
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Image Library</h1>
          <p className="text-gray-600">Browse and download team images</p>
        </div>
        <div className="mt-4 sm:mt-0">
          <button
            onClick={() => {
              if (onNavigate) {
                onNavigate('upload');
              }
            }}
            className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors flex items-center space-x-2 text-sm font-medium"
          >
            <Upload className="h-4 w-4" />
            <span>Upload Images</span>
          </button>
        </div>
      </div>

      {/* Search and Filters */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
        {/* Bulk Actions Bar */}
        {selectedImages.length > 0 && (
          <div className="mb-4 p-3 bg-blue-50 border border-blue-200 rounded-lg">
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-4">
                <span className="text-sm font-medium text-blue-900">
                  {selectedImages.length} image{selectedImages.length !== 1 ? 's' : ''} selected
                </span>
                <button
                  onClick={() => setSelectedImages([])}
                  className="text-sm text-blue-600 hover:text-blue-800"
                >
                  Clear selection
                </button>
              </div>
              <div className="flex items-center space-x-2">
                {isAdmin && (
                  <button
                    onClick={handleBulkDownload}
                    className="px-3 py-1 text-sm bg-blue-600 text-white rounded hover:bg-blue-700 flex items-center space-x-1"
                  >
                    <Download className="h-3 w-3" />
                    <span>Download All</span>
                  </button>
                )}
                <button
                  onClick={handleBulkFavorite}
                  className="px-3 py-1 text-sm bg-gray-600 text-white rounded hover:bg-gray-700 flex items-center space-x-1"
                >
                  <Heart className="h-3 w-3" />
                  <span>{selectedImages.every(id => favorites.includes(id)) ? 'Unfavorite' : 'Favorite'}</span>
                </button>
                {isAdmin && (
                  <button
                    onClick={handleBulkDelete}
                    className="px-3 py-1 text-sm bg-red-600 text-white rounded hover:bg-red-700 flex items-center space-x-1"
                  >
                    <Trash2 className="h-3 w-3" />
                    <span>Delete</span>
                  </button>
                )}
              </div>
            </div>
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-5 gap-4">
          {isAdmin && (
            <div>
              <button
                onClick={handleSelectAll}
                className="w-full px-3 py-2 rounded-lg border font-medium transition-colors flex items-center justify-center space-x-2 bg-white border-gray-300 text-gray-700 hover:bg-gray-50"
              >
                {selectedImages.length === filteredImages.length && filteredImages.length > 0 ? (
                  <CheckSquare className="h-4 w-4" />
                ) : (
                  <Square className="h-4 w-4" />
                )}
                <span>Select All</span>
              </button>
            </div>
          )}
          
          <div className="lg:col-span-2">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search images, tags, filenames..."
                className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
            </div>
          </div>
          
          <div>
            <select
              value={selectedCategory}
              onChange={(e) => setSelectedCategory(e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              disabled={loadingCategories}
            >
              <option value="all">All Categories</option>
              {getAllCategoryOptions(categories, images).map(option => (
                <option key={option.value} value={option.value}>
                  {option.label} ({option.count})
                </option>
              ))}
            </select>
          </div>

          <div>
            <button
              onClick={() => setShowFavoritesOnly(!showFavoritesOnly)}
              className={`w-full px-3 py-2 rounded-lg border font-medium transition-colors flex items-center justify-center space-x-2 ${
                showFavoritesOnly
                  ? 'bg-red-50 border-red-300 text-red-700'
                  : 'bg-white border-gray-300 text-gray-700 hover:bg-gray-50'
              }`}
            >
              <Heart className={`h-4 w-4 ${showFavoritesOnly ? 'fill-current' : ''}`} />
              <span>{showFavoritesOnly ? 'Show All' : 'Favorites'}</span>
              {favorites.length > 0 && (
                <span className="bg-red-600 text-white rounded-full px-2 py-0.5 text-xs font-bold">
                  {favorites.length}
                </span>
              )}
            </button>
          </div>

          <div className="flex items-center space-x-2">
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              className="flex-1 px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            >
              <option value="newest">Newest First</option>
              <option value="oldest">Oldest First</option>
              <option value="mostDownloaded">Most Downloaded</option>
              <option value="filename">Filename A-Z</option>
            </select>
            
            <div className="flex border border-gray-300 rounded-lg">
              <button
                onClick={() => setViewMode('grid')}
                className={`p-2 ${viewMode === 'grid' ? 'bg-blue-50 text-blue-600' : 'text-gray-400 hover:text-gray-600'}`}
              >
                <Grid3X3 className="h-4 w-4" />
              </button>
              <button
                onClick={() => setViewMode('list')}
                className={`p-2 ${viewMode === 'list' ? 'bg-blue-50 text-blue-600' : 'text-gray-400 hover:text-gray-600'}`}
              >
                <List className="h-4 w-4" />
              </button>
            </div>
          </div>
        </div>

      </div>

      {/* Results */}
      {viewMode === 'grid' ? (
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 xl:grid-cols-6 gap-4">
          {filteredImages.map(image => (
            <div key={image.id} className="bg-white rounded-lg shadow-sm border border-gray-200 overflow-hidden hover:shadow-lg hover:border-gray-300 transition-all duration-200 group cursor-pointer">
              {/* Selection Checkbox */}
              {isAdmin && (
                <div className="absolute top-2 left-2 z-10">
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      handleSelectImage(image.id);
                    }}
                    className="bg-white bg-opacity-90 hover:bg-opacity-100 rounded p-1 transition-all"
                  >
                    {selectedImages.includes(image.id) ? (
                      <CheckSquare className="h-4 w-4 text-blue-600" />
                    ) : (
                      <Square className="h-4 w-4 text-gray-400" />
                    )}
                  </button>
                </div>
              )}
              
              <div className="aspect-square bg-gray-100 relative overflow-hidden">
                <img
                  src={image.thumbnailUrl}
                  alt={image.filename}
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-200"
                />
                <div className="absolute inset-0 bg-black bg-opacity-0 group-hover:bg-opacity-30 transition-all duration-200 flex items-center justify-center space-x-2">
                  <button 
                    onClick={(e) => {
                      e.stopPropagation();
                      handleViewImage(image);
                    }}
                    className="bg-white text-gray-700 p-2 rounded-lg opacity-0 group-hover:opacity-100 transition-all duration-200 hover:bg-gray-50 hover:scale-110 transform"
                    title="View Image"
                  >
                    <Eye className="h-4 w-4" />
                  </button>
                  <button 
                    onClick={(e) => {
                      e.stopPropagation();
                      handleDownloadImage(image);
                    }}
                    className="bg-blue-600 text-white p-2 rounded-lg opacity-0 group-hover:opacity-100 transition-all duration-200 hover:bg-blue-700 hover:scale-110 transform"
                    title="Download Image"
                  >
                    <Download className="h-4 w-4" />
                  </button>
                  <button 
                    onClick={(e) => {
                      e.stopPropagation();
                      handleToggleFavorite(image);
                    }}
                    className="bg-white text-gray-700 p-2 rounded-lg opacity-0 group-hover:opacity-100 transition-all duration-200 hover:bg-gray-50 hover:scale-110 transform"
                    title={favorites.includes(image.id) ? "Remove from Favorites" : "Add to Favorites"}
                  >
                    <Heart className={`h-4 w-4 ${favorites.includes(image.id) ? 'fill-current text-red-500' : ''}`} />
                  </button>
                  {isAdmin && (
                    <button 
                      onClick={(e) => {
                        e.stopPropagation();
                        handleDeleteImage(image);
                      }}
                      className="bg-red-600 text-white p-2 rounded-lg opacity-0 group-hover:opacity-100 transition-all duration-200 hover:bg-red-700 hover:scale-110 transform"
                      title="Delete Image"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  )}
                </div>
                <div className="absolute top-2 right-2">
                  <span className="bg-gray-900 bg-opacity-75 text-white text-xs px-2 py-1 rounded">
                    {image.fileType || 'Unknown'}
                  </span>
                </div>
              </div>
              
                <div className="p-3">
                 <h3 className="text-sm font-medium text-gray-900 truncate mb-2">{image.originalName || image.filename || 'Unknown'}</h3>
                
                <div className="flex flex-wrap gap-1 mb-2">
                  {image.tags && Array.isArray(image.tags) && image.tags.slice(0, 2).map(tag => (
                    <span key={tag} className="text-xs bg-gray-100 text-gray-600 px-2 py-1 rounded">
                      {tag}
                    </span>
                  ))}
                  {image.tags && Array.isArray(image.tags) && image.tags.length > 2 && (
                    <span className="text-xs bg-gray-100 text-gray-600 px-2 py-1 rounded">
                      +{image.tags.length - 2}
                    </span>
                  )}
                </div>

                <div className="flex items-center justify-between text-xs text-gray-500">
                  <span>{formatFileSize(image.fileSize || 0)}</span>
                  <span>{image.downloadCount || 0} downloads</span>
                </div>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50">
                <tr>
                  {isAdmin && (
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      <button
                        onClick={handleSelectAll}
                        className="flex items-center space-x-1"
                      >
                        {selectedImages.length === filteredImages.length && filteredImages.length > 0 ? (
                          <CheckSquare className="h-4 w-4 text-blue-600" />
                        ) : (
                          <Square className="h-4 w-4 text-gray-400" />
                        )}
                      </button>
                    </th>
                  )}
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    File
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Type
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Size
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Category
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Uploaded
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Downloads
                  </th>
                  <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {filteredImages.map(image => (
                  <tr key={image.id} className="hover:bg-gray-50">
                    {isAdmin && (
                      <td className="px-6 py-4 whitespace-nowrap">
                        <button
                          onClick={() => handleSelectImage(image.id)}
                          className="flex items-center"
                        >
                          {selectedImages.includes(image.id) ? (
                            <CheckSquare className="h-4 w-4 text-blue-600" />
                          ) : (
                            <Square className="h-4 w-4 text-gray-400" />
                          )}
                        </button>
                      </td>
                    )}
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="flex items-center space-x-3">
                        <div className="flex-shrink-0 h-12 w-12">
                          <img
                            src={image.thumbnailUrl}
                            alt={image.filename}
                            className="h-12 w-12 rounded-lg object-cover"
                          />
                        </div>
                        <div>
                          <div className="text-sm font-medium text-gray-900">{image.originalName}</div>
                          <div className="text-sm text-gray-500">{image.dimensions.width} × {image.dimensions.height}</div>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-gray-100 text-gray-800">
                        {image.fileType}
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                      {formatFileSize(image.fileSize)}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                      {image.category}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                      {formatDate(image.uploadedAt)}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                      {image.downloadCount}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                      <div className="flex items-center justify-end space-x-2">
                        <button 
                          onClick={() => handleViewImage(image)}
                          className="text-gray-400 hover:text-gray-600"
                        >
                          <Eye className="h-4 w-4" />
                        </button>
                        <button 
                          onClick={() => handleDownloadImage(image)}
                          className="text-blue-600 hover:text-blue-800"
                        >
                          <Download className="h-4 w-4" />
                        </button>
                        <button 
                          onClick={() => handleToggleFavorite(image)}
                          className={favorites.includes(image.id) ? "text-red-500 hover:text-red-600" : "text-gray-400 hover:text-gray-600"}
                        >
                          <Heart className={`h-4 w-4 ${favorites.includes(image.id) ? 'fill-current' : ''}`} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {filteredImages.length === 0 && (
        <div className="text-center py-12">
          {showFavoritesOnly ? (
            <>
              <Heart className="mx-auto h-12 w-12 text-gray-400" />
              <h3 className="mt-2 text-sm font-medium text-gray-900">No favorites yet</h3>
              <p className="mt-1 text-sm text-gray-500">
                Start adding images to your favorites by clicking the heart icon
              </p>
            </>
          ) : (
            <>
              <ImageIcon className="mx-auto h-12 w-12 text-gray-400" />
              <h3 className="mt-2 text-sm font-medium text-gray-900">No images found</h3>
              <p className="mt-1 text-sm text-gray-500">
                Try adjusting your search terms or filters
              </p>
              
              {/* Debug information for viewers */}
              {user?.role === 'viewer' && (
                <div className="mt-4 p-4 bg-blue-50 rounded-lg border border-blue-200">
                  <h4 className="text-sm font-medium text-blue-800 mb-2">Debug Information:</h4>
                  <div className="text-xs text-blue-700 space-y-1">
                    <p>Total images loaded: {images.length}</p>
                    <p>Filtered images: {filteredImages.length}</p>
                    <p>Search term: "{searchTerm}"</p>
                    <p>Selected category: "{selectedCategory}"</p>
                    <p>User role: {user.role}</p>
                    <p>Authenticated: {isAuthenticated ? 'Yes' : 'No'}</p>
                    {error && <p className="text-red-600">Error: {error}</p>}
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      )}

      {/* Image Preview Modal */}
      {selectedImage && (
        <div className="fixed inset-0 bg-black bg-opacity-75 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl max-w-4xl w-full max-h-[90vh] overflow-hidden">
            <div className="flex items-center justify-between p-4 border-b border-gray-200">
              <h3 className="text-lg font-medium text-gray-900">{selectedImage.originalName}</h3>
              <div className="flex items-center space-x-2">
                <button
                  onClick={() => handleFindSimilar(selectedImage)}
                  className="px-3 py-1 text-sm bg-purple-100 text-purple-700 rounded-lg hover:bg-purple-200"
                >
                  Find Similar
                </button>
                <button
                  onClick={() => setSelectedImage(null)}
                  className="text-gray-400 hover:text-gray-600"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
            </div>
            
            <div className="flex">
              <div className="flex-1 p-4">
                <img
                  src={selectedImage.thumbnailUrl}
                  alt={selectedImage.originalName}
                  className="w-full h-auto max-h-96 object-contain rounded-lg"
                />
              </div>
              
              <div className="w-80 p-4 border-l border-gray-200 bg-gray-50">
                <div className="space-y-4">
                  <div>
                    <h4 className="text-sm font-medium text-gray-700 mb-2">File Details</h4>
                    <div className="space-y-2 text-sm text-gray-600">
                      <div className="flex justify-between">
                        <span>Type:</span>
                        <span>{selectedImage.fileType}</span>
                      </div>
                      <div className="flex justify-between">
                        <span>Size:</span>
                        <span>{formatFileSize(selectedImage.fileSize)}</span>
                      </div>
                      <div className="flex justify-between">
                        <span>Dimensions:</span>
                        <span>{selectedImage.dimensions.width} × {selectedImage.dimensions.height}</span>
                      </div>
                      <div className="flex justify-between">
                        <span>Category:</span>
                        <span>{selectedImage.category}</span>
                      </div>
                      <div className="flex justify-between">
                        <span>Uploaded:</span>
                        <span>{formatDate(selectedImage.uploadedAt)}</span>
                      </div>
                      <div className="flex justify-between">
                        <span>Downloads:</span>
                        <span>{selectedImage.downloadCount}</span>
                      </div>
                    </div>
                  </div>
                  
                  <div>
                    <h4 className="text-sm font-medium text-gray-700 mb-2">Tags</h4>
                    <div className="flex flex-wrap gap-1">
                      {selectedImage.tags.map(tag => (
                        <span key={tag} className="text-xs bg-blue-100 text-blue-800 px-2 py-1 rounded">
                          {tag}
                        </span>
                      ))}
                    </div>
                  </div>
                  
                  <div className="space-y-2">
                    <button
                      onClick={() => handleDownloadImage(selectedImage)}
                      className="w-full bg-blue-600 text-white py-2 px-4 rounded-lg hover:bg-blue-700 flex items-center justify-center space-x-2"
                    >
                      <Download className="h-4 w-4" />
                      <span>Download</span>
                    </button>
                    
                    <button
                      onClick={() => handleToggleFavorite(selectedImage)}
                      className={`w-full py-2 px-4 rounded-lg flex items-center justify-center space-x-2 ${
                        favorites.includes(selectedImage.id)
                          ? 'bg-red-100 text-red-700 hover:bg-red-200'
                          : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                      }`}
                    >
                      <Heart className={`h-4 w-4 ${favorites.includes(selectedImage.id) ? 'fill-current' : ''}`} />
                      <span>{favorites.includes(selectedImage.id) ? 'Remove from Favorites' : 'Add to Favorites'}</span>
                    </button>
                    
                    <button
                      onClick={() => {
                        navigator.clipboard.writeText(selectedImage.thumbnailUrl);
                      }}
                      className="w-full bg-gray-100 text-gray-700 py-2 px-4 rounded-lg hover:bg-gray-200 flex items-center justify-center space-x-2"
                    >
                      <Copy className="h-4 w-4" />
                      <span>Copy Link</span>
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Similar Images Modal */}
      {showSimilarImages && (
        <div className="fixed inset-0 bg-black bg-opacity-75 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl max-w-6xl w-full max-h-[90vh] overflow-hidden">
            <div className="flex items-center justify-between p-4 border-b border-gray-200">
              <h3 className="text-lg font-medium text-gray-900">
                Similar to "{showSimilarImages.originalName}"
              </h3>
              <button
                onClick={() => setShowSimilarImages(null)}
                className="text-gray-400 hover:text-gray-600"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            
            <div className="p-6">
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {getSimilarImages(showSimilarImages).map(image => (
                  <div key={image.id} className="bg-gray-50 rounded-lg overflow-hidden hover:shadow-md transition-shadow group">
                    <div className="aspect-square bg-gray-100 relative overflow-hidden">
                      <img
                        src={image.thumbnailUrl}
                        alt={image.filename}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-200"
                      />
                      <div className="absolute inset-0 bg-black bg-opacity-0 group-hover:bg-opacity-20 transition-opacity flex items-center justify-center space-x-2">
                        <button 
                          onClick={() => {
                            setShowSimilarImages(null);
                            handleViewImage(image);
                          }}
                          className="bg-white text-gray-700 p-2 rounded-lg opacity-0 group-hover:opacity-100 transition-opacity hover:bg-gray-50"
                        >
                          <Eye className="h-4 w-4" />
                        </button>
                        <button 
                          onClick={() => handleDownloadImage(image)}
                          className="bg-blue-600 text-white p-2 rounded-lg opacity-0 group-hover:opacity-100 transition-opacity hover:bg-blue-700"
                        >
                          <Download className="h-4 w-4" />
                        </button>
                      </div>
                    </div>
                    <div className="p-3">
                      <h4 className="text-sm font-medium text-gray-900 truncate">{image.originalName}</h4>
                      <p className="text-xs text-gray-500">{image.category}</p>
                    </div>
                  </div>
                ))}
              </div>
              
              {getSimilarImages(showSimilarImages).length === 0 && (
                <div className="text-center py-8">
                  <ImageIcon className="mx-auto h-12 w-12 text-gray-400" />
                  <h3 className="mt-2 text-sm font-medium text-gray-900">No similar images found</h3>
                  <p className="mt-1 text-sm text-gray-500">
                    Try uploading more images with similar tags or categories
                  </p>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {showDeleteConfirm && imageToDelete && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-xl shadow-xl max-w-md w-full mx-4">
            <div className="p-6">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-lg font-medium text-gray-900">Delete Image</h3>
                <button
                  onClick={() => setShowDeleteConfirm(false)}
                  className="text-gray-400 hover:text-gray-600"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              <div className="mb-6">
                <div className="flex items-center space-x-3 mb-4">
                  <div className="flex-shrink-0">
                    <AlertTriangle className="h-8 w-8 text-red-500" />
                  </div>
                  <div>
                    <h4 className="text-sm font-medium text-gray-900">This action cannot be undone</h4>
                    <p className="text-sm text-gray-500">
                      Are you sure you want to delete <strong>{imageToDelete.originalName}</strong>?
                    </p>
                  </div>
                </div>
                
                <div className="bg-red-50 border border-red-200 rounded-lg p-3">
                  <p className="text-sm text-red-800">
                    This will permanently remove the image from your library.
                  </p>
                </div>
              </div>

              <div className="flex space-x-3">
                <button
                  onClick={() => setShowDeleteConfirm(false)}
                  className="flex-1 px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50"
                >
                  Cancel
                </button>
                <button
                  onClick={confirmDelete}
                  className="flex-1 px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700"
                >
                  Delete Image
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};