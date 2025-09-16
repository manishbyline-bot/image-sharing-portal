export interface User {
  id: string;
  username: string;
  email: string;
  role: 'admin' | 'contributor' | 'viewer';
  createdAt: string;
  lastLogin?: string;
  isActive?: boolean;
}

export interface ImageFile {
  id: string;
  filename: string;
  originalName: string;
  fileType: string;
  fileSize: number;
  dimensions: {
    width: number;
    height: number;
  };
  orientation: 'portrait' | 'landscape' | 'square';
  tags: string[];
  category: string;
  uploadedBy: string;
  uploadedAt: string;
  downloadCount: number;
  thumbnailUrl: string;
  downloadUrl?: string; // Download URL for the full image
  sourceFileId?: string; // For linked source files (PSD, AI, etc.)
}

export interface IconFile {
  id: string;
  filename: string;
  originalName: string;
  fileType: string;
  fileSize: number;
  dimensions: {
    width: number;
    height: number;
  };
  tags: string[];
  category: string;
  style: 'outline' | 'filled' | 'duotone' | 'color' | 'hand-drawn';
  uploadedBy: string;
  uploadedAt: string;
  downloadCount: number;
  thumbnailUrl: string;
  formats: string[]; // Available formats like SVG, PNG, etc.
  colors: string[]; // Available color variations
}

export interface Category {
  id: string;
  name: string;
  description?: string;
  parentId?: string;
  children?: Category[];
  level: number;
  path: string[];
  imageCount: number;
  isActive: boolean;
  createdAt: string;
  createdBy: string;
}

export interface AuditLog {
  id: string;
  action: 'upload' | 'download' | 'delete';
  userId: string;
  username: string;
  fileId?: string;
  filename?: string;
  timestamp: string;
  details?: string;
}

export interface NASSettings {
  host: string;
  username: string;
  password: string;
  sharedFolder: string;
  isConnected: boolean;
}

export interface SearchFilters {
  query?: string;
  category?: string;
  fileType?: string;
  orientation?: string;
  uploader?: string;
  dateRange?: {
    from: string;
    to: string;
  };
}