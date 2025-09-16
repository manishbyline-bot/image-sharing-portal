import React, { useState, useEffect } from 'react';
import { IconFile } from '../types';
import { api } from '../services/api';
import { useAuth } from '../contexts/AuthContext';
import { 
  Download, 
  Eye, 
  Heart, 
  Search, 
  Filter,
  Grid3X3,
  List,
  Palette,
  Layers,
  Copy,
  X,
  Zap,
  Star,
  Bookmark,
  Trash2,
  Upload
} from 'lucide-react';

// Mock icon data
const mockIcons: IconFile[] = [
  {
    id: '1',
    filename: 'user-profile-outline.svg',
    originalName: 'user-profile-outline.svg',
    fileType: 'SVG',
    fileSize: 2048,
    dimensions: { width: 24, height: 24 },
    tags: ['user', 'profile', 'person', 'account'],
    category: 'User Interface',
    style: 'outline',
    uploadedBy: 'admin',
    uploadedAt: '2024-12-15T10:30:00Z',
    downloadCount: 45,
    thumbnailUrl: 'https://images.pexels.com/photos/3184360/pexels-photo-3184360.jpeg?auto=compress&cs=tinysrgb&w=100',
    formats: ['SVG', 'PNG', 'PDF'],
    colors: ['#000000', '#3B82F6', '#EF4444', '#10B981']
  },
  {
    id: '2',
    filename: 'home-filled.svg',
    originalName: 'home-filled.svg',
    fileType: 'SVG',
    fileSize: 1856,
    dimensions: { width: 24, height: 24 },
    tags: ['home', 'house', 'building', 'main'],
    category: 'Navigation',
    style: 'filled',
    uploadedBy: 'contributor',
    uploadedAt: '2024-12-14T14:20:00Z',
    downloadCount: 67,
    thumbnailUrl: 'https://images.pexels.com/photos/3184298/pexels-photo-3184298.jpeg?auto=compress&cs=tinysrgb&w=100',
    formats: ['SVG', 'PNG'],
    colors: ['#000000', '#6366F1', '#F59E0B']
  },
  {
    id: '3',
    filename: 'email-duotone.svg',
    originalName: 'email-duotone.svg',
    fileType: 'SVG',
    fileSize: 3024,
    dimensions: { width: 32, height: 32 },
    tags: ['email', 'mail', 'message', 'communication'],
    category: 'Communication',
    style: 'duotone',
    uploadedBy: 'admin',
    uploadedAt: '2024-12-13T09:15:00Z',
    downloadCount: 23,
    thumbnailUrl: 'https://images.pexels.com/photos/3184465/pexels-photo-3184465.jpeg?auto=compress&cs=tinysrgb&w=100',
    formats: ['SVG', 'PNG', 'PDF'],
    colors: ['#000000', '#8B5CF6', '#EC4899', '#06B6D4']
  },
  {
    id: '4',
    filename: 'shopping-cart-color.svg',
    originalName: 'shopping-cart-color.svg',
    fileType: 'SVG',
    fileSize: 4096,
    dimensions: { width: 24, height: 24 },
    tags: ['shopping', 'cart', 'ecommerce', 'buy'],
    category: 'E-commerce',
    style: 'color',
    uploadedBy: 'contributor',
    uploadedAt: '2024-12-12T16:45:00Z',
    downloadCount: 34,
    thumbnailUrl: 'https://images.pexels.com/photos/3184287/pexels-photo-3184287.jpeg?auto=compress&cs=tinysrgb&w=100',
    formats: ['SVG', 'PNG'],
    colors: ['#FF6B6B', '#4ECDC4', '#45B7D1']
  },
  {
    id: '5',
    filename: 'calendar-hand-drawn.svg',
    originalName: 'calendar-hand-drawn.svg',
    fileType: 'SVG',
    fileSize: 5120,
    dimensions: { width: 32, height: 32 },
    tags: ['calendar', 'date', 'schedule', 'time'],
    category: 'Time & Date',
    style: 'hand-drawn',
    uploadedBy: 'admin',
    uploadedAt: '2024-12-11T11:30:00Z',
    downloadCount: 18,
    thumbnailUrl: 'https://images.pexels.com/photos/3184339/pexels-photo-3184339.jpeg?auto=compress&cs=tinysrgb&w=100',
    formats: ['SVG', 'PNG', 'PDF'],
    colors: ['#000000', '#7C3AED', '#F97316']
  },
  {
    id: '6',
    filename: 'settings-outline.svg',
    originalName: 'settings-outline.svg',
    fileType: 'SVG',
    fileSize: 2560,
    dimensions: { width: 24, height: 24 },
    tags: ['settings', 'gear', 'configuration', 'options'],
    category: 'User Interface',
    style: 'outline',
    uploadedBy: 'contributor',
    uploadedAt: '2024-12-10T13:20:00Z',
    downloadCount: 56,
    thumbnailUrl: 'https://images.pexels.com/photos/3184317/pexels-photo-3184317.jpeg?auto=compress&cs=tinysrgb&w=100',
    formats: ['SVG', 'PNG', 'PDF'],
    colors: ['#000000', '#059669', '#DC2626', '#7C2D12']
  }
];

const iconCategories = [
  'User Interface',
  'Navigation', 
  'Communication',
  'E-commerce',
  'Time & Date',
  'Social Media',
  'Business',
  'Technology',
  'Health',
  'Education'
];

const iconStyles = [
  'outline',
  'filled', 
  'duotone',
  'color',
  'hand-drawn'
];

interface IconLibraryProps {
  onNavigate?: (view: string) => void;
}

export const IconLibrary: React.FC<IconLibraryProps> = ({ onNavigate }) => {
  const { user, isAuthenticated } = useAuth();
  const [icons, setIcons] = useState<IconFile[]>([]);
  const [filteredIcons, setFilteredIcons] = useState<IconFile[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [selectedStyle, setSelectedStyle] = useState('all');
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
  const [sortBy, setSortBy] = useState('newest');
  const [selectedIcon, setSelectedIcon] = useState<IconFile | null>(null);
  const [showFullSize, setShowFullSize] = useState(false);
  const [favorites, setFavorites] = useState<string[]>([]);
  const [showFavoritesOnly, setShowFavoritesOnly] = useState(false);
  const [selectedColor, setSelectedColor] = useState('#000000');
  const [selectedFormat, setSelectedFormat] = useState('SVG');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Transform API icon data to match frontend interface
  const transformApiIcon = (apiIcon: any): IconFile => {
    // Convert relative URLs to absolute URLs
    const baseUrl = import.meta.env.VITE_API_URL || 'http://localhost:3001/api';
    const thumbnailUrl = apiIcon.thumbnailUrl || apiIcon.previewUrl || '';
    const downloadUrl = apiIcon.downloadUrl || '';
    
    const fullThumbnailUrl = thumbnailUrl.startsWith('http') 
      ? thumbnailUrl 
      : `${baseUrl.replace('/api', '')}${thumbnailUrl}`;
    
    const fullDownloadUrl = downloadUrl.startsWith('http') 
      ? downloadUrl 
      : `${baseUrl.replace('/api', '')}${downloadUrl}`;

    return {
      id: apiIcon.id,
      filename: apiIcon.name || apiIcon.filename,
      originalName: apiIcon.original_name || apiIcon.filename,
      fileType: apiIcon.file_type?.split('/')[1]?.toUpperCase() || 'SVG',
      fileSize: apiIcon.file_size || 0,
      dimensions: { 
        width: apiIcon.width || 24, 
        height: apiIcon.height || 24 
      },
      tags: Array.isArray(apiIcon.tags) ? apiIcon.tags : (apiIcon.tags ? JSON.parse(apiIcon.tags) : []),
      category: apiIcon.category || 'General',
      style: apiIcon.style || 'outline',
      uploadedBy: apiIcon.uploaded_by_username || 'Unknown',
      uploadedAt: apiIcon.created_at || apiIcon.uploaded_at,
      downloadCount: apiIcon.download_count || 0,
      thumbnailUrl: fullThumbnailUrl,
      downloadUrl: fullDownloadUrl,
      formats: ['SVG', 'PNG'], // Default formats
      colors: ['#000000', '#3B82F6', '#EF4444', '#10B981'] // Default colors
    };
  };

  // Load icons from API
  const loadIcons = async () => {
    try {
      setLoading(true);
      setError(null);
      
      if (!isAuthenticated || !user) {
        setError('Please login to view icons.');
        setIcons([]);
        return;
      }
      
      console.log('Loading icons from API...');
      const response = await api.getIcons();
      console.log('Icons response:', response);
      
      if (response && response.icons) {
        const transformedIcons = response.icons.map(transformApiIcon);
        console.log('Transformed icons:', transformedIcons.length);
        console.log('First icon thumbnail URL:', transformedIcons[0]?.thumbnailUrl);
        setIcons(transformedIcons);
      } else {
        console.log('No icons in response');
        setIcons([]);
      }
    } catch (err: any) {
      console.error('Failed to load icons:', err);
      setError(`Failed to load icons: ${err.message || 'Unknown error'}`);
      
      // Fallback to mock data for development
      if (import.meta.env.DEV) {
        console.log('Using mock icons for development');
        setIcons(mockIcons);
      } else {
        setIcons([]);
      }
    } finally {
      setLoading(false);
    }
  };

  // Load icons on component mount and when authentication changes
  useEffect(() => {
    if (isAuthenticated && user) {
      loadIcons();
    }
  }, [isAuthenticated, user]);

  const formatFileSize = (bytes: number) => {
    const sizes = ['B', 'KB', 'MB', 'GB'];
    if (bytes === 0) return '0 B';
    const i = Math.floor(Math.log(bytes) / Math.log(1024));
    return Math.round(bytes / Math.pow(1024, i) * 100) / 100 + ' ' + sizes[i];
  };

  // Filter and sort icons based on search, filters, and sorting
  useEffect(() => {
    const filtered = icons.filter(icon => {
      const matchesSearch = searchQuery === '' || 
        icon.filename.toLowerCase().includes(searchQuery.toLowerCase()) ||
        icon.tags.some(tag => tag.toLowerCase().includes(searchQuery.toLowerCase()));

      const matchesCategory = selectedCategory === 'all' || icon.category === selectedCategory;
      const matchesStyle = selectedStyle === 'all' || icon.style === selectedStyle;
      const matchesFavorites = !showFavoritesOnly || favorites.includes(icon.id);

      return matchesSearch && matchesCategory && matchesStyle && matchesFavorites;
    }).sort((a, b) => {
      switch (sortBy) {
        case 'newest':
          return new Date(b.uploadedAt || b.createdAt || 0).getTime() - new Date(a.uploadedAt || a.createdAt || 0).getTime();
        case 'oldest':
          return new Date(a.uploadedAt || a.createdAt || 0).getTime() - new Date(b.uploadedAt || b.createdAt || 0).getTime();
        case 'mostDownloaded':
          return (b.downloadCount || 0) - (a.downloadCount || 0);
        case 'filename':
          return (a.filename || a.originalName || '').localeCompare(b.filename || b.originalName || '');
        default:
          return 0;
      }
    });

    setFilteredIcons(filtered);
  }, [icons, searchQuery, selectedCategory, selectedStyle, showFavoritesOnly, favorites, sortBy]);

  const handleViewIcon = (icon: IconFile) => {
    setSelectedIcon(icon);
    setShowFullSize(false); // Reset full size view when opening modal
  };

  const handleViewFullSize = () => {
    setShowFullSize(true);
  };

  const handleDownloadIcon = async (icon: IconFile) => {
    try {
      // Get the download URL from the icon data
      const downloadUrl = icon.downloadUrl || `/api/icons/${icon.id}/download`;
      
      // Create a temporary link element to trigger download
      const link = document.createElement('a');
      link.href = downloadUrl;
      link.download = icon.originalName || icon.filename || 'icon';
      link.target = '_blank';
      
      // Add authentication headers by using fetch first
      const response = await fetch(downloadUrl, {
        method: 'GET',
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('token')}`,
        },
      });

      if (!response.ok) {
        throw new Error(`Download failed: ${response.statusText}`);
      }

      // Get the blob from the response
      const blob = await response.blob();
      
      // Create object URL and trigger download
      const blobUrl = window.URL.createObjectURL(blob);
      link.href = blobUrl;
      
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      
      // Clean up the blob URL
      window.URL.revokeObjectURL(blobUrl);
      
      console.log(`Download completed: ${icon.originalName}`);
      
    } catch (error) {
      console.error('Failed to download icon:', error);
      alert(`Failed to download "${icon.originalName}". Please try again.`);
    }
  };

  const handleToggleFavorite = (icon: IconFile) => {
    setFavorites(prev => 
      prev.includes(icon.id) 
        ? prev.filter(id => id !== icon.id)
        : [...prev, icon.id]
    );
  };

  const handleDeleteIcon = async (icon: IconFile) => {
    if (confirm(`Are you sure you want to delete "${icon.originalName}"? This action cannot be undone.`)) {
      try {
        // Call backend API to delete the icon
        await api.deleteIcon(icon.id);
        
        // Remove from the local state
        setIcons(prev => prev.filter(i => i.id !== icon.id));
        setFavorites(prev => prev.filter(id => id !== icon.id));
        
        // Show success message
        alert('Icon deleted successfully!');
      } catch (error) {
        console.error('Failed to delete icon:', error);
        alert('Failed to delete icon. Please try again.');
      }
    }
  };

  const getStyleColor = (style: string) => {
    switch (style) {
      case 'outline': return 'bg-blue-100 text-blue-800';
      case 'filled': return 'bg-gray-100 text-gray-800';
      case 'duotone': return 'bg-purple-100 text-purple-800';
      case 'color': return 'bg-green-100 text-green-800';
      case 'hand-drawn': return 'bg-orange-100 text-orange-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  // Show loading state
  if (loading) {
    return (
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Icon Library</h1>
            <p className="text-gray-600">Browse and download team icons</p>
          </div>
        </div>
        <div className="flex items-center justify-center py-12">
          <div className="text-center">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
            <p className="mt-4 text-gray-600">Loading icons...</p>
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
            <h1 className="text-2xl font-bold text-gray-900">Icon Library</h1>
            <p className="text-gray-600">Browse and download team icons</p>
          </div>
        </div>
        <div className="text-center py-12">
          <div className="mx-auto h-12 w-12 text-red-400 mb-4">
            <svg fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.964-.833-2.732 0L3.732 16.5c-.77.833.192 2.5 1.732 2.5z" />
            </svg>
          </div>
          <h3 className="text-lg font-medium text-gray-900 mb-2">Error Loading Icons</h3>
          <p className="text-gray-500 mb-4">{error}</p>
          <button
            onClick={loadIcons}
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
          <h1 className="text-2xl font-bold text-gray-900">Icon Library</h1>
          <p className="text-gray-600">Browse and download professional icons for your projects</p>
        </div>
        <div className="mt-4 sm:mt-0">
          <button
            onClick={() => {
              if (onNavigate) {
                onNavigate('upload-icons');
              }
            }}
            className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors flex items-center space-x-2 text-sm font-medium"
          >
            <Upload className="h-4 w-4" />
            <span>Upload Icons</span>
          </button>
        </div>
      </div>

      {/* Search and Filters */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
        <div className="grid grid-cols-1 lg:grid-cols-6 gap-4">
          <div className="lg:col-span-2">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search icons, tags..."
                className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
            </div>
          </div>
          
          <div>
            <select
              value={selectedCategory}
              onChange={(e) => setSelectedCategory(e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            >
              <option value="all">All Categories</option>
              {iconCategories.map(category => (
                <option key={category} value={category}>{category}</option>
              ))}
            </select>
          </div>

          <div>
            <select
              value={selectedStyle}
              onChange={(e) => setSelectedStyle(e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            >
              <option value="all">All Styles</option>
              {iconStyles.map(style => (
                <option key={style} value={style}>{style.charAt(0).toUpperCase() + style.slice(1)}</option>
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
              <option value="filename">Name A-Z</option>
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
        <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-6 lg:grid-cols-8 xl:grid-cols-10 gap-8">
          {filteredIcons.map(icon => (
            <div key={icon.id} className="flex flex-col items-center justify-center p-6 relative group cursor-pointer">
              {/* Icon Display */}
              <div className="w-40 h-40 flex items-center justify-center mb-3 relative">
                {icon.thumbnailUrl ? (
                  <img 
                    src={icon.thumbnailUrl} 
                    alt={icon.originalName}
                    className="w-36 h-36 object-contain"
                    onError={(e) => {
                      console.error('Failed to load icon preview:', icon.thumbnailUrl);
                      e.currentTarget.style.display = 'none';
                      e.currentTarget.nextElementSibling.style.display = 'flex';
                    }}
                    onLoad={() => {
                      console.log('Icon preview loaded successfully:', icon.thumbnailUrl);
                    }}
                  />
                ) : null}
                <div className="w-36 h-36 bg-gray-200 rounded flex items-center justify-center" style={{ display: icon.thumbnailUrl ? 'none' : 'flex' }}>
                  <Zap className="h-20 w-20 text-gray-500" />
                </div>
                
                {/* Hover Action Buttons - Conditional based on user role */}
                <div className="absolute inset-0 bg-white bg-opacity-0 group-hover:bg-opacity-95 transition-all duration-200 flex items-center justify-center space-x-1 opacity-0 group-hover:opacity-100">
                  <button 
                    onClick={(e) => {
                      e.stopPropagation();
                      handleViewIcon(icon);
                    }}
                    className="bg-white text-gray-600 p-2 rounded-lg shadow-md hover:bg-gray-50 hover:text-gray-800 transition-colors"
                    title="View Icon"
                  >
                    <Eye className="h-4 w-4" />
                  </button>
                  <button 
                    onClick={(e) => {
                      e.stopPropagation();
                      handleDownloadIcon(icon);
                    }}
                    className="bg-blue-600 text-white p-2 rounded-lg shadow-md hover:bg-blue-700 transition-colors"
                    title="Download Icon"
                  >
                    <Download className="h-4 w-4" />
                  </button>
                  {/* Delete button - Only show for admin users */}
                  {user?.role === 'admin' && (
                    <button 
                      onClick={(e) => {
                        e.stopPropagation();
                        handleDeleteIcon(icon);
                      }}
                      className="bg-red-600 text-white p-2 rounded-lg shadow-md hover:bg-red-700 transition-colors"
                      title="Delete Icon"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  )}
                  <button 
                    onClick={(e) => {
                      e.stopPropagation();
                      handleToggleFavorite(icon);
                    }}
                    className="bg-white text-gray-600 p-2 rounded-lg shadow-md hover:bg-gray-50 hover:text-red-500 transition-colors"
                    title={favorites.includes(icon.id) ? "Remove from Favorites" : "Add to Favorites"}
                  >
                    <Heart className={`h-4 w-4 ${favorites.includes(icon.id) ? 'fill-current text-red-500' : ''}`} />
                  </button>
                </div>
              </div>
              
              {/* Icon Name */}
              <div className="text-center">
                <h3 className="text-base font-medium text-gray-900 truncate max-w-24">
                  {icon.originalName.replace(/\.(svg|png|jpg|jpeg|ico)$/i, '')}
                </h3>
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
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Icon</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Style</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Size</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Category</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Downloads</th>
                  <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">Actions</th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {filteredIcons.map(icon => (
                  <tr key={icon.id} className="hover:bg-gray-50">
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="flex items-center space-x-3">
                        <div className="flex-shrink-0 h-20 w-20 bg-white rounded-lg flex items-center justify-center border border-gray-200">
                          {icon.thumbnailUrl ? (
                            <img 
                              src={icon.thumbnailUrl} 
                              alt={icon.originalName}
                              className="max-w-full max-h-full object-contain"
                              onError={(e) => {
                                console.error('Failed to load icon preview in list view:', icon.thumbnailUrl);
                                e.currentTarget.style.display = 'none';
                                e.currentTarget.nextElementSibling.style.display = 'flex';
                              }}
                              onLoad={() => {
                                console.log('Icon preview loaded successfully in list view:', icon.thumbnailUrl);
                              }}
                            />
                          ) : null}
                          <div className="w-full h-full bg-gray-100 rounded-lg flex items-center justify-center" style={{ display: icon.thumbnailUrl ? 'none' : 'flex' }}>
                            <Zap className="h-10 w-10 text-gray-600" />
                          </div>
                        </div>
                        <div>
                          <div className="text-sm font-medium text-gray-900">{icon.originalName.replace('.svg', '')}</div>
                          <div className="text-sm text-gray-500">{icon.dimensions.width} × {icon.dimensions.height}</div>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${getStyleColor(icon.style)}`}>
                        {icon.style}
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                      {formatFileSize(icon.fileSize)}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                      {icon.category}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                      {icon.downloadCount}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                      <div className="flex items-center justify-end space-x-2">
                        <button 
                          onClick={() => handleViewIcon(icon)}
                          className="bg-gray-100 text-gray-600 p-2 rounded-lg hover:bg-gray-200 hover:text-gray-800 transition-colors"
                          title="View Icon"
                        >
                          <Eye className="h-4 w-4" />
                        </button>
                        <button 
                          onClick={() => handleDownloadIcon(icon)}
                          className="bg-blue-100 text-blue-600 p-2 rounded-lg hover:bg-blue-200 hover:text-blue-800 transition-colors"
                          title="Download Icon"
                        >
                          <Download className="h-4 w-4" />
                        </button>
                        {/* Delete button - Only show for admin users */}
                        {user?.role === 'admin' && (
                          <button 
                            onClick={() => handleDeleteIcon(icon)}
                            className="bg-red-100 text-red-600 p-2 rounded-lg hover:bg-red-200 hover:text-red-800 transition-colors"
                            title="Delete Icon"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        )}
                        <button 
                          onClick={() => handleToggleFavorite(icon)}
                          className={`p-2 rounded-lg transition-colors ${
                            favorites.includes(icon.id) 
                              ? "bg-red-100 text-red-600 hover:bg-red-200 hover:text-red-800" 
                              : "bg-gray-100 text-gray-600 hover:bg-gray-200 hover:text-gray-800"
                          }`}
                          title={favorites.includes(icon.id) ? "Remove from Favorites" : "Add to Favorites"}
                        >
                          <Heart className={`h-4 w-4 ${favorites.includes(icon.id) ? 'fill-current' : ''}`} />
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

      {filteredIcons.length === 0 && (
        <div className="text-center py-16">
          <div className="mx-auto w-24 h-24 bg-gray-100 rounded-full flex items-center justify-center mb-4">
            <Zap className="h-12 w-12 text-gray-400" />
          </div>
          <h3 className="text-lg font-medium text-gray-900 mb-2">No icons found</h3>
          <p className="text-sm text-gray-500 mb-4">
            {icons.length === 0 
              ? "No icons have been uploaded yet. Upload some icons to get started!"
              : "Try adjusting your search terms or filters to find what you're looking for."
            }
          </p>
          {icons.length === 0 && (
            <button
              onClick={() => window.location.href = '/upload'}
              className="inline-flex items-center px-4 py-2 bg-blue-600 text-white text-sm font-medium rounded-lg hover:bg-blue-700 transition-colors"
            >
              <Zap className="h-4 w-4 mr-2" />
              Upload Icons
            </button>
          )}
        </div>
      )}

      {/* Icon Preview Modal */}
      {selectedIcon && (
        <div className="fixed inset-0 bg-black bg-opacity-75 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl max-w-2xl w-full max-h-[90vh] overflow-hidden">
            <div className="flex items-center justify-between p-4 border-b border-gray-200">
              <h3 className="text-lg font-medium text-gray-900">{selectedIcon.originalName.replace('.svg', '')}</h3>
              <button
                onClick={() => {
                  setSelectedIcon(null);
                  setShowFullSize(false);
                }}
                className="text-gray-400 hover:text-gray-600"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            
            <div className="p-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {/* Icon Preview */}
                <div className="space-y-4">
                  <div className="bg-gray-50 rounded-xl p-8 flex items-center justify-center">
                    <div className={`bg-white rounded-xl flex items-center justify-center border border-gray-200 ${
                      showFullSize ? 'w-64 h-64' : 'w-24 h-24'
                    }`}>
                      {selectedIcon?.thumbnailUrl ? (
                        <img 
                          src={selectedIcon.thumbnailUrl} 
                          alt={selectedIcon.originalName}
                          className={`object-contain ${
                            showFullSize ? 'w-60 h-60' : 'max-w-full max-h-full'
                          }`}
                          onError={(e) => {
                            e.currentTarget.style.display = 'none';
                            e.currentTarget.nextElementSibling.style.display = 'flex';
                          }}
                        />
                      ) : null}
                      <div className={`bg-gray-200 rounded-xl flex items-center justify-center ${
                        showFullSize ? 'w-60 h-60' : 'w-full h-full'
                      }`} style={{ display: selectedIcon?.thumbnailUrl ? 'none' : 'flex' }}>
                        <Zap className={`text-gray-600 ${showFullSize ? 'h-32 w-32' : 'h-16 w-16'}`} />
                      </div>
                    </div>
                  </div>
                  
                  {/* Color Options */}
                  <div>
                    <h4 className="text-sm font-medium text-gray-700 mb-2">Color</h4>
                    <div className="flex space-x-2">
                      {selectedIcon.colors.map(color => (
                        <button
                          key={color}
                          onClick={() => setSelectedColor(color)}
                          className={`w-8 h-8 rounded-lg border-2 ${selectedColor === color ? 'border-blue-500' : 'border-gray-300'}`}
                          style={{ backgroundColor: color }}
                        />
                      ))}
                    </div>
                  </div>

                  {/* Format Options */}
                  <div>
                    <h4 className="text-sm font-medium text-gray-700 mb-2">Format</h4>
                    <div className="flex space-x-2">
                      {selectedIcon.formats.map(format => (
                        <button
                          key={format}
                          onClick={() => setSelectedFormat(format)}
                          className={`px-3 py-1 text-sm rounded-lg border ${
                            selectedFormat === format 
                              ? 'bg-blue-50 border-blue-300 text-blue-700' 
                              : 'bg-white border-gray-300 text-gray-700 hover:bg-gray-50'
                          }`}
                        >
                          {format}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Icon Details */}
                <div className="space-y-4">
                  <div>
                    <h4 className="text-sm font-medium text-gray-700 mb-2">Details</h4>
                    <div className="space-y-2 text-sm text-gray-600">
                      <div className="flex justify-between">
                        <span>Style:</span>
                        <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${getStyleColor(selectedIcon.style)}`}>
                          {selectedIcon.style}
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span>Size:</span>
                        <span>{formatFileSize(selectedIcon.fileSize)}</span>
                      </div>
                      <div className="flex justify-between">
                        <span>Dimensions:</span>
                        <span>{selectedIcon.dimensions.width} × {selectedIcon.dimensions.height}</span>
                      </div>
                      <div className="flex justify-between">
                        <span>Category:</span>
                        <span>{selectedIcon.category}</span>
                      </div>
                      <div className="flex justify-between">
                        <span>Downloads:</span>
                        <span>{selectedIcon.downloadCount}</span>
                      </div>
                    </div>
                  </div>
                  
                  <div>
                    <h4 className="text-sm font-medium text-gray-700 mb-2">Tags</h4>
                    <div className="flex flex-wrap gap-1">
                      {selectedIcon.tags.map(tag => (
                        <span key={tag} className="text-xs bg-blue-100 text-blue-800 px-2 py-1 rounded">
                          {tag}
                        </span>
                      ))}
                    </div>
                  </div>
                  
                  <div className="space-y-2 pt-4">
                    <button
                      onClick={showFullSize ? () => setShowFullSize(false) : handleViewFullSize}
                      className="w-full bg-gray-100 text-gray-700 py-2 px-4 rounded-lg hover:bg-gray-200 flex items-center justify-center space-x-2"
                    >
                      <Eye className="h-4 w-4" />
                      <span>{showFullSize ? 'Back to Normal Size' : 'View Full Size'}</span>
                    </button>
                    
                    <button
                      onClick={() => handleDownloadIcon(selectedIcon)}
                      className="w-full bg-blue-600 text-white py-2 px-4 rounded-lg hover:bg-blue-700 flex items-center justify-center space-x-2"
                    >
                      <Download className="h-4 w-4" />
                      <span>Download Icon</span>
                    </button>
                    
                    <button
                      onClick={() => handleDeleteIcon(selectedIcon)}
                      className="w-full bg-red-600 text-white py-2 px-4 rounded-lg hover:bg-red-700 flex items-center justify-center space-x-2"
                    >
                      <Trash2 className="h-4 w-4" />
                      <span>Delete Icon</span>
                    </button>
                    
                    <button
                      onClick={() => handleToggleFavorite(selectedIcon)}
                      className={`w-full py-2 px-4 rounded-lg flex items-center justify-center space-x-2 ${
                        favorites.includes(selectedIcon.id)
                          ? 'bg-red-100 text-red-700 hover:bg-red-200'
                          : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                      }`}
                    >
                      <Heart className={`h-4 w-4 ${favorites.includes(selectedIcon.id) ? 'fill-current' : ''}`} />
                      <span>{favorites.includes(selectedIcon.id) ? 'Remove from Favorites' : 'Add to Favorites'}</span>
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};