import React, { useState } from 'react';
import { AuditLog } from '../types';
import { 
  Activity as ActivityIcon, 
  Download, 
  Upload, 
  Trash2, 
  Search,
  Calendar,
  FileText
} from 'lucide-react';

// Mock audit logs data
const mockLogs: AuditLog[] = [
  {
    id: '1',
    action: 'upload',
    userId: '2',
    username: 'contributor',
    fileId: '1',
    filename: 'team-meeting-2024.jpg',
    timestamp: '2024-12-20T10:30:00Z',
    details: 'Uploaded new image to Marketing category'         
  },
  {
    id: '2',
    action: 'download',
    userId: '3',
    username: 'viewer',
    fileId: '2',
    filename: 'product-hero-banner.png',
    timestamp: '2024-12-20T09:15:00Z',
    details: 'Downloaded image for presentation'
  },
  {
    id: '3',
    action: 'upload',
    userId: '1',
    username: 'admin',
    fileId: '3',
    filename: 'company-logo-variations.svg',
    timestamp: '2024-12-19T16:45:00Z',
    details: 'Uploaded brand assets to Logos & Branding category'
  },
  {
    id: '4',
    action: 'download',
    userId: '2',
    username: 'contributor',
    fileId: '1',
    filename: 'team-meeting-2024.jpg',
    timestamp: '2024-12-19T14:20:00Z',
    details: 'Downloaded for blog post creation'
  },
  {
    id: '5',
    action: 'delete',
    userId: '1',
    username: 'admin',
    fileId: '4',
    filename: 'old-logo.png',
    timestamp: '2024-12-19T11:30:00Z',
    details: 'Removed outdated logo file'
  },
  {
    id: '6',
    action: 'upload',
    userId: '2',
    username: 'contributor',
    fileId: '5',
    filename: 'office-workspace.jpg',
    timestamp: '2024-12-18T15:10:00Z',
    details: 'Added workspace photo to Team Photos'
  },
  {
    id: '7',
    action: 'download',
    userId: '3',
    username: 'viewer',
    fileId: '3',
    filename: 'company-logo-variations.svg',
    timestamp: '2024-12-18T13:25:00Z',
    details: 'Downloaded logo for external presentation'
  },
  {
    id: '8',
    action: 'upload',
    userId: '1',
    username: 'admin',
    fileId: '6',
    filename: 'illustration-teamwork.ai',
    timestamp: '2024-12-17T10:40:00Z',
    details: 'Added custom illustration to Illustrations category'
  }
];

export const ActivityLogs: React.FC = () => {
  const [logs] = useState<AuditLog[]>(mockLogs);
  const [searchQuery, setSearchQuery] = useState('');
  const [filterAction, setFilterAction] = useState<'all' | 'upload' | 'download' | 'delete'>('all');
  const [dateRange, setDateRange] = useState('all'); // all time

  const filteredLogs = logs.filter(log => {
    const matchesSearch = searchQuery === '' || 
      log.username.toLowerCase().includes(searchQuery.toLowerCase()) ||
      log.filename?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      log.details?.toLowerCase().includes(searchQuery.toLowerCase());
    
    const matchesAction = filterAction === 'all' || log.action === filterAction;
    
    const matchesDateRange = dateRange === 'all' || 
      (new Date(log.timestamp).getTime() > Date.now() - parseInt(dateRange) * 24 * 60 * 60 * 1000);
    
    return matchesSearch && matchesAction && matchesDateRange;
  });

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const getActionIcon = (action: string) => {
    switch (action) {
      case 'upload':
        return <Upload className="h-4 w-4 text-green-600" />;
      case 'download':
        return <Download className="h-4 w-4 text-blue-600" />;
      case 'delete':
        return <Trash2 className="h-4 w-4 text-red-600" />;
      default:
        return <FileText className="h-4 w-4 text-gray-600" />;
    }
  };

  const getActionColor = (action: string) => {
    switch (action) {
      case 'upload':
        return 'bg-green-100 text-green-800';
      case 'download':
        return 'bg-blue-100 text-blue-800';
      case 'delete':
        return 'bg-red-100 text-red-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  const getActionStats = () => {
    const totalUploads = logs.filter(log => log.action === 'upload').length;
    const totalDownloads = logs.filter(log => log.action === 'download').length;
    const totalDeletes = logs.filter(log => log.action === 'delete').length;
    
    return { totalUploads, totalDownloads, totalDeletes };
  };

  const { totalUploads, totalDownloads, totalDeletes } = getActionStats();

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Activity Logs</h1>
        <p className="text-gray-600">Monitor all file operations and user activities</p>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-4 gap-6">
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
          <div className="flex items-center">
            <div className="bg-blue-100 p-2 rounded-lg">
              <ActivityIcon className="h-6 w-6 text-blue-600" />
            </div>
            <div className="ml-4">
              <p className="text-2xl font-semibold text-gray-900">{logs.length}</p>
              <p className="text-sm text-gray-600">Total Activities</p>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
          <div className="flex items-center">
            <div className="bg-green-100 p-2 rounded-lg">
              <Upload className="h-6 w-6 text-green-600" />
            </div>
            <div className="ml-4">
              <p className="text-2xl font-semibold text-gray-900">{totalUploads}</p>
              <p className="text-sm text-gray-600">Uploads</p>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
          <div className="flex items-center">
            <div className="bg-blue-100 p-2 rounded-lg">
              <Download className="h-6 w-6 text-blue-600" />
            </div>
            <div className="ml-4">
              <p className="text-2xl font-semibold text-gray-900">{totalDownloads}</p>
              <p className="text-sm text-gray-600">Downloads</p>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
          <div className="flex items-center">
            <div className="bg-red-100 p-2 rounded-lg">
              <Trash2 className="h-6 w-6 text-red-600" />
            </div>
            <div className="ml-4">
              <p className="text-2xl font-semibold text-gray-900">{totalDeletes}</p>
              <p className="text-sm text-gray-600">Deletions</p>
            </div>
          </div>
        </div>
      </div>

      {/* Filters */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
        <div className="grid grid-cols-1 lg:grid-cols-4 gap-4">
          <div className="lg:col-span-2">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search by user, filename, or activity..."
                className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
            </div>
          </div>
          
          <div>
            <select
              value={filterAction}
              onChange={(e) => setFilterAction(e.target.value as any)}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            >
              <option value="all">All Actions</option>
              <option value="upload">Uploads Only</option>
              <option value="download">Downloads Only</option>
              <option value="delete">Deletions Only</option>
            </select>
          </div>

          <div>
            <select
              value={dateRange}
              onChange={(e) => setDateRange(e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            >
              <option value="1">Last 24 hours</option>
              <option value="7">Last 7 days</option>
              <option value="30">Last 30 days</option>
              <option value="90">Last 90 days</option>
              <option value="all">All time</option>
            </select>
          </div>
        </div>
      </div>

      {/* Activity Feed */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-200">
        <div className="px-6 py-4 border-b border-gray-200">
          <h3 className="text-lg font-medium text-gray-900">
            Activity Feed ({filteredLogs.length} entries)
          </h3>
        </div>

        <div className="divide-y divide-gray-200">
          {filteredLogs.map(log => (
            <div key={log.id} className="p-6 hover:bg-gray-50">
              <div className="flex items-start space-x-4">
                <div className="flex-shrink-0">
                  <div className="bg-white border-2 border-gray-200 rounded-full p-2">
                    {getActionIcon(log.action)}
                  </div>
                </div>

                <div className="flex-1 min-w-0">
                  <div className="flex items-start justify-between">
                    <div>
                      <div className="flex items-center space-x-2 mb-1">
                        <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${getActionColor(log.action)}`}>
                          {log.action.toUpperCase()}
                        </span>
                        <span className="text-sm text-gray-500">•</span>
                        <span className="text-sm text-gray-900 font-medium">{log.username}</span>
                      </div>
                      
                      <div className="text-sm text-gray-900">
                        {log.action === 'upload' && 'Uploaded '}
                        {log.action === 'download' && 'Downloaded '}
                        {log.action === 'delete' && 'Deleted '}
                        {log.filename && (
                          <span className="font-medium text-blue-600">{log.filename}</span>
                        )}
                      </div>
                      
                      {log.details && (
                        <p className="text-sm text-gray-600 mt-1">{log.details}</p>
                      )}
                    </div>

                    <div className="text-right">
                      <div className="flex items-center text-sm text-gray-500">
                        <Calendar className="h-3 w-3 mr-1" />
                        {formatDate(log.timestamp)}
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>

        {filteredLogs.length === 0 && (
          <div className="text-center py-12">
            <ActivityIcon className="mx-auto h-12 w-12 text-gray-400" />
            <h3 className="mt-2 text-sm font-medium text-gray-900">No activity found</h3>
            <p className="mt-1 text-sm text-gray-500">
              Try adjusting your search terms or filters
            </p>
          </div>
        )}
      </div>

      {/* Export Options */}
      <div className="bg-blue-50 border border-blue-200 rounded-xl p-6">
        <div className="flex items-start space-x-3">
          <FileText className="h-5 w-5 text-blue-600 mt-0.5" />
          <div className="flex-1">
            <h3 className="text-sm font-medium text-blue-900">Export Activity Logs</h3>
            <p className="text-sm text-blue-700 mt-1">
              Export filtered activity logs to CSV or PDF for compliance and reporting purposes.
            </p>
            <div className="mt-3 space-x-2">
              <button className="text-sm bg-white text-blue-700 px-3 py-1 rounded border border-blue-300 hover:bg-blue-50">
                Export CSV
              </button>
              <button className="text-sm bg-white text-blue-700 px-3 py-1 rounded border border-blue-300 hover:bg-blue-50">
                Export PDF
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};