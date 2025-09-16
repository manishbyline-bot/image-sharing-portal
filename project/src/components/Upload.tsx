import React, { useState, useCallback, useEffect } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { api } from '../services/api';
import { 
  Upload as UploadIcon, 
  File, 
  Image as ImageIcon, 
  X, 
  Plus,
  Check,
  AlertCircle,
  FileType,
  HardDrive
} from 'lucide-react';

interface Category {
  id: string;
  name: string;
  description?: string;
  parentId?: string;
  level: number;
  path: string[];
  imageCount: number;
  isActive: boolean;
  createdAt: string;
  createdBy: string;
  children?: Category[];
}

interface UploadFile {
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
  status: 'pending' | 'uploading' | 'completed' | 'error';
  progress: number;
  sourceFile?: File;
  hasSourceFile?: boolean;
  isDuplicate?: boolean;
  duplicateOf?: string;
}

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

const getAllCategoryOptions = (categories: Category[]) => {
  const options: { value: string; label: string }[] = [];
  
  // Handle undefined or empty categories array
  if (!categories || !Array.isArray(categories)) {
    return options;
  }
  
  categories.forEach(parent => {
    // Add parent category
    options.push({ value: parent.name, label: parent.name });
    
    // Add child categories
    if (parent.children) {
      parent.children.forEach(child => {
        options.push({ value: child.path.join(' > '), label: child.path.join(' > ') });
      });
    }
  });
  
  return options;
};

// Default tags available for selection
const defaultTags = [
  'team', 'meeting', 'office', 'collaboration', 'workspace', 'modern', 'clean',
  'product', 'banner', 'hero', 'marketing', 'branding', 'logo', 'identity',
  'illustration', 'vector', 'concept', 'design', 'creative', 'professional',
  'business', 'corporate', 'presentation', 'social media', 'web', 'mobile',
  'technology', 'innovation', 'success', 'growth', 'strategy', 'leadership',
  'diversity', 'inclusion', 'education', 'training', 'workshop', 'learning'
];

const supportedTypes = [
  'image/jpeg', 'image/png', 'image/gif', 'image/svg+xml', 'image/tiff',
  'application/postscript', // EPS
  'application/pdf',
  'application/x-photoshop', // PSD
  'application/illustrator', // AI
  'application/x-indesign' // INDD
];

export const Upload: React.FC = () => {
  const { user } = useAuth();
  const [files, setFiles] = useState<UploadFile[]>([]);
  const [dragActive, setDragActive] = useState(false);
  const [currentTag, setCurrentTag] = useState('');
  const [selectedDefaultTags, setSelectedDefaultTags] = useState<{[key: string]: string[]}>({});
  const [sourceFiles, setSourceFiles] = useState<{[key: string]: File}>({});
  const [showSuccessMessage, setShowSuccessMessage] = useState(false);
  const [successMessage, setSuccessMessage] = useState('');
  const [categories, setCategories] = useState<Category[]>([]);
  const [loadingCategories, setLoadingCategories] = useState(true);

  // Load categories from API
  const loadCategories = async () => {
    try {
      setLoadingCategories(true);
      const response = await api.getCategories();
      if (response && Array.isArray(response)) {
        const transformedCategories = response.map(transformApiCategory);
        setCategories(transformedCategories);
      }
    } catch (error) {
      console.error('Failed to load categories:', error);
    } finally {
      setLoadingCategories(false);
    }
  };

  // Load categories on component mount
  useEffect(() => {
    loadCategories();
  }, []);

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

  const getSubcategories = (parentCategory: string) => {
    const parent = categories.find(cat => cat.name === parentCategory);
    return parent ? parent.children || [] : [];
  };

  const checkForDuplicate = (file: File): boolean => {
    // Simple duplicate check based on filename and size
    // In a real app, you might use file hash or more sophisticated comparison
    return files.some(existingFile => 
      existingFile.name === file.name && existingFile.size === file.size
    );
  };

  const findDuplicateId = (file: File): string | undefined => {
    const duplicate = files.find(existingFile => 
      existingFile.name === file.name && existingFile.size === file.size
    );
    return duplicate?.id;
  };

  const handleFiles = (fileList: File[]) => {
    const newFiles: UploadFile[] = fileList
      .filter(file => supportedTypes.includes(file.type) || file.name.match(/\.(eps|psd|ai|indd|raw)$/i))
      .map(file => ({
        id: Math.random().toString(36).substr(2, 9),
        file,
        name: file.name,
        size: file.size,
        type: file.type || 'application/octet-stream',
        tags: [],
        category: getAllCategoryOptions(categories)[0]?.value || '',
        subcategory: '',
        description: '',
        status: 'pending' as const,
        progress: 0,
        hasSourceFile: false,
        preview: file.type.startsWith('image/') ? URL.createObjectURL(file) : undefined,
        isDuplicate: checkForDuplicate(file),
        duplicateOf: findDuplicateId(file)
      }));

    setFiles(prev => [...prev, ...newFiles]);
  };

  const removeFile = (id: string) => {
    setFiles(prev => prev.filter(file => file.id !== id));
  };

  const updateFile = (id: string, updates: Partial<UploadFile>) => {
    setFiles(prev => prev.map(file => 
      file.id === id ? { ...file, ...updates } : file
    ));
  };

  const handleSourceFileUpload = (fileId: string, sourceFile: File) => {
    setSourceFiles(prev => ({ ...prev, [fileId]: sourceFile }));
    updateFile(fileId, { hasSourceFile: true });
  };

  const removeSourceFile = (fileId: string) => {
    setSourceFiles(prev => {
      const newFiles = { ...prev };
      delete newFiles[fileId];
      return newFiles;
    });
    updateFile(fileId, { hasSourceFile: false });
  };

  const handleDefaultTagToggle = (fileId: string, tag: string) => {
    const currentTags = selectedDefaultTags[fileId] || [];
    const isSelected = currentTags.includes(tag);
    
    const newTags = isSelected 
      ? currentTags.filter(t => t !== tag)
      : [...currentTags, tag];
    
    setSelectedDefaultTags(prev => ({ ...prev, [fileId]: newTags }));
    
    // Update file tags
    const file = files.find(f => f.id === fileId);
    if (file) {
      const customTags = file.tags.filter(t => !defaultTags.includes(t));
      updateFile(fileId, { tags: [...customTags, ...newTags] });
    }
  };

  const addTag = (fileId: string, tag: string) => {
    if (tag.trim()) {
      const file = files.find(f => f.id === fileId);
      const defaultTagsForFile = selectedDefaultTags[fileId] || [];
      updateFile(fileId, {
        tags: [...defaultTagsForFile, ...file?.tags.filter(t => !defaultTags.includes(t)) || [], tag.trim()]
      });
    }
  };

  const removeTag = (fileId: string, tagToRemove: string) => {
    const file = files.find(f => f.id === fileId);
    if (file) {
      if (defaultTags.includes(tagToRemove)) {
        // Remove from default tags selection
        const currentDefaultTags = selectedDefaultTags[fileId] || [];
        setSelectedDefaultTags(prev => ({
          ...prev,
          [fileId]: currentDefaultTags.filter(t => t !== tagToRemove)
        }));
      }
      
      const updatedTags = file.tags.filter(tag => tag !== tagToRemove);
      updateFile(fileId, { tags: updatedTags });
    }
  };

  const uploadFiles = async () => {
    const pendingFiles = files.filter(f => f.status === 'pending');
    let completedCount = 0;
    let errorCount = 0;

    for (const file of pendingFiles) {
      try {
        updateFile(file.id, { status: 'uploading', progress: 0 });
        
        // Create FormData for file upload
        const formData = new FormData();
        formData.append('images', file.file);
        formData.append('tags', JSON.stringify(file.tags));
        formData.append('description', file.description || '');
        
        // Find category ID from category name
        let categoryId = null;
        if (file.category) {
          // Find the category by name in the categories array
          const selectedCategory = categories.find(cat => cat.name === file.category);
          if (selectedCategory) {
            categoryId = selectedCategory.id;
          } else if (file.subcategory) {
            // If it's a subcategory, find the parent category first
            const parentCategory = categories.find(cat => 
              cat.children && cat.children.some(child => child.name === file.subcategory)
            );
            if (parentCategory) {
              const subcategory = parentCategory.children?.find(child => child.name === file.subcategory);
              if (subcategory) {
                categoryId = subcategory.id;
              }
            }
          }
        }
        
        if (categoryId) {
          formData.append('categoryId', categoryId);
        }
        
        console.log('Uploading file:', file.name, 'with tags:', file.tags);
        
        // Use XMLHttpRequest for progress tracking
        const uploadPromise = new Promise((resolve, reject) => {
          const xhr = new XMLHttpRequest();
          
          // Track upload progress
          xhr.upload.addEventListener('progress', (event) => {
            if (event.lengthComputable) {
              const progress = Math.round((event.loaded / event.total) * 100);
              updateFile(file.id, { progress });
            }
          });
          
          xhr.addEventListener('load', () => {
            if (xhr.status >= 200 && xhr.status < 300) {
              try {
                const result = JSON.parse(xhr.responseText);
                updateFile(file.id, { status: 'completed', progress: 100 });
                completedCount++;
                resolve(result);
              } catch (error) {
                reject(new Error('Invalid response format'));
              }
            } else {
              reject(new Error(`Upload failed: ${xhr.status} ${xhr.statusText}`));
            }
          });
          
          xhr.addEventListener('error', () => {
            reject(new Error('Network error during upload'));
          });
          
          xhr.addEventListener('abort', () => {
            reject(new Error('Upload cancelled'));
          });
          
          // Start the upload
          xhr.open('POST', 'http://localhost:3001/api/images/upload');
          xhr.setRequestHeader('Authorization', `Bearer ${localStorage.getItem('token')}`);
          xhr.send(formData);
        });
        
        await uploadPromise;
        console.log('Upload successful for:', file.name);
        
      } catch (error) {
        console.error('Upload failed for file:', file.name, error);
        updateFile(file.id, { status: 'error', progress: 0 });
        errorCount++;
      }
    }
    
    // Show completion message
    const totalFiles = pendingFiles.length;
    const successPercentage = totalFiles > 0 ? Math.round((completedCount / totalFiles) * 100) : 0;
    
    if (completedCount > 0 && errorCount === 0) {
      setSuccessMessage(`✅ Uploaded successfully! ${completedCount} file(s) uploaded (${successPercentage}% complete).`);
      setShowSuccessMessage(true);
      setTimeout(() => setShowSuccessMessage(false), 5000);
    } else if (completedCount > 0 && errorCount > 0) {
      setSuccessMessage(`⚠️ Upload completed with issues. ${completedCount} file(s) uploaded successfully (${successPercentage}% success), ${errorCount} file(s) failed.`);
      setShowSuccessMessage(true);
      setTimeout(() => setShowSuccessMessage(false), 5000);
    } else if (errorCount > 0) {
      setSuccessMessage(`❌ Upload failed. ${errorCount} file(s) failed to upload (0% success).`);
      setShowSuccessMessage(true);
      setTimeout(() => setShowSuccessMessage(false), 5000);
    }
  };

  const formatFileSize = (bytes: number) => {
    const sizes = ['B', 'KB', 'MB', 'GB'];
    if (bytes === 0) return '0 B';
    const i = Math.floor(Math.log(bytes) / Math.log(1024));
    return Math.round(bytes / Math.pow(1024, i) * 100) / 100 + ' ' + sizes[i];
  };

  const getFileIcon = (type: string, name: string) => {
    if (type.startsWith('image/')) return <ImageIcon className="h-5 w-5" />;
    if (name.match(/\.(psd|ai|indd)$/i)) return <FileType className="h-5 w-5" />;
    return <File className="h-5 w-5" />;
  };

  const canUpload = user?.role === 'admin' || user?.role === 'contributor';

  if (!canUpload) {
    return (
      <div className="text-center py-12">
        <AlertCircle className="mx-auto h-12 w-12 text-red-400" />
        <h3 className="mt-2 text-sm font-medium text-gray-900">Access Denied</h3>
        <p className="mt-1 text-sm text-gray-500">
          You don't have permission to upload files
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Success Message Toast */}
      {showSuccessMessage && (
        <div 
          className="fixed top-4 right-4 z-50 bg-green-500 text-white px-6 py-3 rounded-lg shadow-lg flex items-center space-x-2 transition-all duration-300 ease-in-out transform"
          style={{
            animation: 'slideInRight 0.3s ease-out'
          }}
        >
          <Check className="h-5 w-5" />
          <span className="font-medium">{successMessage}</span>
          <button
            onClick={() => setShowSuccessMessage(false)}
            className="ml-2 text-green-200 hover:text-white transition-colors"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Upload Images</h1>
        <p className="text-gray-600">Add new images and design files to the library</p>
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
            <div className="bg-gradient-to-r from-blue-600 to-purple-600 p-3 rounded-2xl w-16 h-16 mx-auto">
              <UploadIcon className="h-10 w-10 text-white" />
            </div>
            <div>
              <h3 className="text-lg font-medium text-gray-900">
                {dragActive ? 'Drop files here' : 'Upload your files'}
              </h3>
              <p className="text-gray-500">
                Drag and drop files here, or click to select files
              </p>
            </div>
            <div className="text-sm text-gray-500">
              <p>Supported formats:</p>
              <p>Images: JPG, PNG, GIF, SVG, TIFF</p>
              <p>Design: PSD, AI, INDD, EPS</p>
              <p>Maximum file size: 50MB</p>
            </div>
          </div>
        </div>
      </div>

      {/* File List */}
      {files.length > 0 && (
        <div className="bg-white rounded-xl shadow-sm border border-gray-200">
          <div className="px-6 py-4 border-b border-gray-200">
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-lg font-medium text-gray-900">
                Files to Upload ({files.length})
              </h3>
              <button
                onClick={uploadFiles}
                disabled={files.some(f => f.status === 'uploading') || files.every(f => f.status === 'completed')}
                className="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
              >
                Upload All
              </button>
            </div>
            
            {/* Overall Progress Bar */}
            {files.some(f => f.status === 'uploading' || f.status === 'completed') && (
              <div className="mt-3 p-4 bg-gray-50 rounded-lg border border-gray-200">
                <div className="flex items-center justify-between mb-3">
                  <span className="text-sm font-medium text-gray-700">📊 Overall Progress</span>
                  <span className="text-lg font-bold text-gray-800">
                    {Math.round((files.filter(f => f.status === 'completed').length / files.length) * 100)}%
                  </span>
                </div>
                <div className="bg-gray-200 rounded-full h-3 overflow-hidden shadow-inner">
                  <div 
                    className="bg-gradient-to-r from-green-500 to-green-600 h-3 rounded-full transition-all duration-500 ease-out shadow-sm"
                    style={{ 
                      width: `${files.length > 0 ? (files.filter(f => f.status === 'completed').length / files.length) * 100 : 0}%` 
                    }}
                  />
                </div>
                <div className="flex justify-between text-xs text-gray-600 mt-2 font-medium">
                  <span className="flex items-center">
                    ✅ {files.filter(f => f.status === 'completed').length} completed
                  </span>
                  <span className="flex items-center">
                    ⏳ {files.filter(f => f.status === 'uploading').length} uploading
                  </span>
                  <span className="flex items-center">
                    ❌ {files.filter(f => f.status === 'error').length} failed
                  </span>
                </div>
                <div className="text-center mt-2">
                  <span className="text-xs text-gray-500">
                    {files.filter(f => f.status === 'completed').length} of {files.length} files completed
                  </span>
                </div>
              </div>
            )}
          </div>

          <div className="divide-y divide-gray-200">
            {files.map(file => (
              <div key={file.id} className="p-6">
                <div className="flex items-start space-x-4">
                  {/* File Preview */}
                  <div className="flex-shrink-0">
                    {file.preview ? (
                      <img src={file.preview} alt={file.name} className="h-16 w-16 object-cover rounded-lg" />
                    ) : (
                      <div className="h-16 w-16 bg-gray-100 rounded-lg flex items-center justify-center text-gray-400">
                        {getFileIcon(file.type, file.name)}
                      </div>
                    )}
                  </div>

                  {/* File Details */}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between">
                      <div>
                        <h4 className="text-sm font-medium text-gray-900 truncate">{file.name}</h4>
                        <div className="flex items-center space-x-2">
                          <p className="text-sm text-gray-500">{formatFileSize(file.size)}</p>
                          {file.isDuplicate && (
                            <span className="text-xs bg-yellow-100 text-yellow-800 px-2 py-1 rounded-full">
                              Possible Duplicate
                            </span>
                          )}
                        </div>
                      </div>
                      
                      <div className="flex items-center space-x-2">
                        {file.status === 'completed' && (
                          <Check className="h-5 w-5 text-green-500" />
                        )}
                        <button
                          onClick={() => removeFile(file.id)}
                          className="text-gray-400 hover:text-gray-600"
                        >
                          <X className="h-5 w-5" />
                        </button>
                      </div>
                    </div>

                    {/* Progress Bar */}
                    {file.status === 'uploading' && (
                      <div className="mt-3 p-3 bg-blue-50 rounded-lg border border-blue-200">
                        <div className="flex items-center justify-between mb-2">
                          <span className="text-sm font-medium text-blue-700">📤 Uploading...</span>
                          <span className="text-lg font-bold text-blue-600">{file.progress}%</span>
                        </div>
                        <div className="bg-gray-200 rounded-full h-4 overflow-hidden shadow-inner">
                          <div 
                            className="bg-gradient-to-r from-blue-500 to-blue-600 h-4 rounded-full transition-all duration-300 ease-out shadow-sm"
                            style={{ width: `${file.progress}%` }}
                          />
                        </div>
                        <div className="flex items-center justify-between mt-2">
                          <p className="text-xs text-blue-600 font-medium">
                            {file.progress < 100 ? 'Uploading file...' : 'Processing...'}
                          </p>
                          <p className="text-xs text-gray-500">
                            {formatFileSize((file.progress / 100) * file.size)} / {formatFileSize(file.size)}
                          </p>
                        </div>
                      </div>
                    )}

                    {/* Success Status */}
                    {file.status === 'completed' && (
                      <div className="mt-3 p-3 bg-green-50 rounded-lg border border-green-200">
                        <div className="flex items-center justify-between">
                          <div className="flex items-center space-x-2 text-green-600">
                            <Check className="h-4 w-4" />
                            <span className="text-sm font-medium">Upload completed successfully!</span>
                          </div>
                          <span className="text-sm font-bold text-green-600">100%</span>
                        </div>
                      </div>
                    )}

                    {/* Error Status */}
                    {file.status === 'error' && (
                      <div className="mt-3 p-3 bg-red-50 rounded-lg border border-red-200">
                        <div className="flex items-center justify-between">
                          <div className="flex items-center space-x-2 text-red-600">
                            <AlertCircle className="h-4 w-4" />
                            <span className="text-sm font-medium">Upload failed</span>
                          </div>
                          <span className="text-sm font-bold text-red-600">0%</span>
                        </div>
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
                            value={file.category}
                            onChange={(e) => {
                              updateFile(file.id, { category: e.target.value, subcategory: '' });
                            }}
                            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                            disabled={file.status === 'uploading' || file.status === 'completed' || loadingCategories}
                          >
                            <option value="">Select category</option>
                            {categories.map(category => (
                              <option key={category.name} value={category.name}>{category.name}</option>
                            ))}
                          </select>
                        </div>

                        <div>
                          <label className="block text-sm font-medium text-gray-700 mb-1">
                            Subcategory (Optional)
                          </label>
                          <select
                            value={file.subcategory}
                            onChange={(e) => updateFile(file.id, { subcategory: e.target.value })}
                            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                            disabled={file.status === 'uploading' || file.status === 'completed' || !file.category || loadingCategories}
                          >
                            <option value="">Select subcategory</option>
                            {getSubcategories(file.category).map(sub => (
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
                          value={file.description}
                          onChange={(e) => updateFile(file.id, { description: e.target.value })}
                          placeholder="Enter a description for this image..."
                          className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                          rows={3}
                          disabled={file.status === 'uploading' || file.status === 'completed'}
                        />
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
                              onClick={() => handleDefaultTagToggle(file.id, tag)}
                              disabled={file.status === 'uploading' || file.status === 'completed'}
                              className={`px-3 py-1 text-xs rounded-full border transition-colors ${
                                (selectedDefaultTags[file.id] || []).includes(tag)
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
                                  addTag(file.id, currentTag);
                                  setCurrentTag('');
                                }
                              }}
                              placeholder="Enter custom tag and press Enter"
                              className="flex-1 px-3 py-2 border border-gray-300 rounded-l-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent text-sm"
                              disabled={file.status === 'uploading' || file.status === 'completed'}
                            />
                            <button
                              onClick={() => {
                                addTag(file.id, currentTag);
                                setCurrentTag('');
                              }}
                              disabled={!currentTag.trim() || file.status === 'uploading' || file.status === 'completed'}
                              className="px-3 py-2 bg-gray-100 border border-l-0 border-gray-300 rounded-r-lg hover:bg-gray-200 disabled:opacity-50"
                            >
                              <Plus className="h-4 w-4" />
                            </button>
                          </div>
                        </div>
                      </div>

                      {/* Source File Upload */}
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">
                          Source File (Optional)
                        </label>
                        <p className="text-xs text-gray-500 mb-2">
                          Upload the original source file (PSD, AI, INDD, etc.) for this image
                        </p>
                        
                        {!file.hasSourceFile ? (
                          <div className="border-2 border-dashed border-gray-300 rounded-lg p-4">
                            <input
                              type="file"
                              accept=".psd,.ai,.indd,.eps,.sketch,.fig"
                              onChange={(e) => {
                                const sourceFile = e.target.files?.[0];
                                if (sourceFile) {
                                  handleSourceFileUpload(file.id, sourceFile);
                                }
                              }}
                              className="hidden"
                              id={`source-${file.id}`}
                              disabled={file.status === 'uploading' || file.status === 'completed'}
                            />
                            <label
                              htmlFor={`source-${file.id}`}
                              className="cursor-pointer flex flex-col items-center space-y-2"
                            >
                              <Plus className="h-6 w-6 text-gray-400" />
                              <span className="text-sm text-gray-600">Click to upload source file</span>
                              <span className="text-xs text-gray-500">PSD, AI, INDD, EPS, Sketch, Figma</span>
                            </label>
                          </div>
                        ) : (
                          <div className="flex items-center justify-between p-3 bg-green-50 border border-green-200 rounded-lg">
                            <div className="flex items-center space-x-2">
                              <Check className="h-4 w-4 text-green-600" />
                              <span className="text-sm text-green-800">
                                {sourceFiles[file.id]?.name || 'Source file attached'}
                              </span>
                            </div>
                            <button
                              onClick={() => removeSourceFile(file.id)}
                              className="text-green-600 hover:text-green-800"
                              disabled={file.status === 'uploading' || file.status === 'completed'}
                            >
                              <X className="h-4 w-4" />
                            </button>
                          </div>
                        )}
                      </div>
                    </div>

                    {/* All Tags Display */}
                    {file.tags.length > 0 && (
                      <div className="mt-4">
                        <label className="block text-sm font-medium text-gray-700 mb-2">
                          Selected Tags
                        </label>
                        <div className="flex flex-wrap gap-2">
                          {file.tags.map(tag => (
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
                                onClick={() => removeTag(file.id, tag)}
                                className="ml-1 hover:text-red-600"
                                disabled={file.status === 'uploading' || file.status === 'completed'}
                              >
                                <X className="h-3 w-3" />
                              </button>
                            </span>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* File Summary */}
                    <div className="mt-4 p-3 bg-gray-50 rounded-lg">
                      <div className="grid grid-cols-2 gap-4 text-sm">
                        <div>
                          <span className="text-gray-500">Category:</span>
                          <span className="ml-2 font-medium">
                            {file.category}
                            {file.subcategory && ` > ${file.subcategory}`}
                          </span>
                        </div>
                        <div>
                          <span className="text-gray-500">Tags:</span>
                          <span className="ml-2 font-medium">{file.tags.length}</span>
                        </div>
                        <div>
                          <span className="text-gray-500">Source File:</span>
                          <span className="ml-2 font-medium">
                            {file.hasSourceFile ? 'Yes' : 'No'}
                          </span>
                        </div>
                        <div>
                          <span className="text-gray-500">Description:</span>
                          <span className="ml-2 font-medium">
                            {file.description ? 'Added' : 'None'}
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
      <div className="bg-blue-50 border border-blue-200 rounded-xl p-6">
        <div className="flex items-start space-x-3">
          <HardDrive className="h-5 w-5 text-blue-600 mt-0.5" />
          <div>
            <h3 className="text-sm font-medium text-blue-900">Storage Information</h3>
            <p className="text-sm text-blue-700 mt-1">
              Files are automatically stored on the configured NAS storage. 
              Source files are linked to their corresponding images for easy access.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};