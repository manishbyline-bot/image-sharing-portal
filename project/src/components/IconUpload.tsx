import React, { useState, useCallback } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { api } from '../services/api';
import { 
  Upload as UploadIcon, 
  File, 
  Zap, 
  X, 
  Plus,
  Check,
  AlertCircle,
  Palette
} from 'lucide-react';

interface UploadIcon {
  id: string;
  file: File;
  name: string;
  size: number;
  type: string;
  preview?: string;
  tags: string[];
  category: string;
  subcategory?: string;
  description?: string;
  style: 'outline' | 'filled' | 'duotone' | 'color' | 'hand-drawn';
  status: 'pending' | 'uploading' | 'completed' | 'error';
  progress: number;
  isDuplicate?: boolean;
  duplicateOf?: string;
}

// Use the same categories as CategoryManager and Upload components
const mockHierarchicalCategories = [
  {
    id: '1',
    name: 'Marketing',
    imageCount: 45,
    children: [
      { id: '1-1', name: 'Social Media', imageCount: 23, fullPath: 'Marketing > Social Media' },
      { id: '1-2', name: 'Print Ads', imageCount: 12, fullPath: 'Marketing > Print Ads' },
      { id: '1-3', name: 'Email Campaigns', imageCount: 10, fullPath: 'Marketing > Email Campaigns' }
    ]
  },
  {
    id: '2',
    name: 'Corporate',
    imageCount: 67,
    children: [
      { id: '2-1', name: 'Team Photos', imageCount: 34, fullPath: 'Corporate > Team Photos' },
      { id: '2-2', name: 'Office Spaces', imageCount: 18, fullPath: 'Corporate > Office Spaces' },
      { id: '2-3', name: 'Events', imageCount: 15, fullPath: 'Corporate > Events' }
    ]
  },
  {
    id: '3',
    name: 'Projects',
    imageCount: 89,
    children: [
      { id: '3-1', name: 'Project Alpha', imageCount: 45, fullPath: 'Projects > Project Alpha' },
      { id: '3-2', name: 'Project Beta', imageCount: 32, fullPath: 'Projects > Project Beta' },
      { id: '3-3', name: 'Project Gamma', imageCount: 12, fullPath: 'Projects > Project Gamma' }
    ]
  },
  {
    id: '4',
    name: 'Education',
    imageCount: 34,
    children: [
      { id: '4-1', name: 'Training Materials', imageCount: 20, fullPath: 'Education > Training Materials' },
      { id: '4-2', name: 'Workshops', imageCount: 14, fullPath: 'Education > Workshops' }
    ]
  },
  {
    id: '5',
    name: 'Diversity & Inclusion',
    imageCount: 56,
    children: [
      { id: '5-1', name: 'Ethnicities', imageCount: 28, fullPath: 'Diversity & Inclusion > Ethnicities' },
      { id: '5-2', name: 'Age Groups', imageCount: 18, fullPath: 'Diversity & Inclusion > Age Groups' },
      { id: '5-3', name: 'Accessibility', imageCount: 10, fullPath: 'Diversity & Inclusion > Accessibility' }
    ]
  }
];

const getAllCategoryOptions = () => {
  const options: { value: string; label: string }[] = [];
  
  mockHierarchicalCategories.forEach(parent => {
    // Add parent category
    options.push({ value: parent.name, label: parent.name });
    
    // Add child categories
    parent.children.forEach(child => {
      options.push({ value: child.fullPath, label: child.fullPath });
    });
  });
  
  return options;
};

const iconCategories = getAllCategoryOptions().map(cat => cat.value);

const iconStyles = [
  'outline',
  'filled', 
  'duotone',
  'color',
  'hand-drawn'
];

// Default tags available for selection
const defaultTags = [
  'ui', 'interface', 'navigation', 'menu', 'button', 'icon', 'symbol',
  'arrow', 'chevron', 'close', 'delete', 'edit', 'settings', 'gear',
  'user', 'profile', 'account', 'login', 'logout', 'security', 'lock',
  'home', 'house', 'dashboard', 'overview', 'main', 'start',
  'search', 'find', 'magnify', 'filter', 'sort', 'view',
  'email', 'mail', 'message', 'chat', 'communication', 'phone',
  'shopping', 'cart', 'buy', 'purchase', 'ecommerce', 'store',
  'calendar', 'date', 'time', 'clock', 'schedule', 'event',
  'social', 'share', 'like', 'heart', 'favorite', 'bookmark',
  'business', 'office', 'work', 'corporate', 'professional',
  'technology', 'computer', 'mobile', 'device', 'digital',
  'health', 'medical', 'hospital', 'doctor', 'care',
  'education', 'school', 'learn', 'book', 'study', 'knowledge'
];

const supportedTypes = [
  'image/svg+xml',
  'image/png',
  'image/jpeg',
  'application/pdf'
];

export const IconUpload: React.FC = () => {
  const { user } = useAuth();
  const [icons, setIcons] = useState<UploadIcon[]>([]);
  const [dragActive, setDragActive] = useState(false);
  const [currentTag, setCurrentTag] = useState('');
  const [selectedDefaultTags, setSelectedDefaultTags] = useState<{[key: string]: string[]}>({});
  const [showSuccessMessage, setShowSuccessMessage] = useState(false);
  const [successMessage, setSuccessMessage] = useState('');
  const [overallProgress, setOverallProgress] = useState(0);
  const [isUploading, setIsUploading] = useState(false);

  const getSubcategories = (parentCategory: string) => {
    const parent = mockHierarchicalCategories.find(cat => cat.name === parentCategory);
    return parent ? parent.children : [];
  };

  const handleDrag = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === "dragenter" || e.type === "dragover") {
      setDragActive(true);
    } else if (e.type === "dragleave") {
      setDragActive(false);
    }
  }, []);

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);

    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      handleFiles(Array.from(e.dataTransfer.files));
    }
  }, []);

  const handleFiles = (fileList: File[]) => {
    const newIcons: UploadIcon[] = fileList
      .filter(file => supportedTypes.includes(file.type))
      .map(file => ({
        id: Math.random().toString(36).substr(2, 9),
        file,
        name: file.name,
        size: file.size,
        type: file.type || 'application/octet-stream',
        tags: [],
        category: getAllCategoryOptions()[0].value,
        subcategory: '',
        description: '',
        style: 'outline' as const,
        status: 'pending' as const,
        progress: 0,
        preview: file.type.startsWith('image/') ? URL.createObjectURL(file) : undefined,
        isDuplicate: checkForDuplicate(file),
        duplicateOf: findDuplicateId(file)
      }));

    setIcons(prev => [...prev, ...newIcons]);
  };

  const removeIcon = (id: string) => {
    setIcons(prev => prev.filter(icon => icon.id !== id));
  };

  const updateIcon = (id: string, updates: Partial<UploadIcon>) => {
    setIcons(prev => prev.map(icon => 
      icon.id === id ? { ...icon, ...updates } : icon
    ));
  };

  const handleDefaultTagToggle = (iconId: string, tag: string) => {
    const currentTags = selectedDefaultTags[iconId] || [];
    const isSelected = currentTags.includes(tag);
    
    const newTags = isSelected 
      ? currentTags.filter(t => t !== tag)
      : [...currentTags, tag];
    
    setSelectedDefaultTags(prev => ({ ...prev, [iconId]: newTags }));
    
    // Update icon tags
    const icon = icons.find(i => i.id === iconId);
    if (icon) {
      const customTags = icon.tags.filter(t => !defaultTags.includes(t));
      updateIcon(iconId, { tags: [...customTags, ...newTags] });
    }
  };

  const addTag = (iconId: string, tag: string) => {
    if (tag.trim()) {
      const icon = icons.find(i => i.id === iconId);
      const defaultTagsForIcon = selectedDefaultTags[iconId] || [];
      updateIcon(iconId, {
        tags: [...defaultTagsForIcon, ...icon?.tags.filter(t => !defaultTags.includes(t)) || [], tag.trim()]
      });
    }
  };

  const removeTag = (iconId: string, tagToRemove: string) => {
    const icon = icons.find(i => i.id === iconId);
    if (icon) {
      if (defaultTags.includes(tagToRemove)) {
        // Remove from default tags selection
        const currentDefaultTags = selectedDefaultTags[iconId] || [];
        setSelectedDefaultTags(prev => ({
          ...prev,
          [iconId]: currentDefaultTags.filter(t => t !== tagToRemove)
        }));
      }
      
      updateIcon(iconId, {
        tags: icon.tags.filter(tag => tag !== tagToRemove)
      });
    }
  };

  const uploadIcons = async () => {
    const pendingIcons = icons.filter(icon => icon.status === 'pending');
    if (pendingIcons.length === 0) return;

    setIsUploading(true);
    setOverallProgress(0);
    setShowSuccessMessage(false);

    let completedCount = 0;
    let successCount = 0;

    for (const icon of pendingIcons) {
      updateIcon(icon.id, { status: 'uploading', progress: 0 });
      
      try {
        // Create FormData for the icon
        const formData = new FormData();
        formData.append('icons', icon.file);
        formData.append(`name_icons`, icon.name);
        formData.append(`description_icons`, icon.description || '');
        formData.append(`style_icons`, icon.style);
        formData.append(`tags_icons`, JSON.stringify(icon.tags));

        // Create XMLHttpRequest for progress tracking
        const xhr = new XMLHttpRequest();
        
        // Track upload progress
        xhr.upload.addEventListener('progress', (event) => {
          if (event.lengthComputable) {
            const progress = Math.round((event.loaded / event.total) * 100);
            updateIcon(icon.id, { progress });
            
            // Update overall progress
            const currentProgress = (completedCount * 100 + progress) / pendingIcons.length;
            setOverallProgress(Math.round(currentProgress));
          }
        });

        // Handle completion
        xhr.addEventListener('load', () => {
          completedCount++;
          
          if (xhr.status === 200) {
            updateIcon(icon.id, { status: 'completed', progress: 100 });
            successCount++;
          } else {
            updateIcon(icon.id, { status: 'error', progress: 0 });
          }

          // Update overall progress
          const currentProgress = (completedCount * 100) / pendingIcons.length;
          setOverallProgress(Math.round(currentProgress));

          // Check if all uploads are complete
          if (completedCount === pendingIcons.length) {
            setIsUploading(false);
            
            if (successCount > 0) {
              setSuccessMessage(`Successfully uploaded ${successCount} of ${pendingIcons.length} icon(s)!`);
              setShowSuccessMessage(true);
              
              // Hide success message after 5 seconds
              setTimeout(() => {
                setShowSuccessMessage(false);
              }, 5000);
            }
          }
        });

        // Handle errors
        xhr.addEventListener('error', () => {
          completedCount++;
          updateIcon(icon.id, { status: 'error', progress: 0 });
          
          // Update overall progress
          const currentProgress = (completedCount * 100) / pendingIcons.length;
          setOverallProgress(Math.round(currentProgress));

          // Check if all uploads are complete
          if (completedCount === pendingIcons.length) {
            setIsUploading(false);
            
            if (successCount > 0) {
              setSuccessMessage(`Successfully uploaded ${successCount} of ${pendingIcons.length} icon(s)!`);
              setShowSuccessMessage(true);
              
              // Hide success message after 5 seconds
              setTimeout(() => {
                setShowSuccessMessage(false);
              }, 5000);
            }
          }
        });

        // Send request using the API service base URL
        const apiBaseUrl = import.meta.env.VITE_API_URL || 'http://localhost:3001/api';
        xhr.open('POST', `${apiBaseUrl}/icons/upload`);
        
        // Add authorization header
        const token = localStorage.getItem('token');
        if (token) {
          xhr.setRequestHeader('Authorization', `Bearer ${token}`);
        }
        
        xhr.send(formData);

      } catch (error) {
        console.error('Error uploading icon:', error);
        completedCount++;
        updateIcon(icon.id, { status: 'error', progress: 0 });
        
        // Update overall progress
        const currentProgress = (completedCount * 100) / pendingIcons.length;
        setOverallProgress(Math.round(currentProgress));

        // Check if all uploads are complete
        if (completedCount === pendingIcons.length) {
          setIsUploading(false);
          
          if (successCount > 0) {
            setSuccessMessage(`Successfully uploaded ${successCount} of ${pendingIcons.length} icon(s)!`);
            setShowSuccessMessage(true);
            
            // Hide success message after 5 seconds
            setTimeout(() => {
              setShowSuccessMessage(false);
            }, 5000);
          }
        }
      }
    }
  };

  const formatFileSize = (bytes: number) => {
    const sizes = ['B', 'KB', 'MB', 'GB'];
    if (bytes === 0) return '0 B';
    const i = Math.floor(Math.log(bytes) / Math.log(1024));
    return Math.round(bytes / Math.pow(1024, i) * 100) / 100 + ' ' + sizes[i];
  };

  const getFileIcon = (type: string) => {
    if (type === 'image/svg+xml') return <Zap className="h-5 w-5" />;
    return <File className="h-5 w-5" />;
  };

  const canUpload = user?.role === 'admin' || user?.role === 'contributor';

  const checkForDuplicate = (file: File): boolean => {
    return icons.some(existingIcon => 
      existingIcon.name === file.name && existingIcon.size === file.size
    );
  };

  const findDuplicateId = (file: File): string | undefined => {
    const duplicate = icons.find(existingIcon => 
      existingIcon.name === file.name && existingIcon.size === file.size
    );
    return duplicate?.id;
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

  if (!canUpload) {
    return (
      <div className="text-center py-12">
        <AlertCircle className="mx-auto h-12 w-12 text-red-400" />
        <h3 className="mt-2 text-sm font-medium text-gray-900">Access Denied</h3>
        <p className="mt-1 text-sm text-gray-500">
          You don't have permission to upload icons
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Upload Icons</h1>
        <p className="text-gray-600">Add new icons to the library</p>
      </div>

      {/* Upload Area */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
        <div
          className={`relative border-2 border-dashed rounded-xl p-8 text-center transition-colors ${
            dragActive 
              ? 'border-blue-500 bg-blue-50' 
              : 'border-gray-300 hover:border-gray-400'
          }`}
          onDragEnter={handleDrag}
          onDragLeave={handleDrag}
          onDragOver={handleDrag}
          onDrop={handleDrop}
        >
          <input
            type="file"
            multiple
            accept={supportedTypes.join(',')}
            onChange={(e) => e.target.files && handleFiles(Array.from(e.target.files))}
            className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
          />
          
          <div className="space-y-4">
            <div className="bg-gradient-to-r from-purple-600 to-blue-600 p-3 rounded-2xl w-16 h-16 mx-auto">
              <Zap className="h-10 w-10 text-white" />
            </div>
            <div>
              <h3 className="text-lg font-medium text-gray-900">
                {dragActive ? 'Drop icons here' : 'Upload your icons'}
              </h3>
              <p className="text-gray-500">
                Drag and drop icon files here, or click to select files
              </p>
            </div>
            <div className="text-sm text-gray-500">
              <p>Supported formats:</p>
              <p>SVG, PNG, JPG, PDF</p>
              <p>Maximum file size: 10MB</p>
            </div>
          </div>
        </div>
      </div>

      {/* Icon List */}
      {icons.length > 0 && (
        <div className="bg-white rounded-xl shadow-sm border border-gray-200">
          <div className="px-6 py-4 border-b border-gray-200 flex items-center justify-between">
            <h3 className="text-lg font-medium text-gray-900">
              Icons to Upload ({icons.length})
            </h3>
            <button
              onClick={uploadIcons}
              disabled={isUploading || icons.every(i => i.status === 'completed')}
              className="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
            >
              {isUploading ? 'Uploading...' : 'Upload All'}
            </button>
          </div>

          {/* Overall Progress Bar */}
          {isUploading && (
            <div className="px-6 py-4 bg-blue-50 border-b border-blue-200">
              <div className="flex items-center justify-between mb-2">
                <span className="text-sm font-medium text-blue-900">Uploading Icons</span>
                <span className="text-sm font-bold text-blue-900">{overallProgress}%</span>
              </div>
              <div className="w-full bg-blue-200 rounded-full h-3">
                <div 
                  className="bg-gradient-to-r from-blue-500 to-blue-600 h-3 rounded-full transition-all duration-300 ease-out"
                  style={{ width: `${overallProgress}%` }}
                ></div>
              </div>
              <div className="flex justify-between text-xs text-blue-700 mt-1">
                <span>{icons.filter(i => i.status === 'completed').length} completed</span>
                <span>{icons.filter(i => i.status === 'uploading').length} uploading</span>
                <span>{icons.filter(i => i.status === 'error').length} failed</span>
              </div>
            </div>
          )}

          {/* Success Message */}
          {showSuccessMessage && (
            <div className="px-6 py-4 bg-green-50 border-b border-green-200">
              <div className="flex items-center">
                <div className="flex-shrink-0">
                  <svg className="h-5 w-5 text-green-400" viewBox="0 0 20 20" fill="currentColor">
                    <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                  </svg>
                </div>
                <div className="ml-3">
                  <p className="text-sm font-medium text-green-800">{successMessage}</p>
                </div>
              </div>
            </div>
          )}

          <div className="divide-y divide-gray-200">
            {icons.map(icon => (
              <div key={icon.id} className="p-6">
                <div className="flex items-start space-x-4">
                  {/* Icon Preview */}
                  <div className="flex-shrink-0">
                    {icon.preview ? (
                      <div className="h-16 w-16 bg-gray-50 rounded-lg flex items-center justify-center p-2">
                        {icon.type === 'image/svg+xml' ? (
                          <Zap className="h-8 w-8 text-gray-600" />
                        ) : (
                          <img src={icon.preview} alt={icon.name} className="h-12 w-12 object-contain" />
                        )}
                      </div>
                    ) : (
                      <div className="h-16 w-16 bg-gray-100 rounded-lg flex items-center justify-center text-gray-400">
                        {getFileIcon(icon.type)}
                      </div>
                    )}
                  </div>

                  {/* Icon Details */}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between">
                      <div>
                        <h4 className="text-sm font-medium text-gray-900 truncate">{icon.name}</h4>
                        <div className="flex items-center space-x-2">
                          <p className="text-sm text-gray-500">{formatFileSize(icon.size)}</p>
                          {icon.isDuplicate && (
                            <span className="text-xs bg-yellow-100 text-yellow-800 px-2 py-1 rounded-full">
                              Possible Duplicate
                            </span>
                          )}
                        </div>
                      </div>
                      
                      <div className="flex items-center space-x-2">
                        {icon.status === 'completed' && (
                          <Check className="h-5 w-5 text-green-500" />
                        )}
                        <button
                          onClick={() => removeIcon(icon.id)}
                          className="text-gray-400 hover:text-gray-600"
                        >
                          <X className="h-5 w-5" />
                        </button>
                      </div>
                    </div>

                    {/* Progress Bar */}
                    {icon.status === 'uploading' && (
                      <div className="mt-2">
                        <div className="flex items-center justify-between mb-1">
                          <span className="text-xs font-medium text-blue-600">Uploading...</span>
                          <span className="text-xs font-bold text-blue-600">{icon.progress}%</span>
                        </div>
                        <div className="bg-gray-200 rounded-full h-2">
                          <div 
                            className="bg-gradient-to-r from-blue-500 to-blue-600 h-2 rounded-full transition-all duration-300"
                            style={{ width: `${icon.progress}%` }}
                          />
                        </div>
                        <p className="text-xs text-gray-500 mt-1">{formatFileSize(icon.file.size * icon.progress / 100)} of {formatFileSize(icon.file.size)} uploaded</p>
                      </div>
                    )}

                    {/* Form Fields */}
                    <div className="mt-4 space-y-4">
                      {/* Category and Subcategory */}
                      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                        <div>
                          <label className="block text-sm font-medium text-gray-700 mb-1">
                            Category
                          </label>
                          <select
                            value={icon.category}
                            onChange={(e) => {
                              updateIcon(icon.id, { category: e.target.value, subcategory: '' });
                            }}
                            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                            disabled={icon.status === 'uploading' || icon.status === 'completed'}
                          >
                            {mockHierarchicalCategories.map(category => (
                              <option key={category.name} value={category.name}>{category.name}</option>
                            ))}
                          </select>
                        </div>

                        <div>
                          <label className="block text-sm font-medium text-gray-700 mb-1">
                            Subcategory (Optional)
                          </label>
                          <select
                            value={icon.subcategory}
                            onChange={(e) => updateIcon(icon.id, { subcategory: e.target.value })}
                            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                            disabled={icon.status === 'uploading' || icon.status === 'completed' || !icon.category}
                          >
                            <option value="">Select subcategory</option>
                            {getSubcategories(icon.category).map(sub => (
                              <option key={sub.name} value={sub.name}>{sub.name}</option>
                            ))}
                          </select>
                        </div>
                      </div>

                      {/* Description */}
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">
                          Description
                        </label>
                        <textarea
                          value={icon.description}
                          onChange={(e) => updateIcon(icon.id, { description: e.target.value })}
                          placeholder="Enter a description for this icon..."
                          className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                          rows={3}
                          disabled={icon.status === 'uploading' || icon.status === 'completed'}
                        />
                      </div>

                      {/* Style Selection */}
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">
                          Style
                        </label>
                        <select
                          value={icon.style}
                          onChange={(e) => updateIcon(icon.id, { style: e.target.value as any })}
                          className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                          disabled={icon.status === 'uploading' || icon.status === 'completed'}
                        >
                          {iconStyles.map(style => (
                            <option key={style} value={style}>
                              {style.charAt(0).toUpperCase() + style.slice(1)}
                            </option>
                          ))}
                        </select>
                      </div>

                      {/* Default Tags */}
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">
                          Select Tags
                        </label>
                        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-2 mb-3">
                          {defaultTags.map(tag => (
                            <button
                              key={tag}
                              type="button"
                              onClick={() => handleDefaultTagToggle(icon.id, tag)}
                              disabled={icon.status === 'uploading' || icon.status === 'completed'}
                              className={`px-3 py-1 text-xs rounded-full border transition-colors ${
                                (selectedDefaultTags[icon.id] || []).includes(tag)
                                  ? 'bg-blue-100 border-blue-300 text-blue-700'
                                  : 'bg-white border-gray-300 text-gray-700 hover:bg-gray-50'
                              }`}
                            >
                              {tag}
                            </button>
                          ))}
                        </div>
                        
                        {/* Custom Tag Input */}
                        <div>
                          <label className="block text-xs text-gray-500 mb-1">
                            Add Custom Tags
                          </label>
                          <div className="flex">
                            <input
                              type="text"
                              value={currentTag}
                              onChange={(e) => setCurrentTag(e.target.value)}
                              onKeyPress={(e) => {
                                if (e.key === 'Enter') {
                                  e.preventDefault();
                                  addTag(icon.id, currentTag);
                                  setCurrentTag('');
                                }
                              }}
                              placeholder="Enter custom tag and press Enter"
                              className="flex-1 px-3 py-2 border border-gray-300 rounded-l-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent text-sm"
                              disabled={icon.status === 'uploading' || icon.status === 'completed'}
                            />
                            <button
                              onClick={() => {
                                addTag(icon.id, currentTag);
                                setCurrentTag('');
                              }}
                              disabled={!currentTag.trim() || icon.status === 'uploading' || icon.status === 'completed'}
                              className="px-3 py-2 bg-gray-100 border border-l-0 border-gray-300 rounded-r-lg hover:bg-gray-200 disabled:opacity-50"
                            >
                              <Plus className="h-4 w-4" />
                            </button>
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* All Tags Display */}
                    {icon.tags.length > 0 && (
                      <div className="mt-4">
                        <label className="block text-sm font-medium text-gray-700 mb-2">
                          Selected Tags
                        </label>
                        <div className="flex flex-wrap gap-2">
                          {icon.tags.map(tag => (
                            <span
                              key={tag}
                              className={`inline-flex items-center px-2 py-1 text-xs rounded-full ${
                                defaultTags.includes(tag)
                                  ? 'bg-blue-100 text-blue-800'
                                  : 'bg-gray-100 text-gray-800'
                              }`}
                            >
                              {tag}
                              <button
                                onClick={() => removeTag(icon.id, tag)}
                                className="ml-1 hover:text-red-600"
                                disabled={icon.status === 'uploading' || icon.status === 'completed'}
                              >
                                <X className="h-3 w-3" />
                              </button>
                            </span>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* Icon Summary */}
                    <div className="mt-4 p-3 bg-gray-50 rounded-lg">
                      <div className="grid grid-cols-2 gap-4 text-sm">
                        <div>
                          <span className="text-gray-500">Category:</span>
                          <span className="ml-2 font-medium">
                            {icon.category}
                            {icon.subcategory && ` > ${icon.subcategory}`}
                          </span>
                        </div>
                        <div>
                          <span className="text-gray-500">Style:</span>
                          <span className="ml-2 font-medium capitalize">{icon.style}</span>
                        </div>
                        <div>
                          <span className="text-gray-500">Tags:</span>
                          <span className="ml-2 font-medium">{icon.tags.length}</span>
                        </div>
                        <div>
                          <span className="text-gray-500">Description:</span>
                          <span className="ml-2 font-medium">
                            {icon.description ? 'Added' : 'None'}
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Storage Info */}
      <div className="bg-purple-50 border border-purple-200 rounded-xl p-6">
        <div className="flex items-start space-x-3">
          <Zap className="h-5 w-5 text-purple-600 mt-0.5" />
          <div>
            <h3 className="text-sm font-medium text-purple-900">Icon Storage Information</h3>
            <p className="text-sm text-purple-700 mt-1">
              Icons are stored with multiple format variations and color options. 
              Use descriptive tags and select the appropriate style to help team members find icons easily.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};