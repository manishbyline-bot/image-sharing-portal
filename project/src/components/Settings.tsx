import React, { useState } from 'react';
import { NASSettings } from '../types';
import { 
  Settings as SettingsIcon, 
  HardDrive, 
  Wifi, 
  WifiOff, 
  Save,
  TestTube,
  AlertCircle,
  CheckCircle,
  Server,
  Shield,
  Database
} from 'lucide-react';

export const Settings: React.FC = () => {
  const [nasSettings, setNasSettings] = useState<NASSettings>({
    host: '192.168.1.100',
    username: 'admin',
    password: '',
    sharedFolder: '/volume1/ImageLibrary',
    isConnected: false
  });

  const [testingConnection, setTestingConnection] = useState(false);
  const [connectionResult, setConnectionResult] = useState<'success' | 'error' | null>(null);
  const [saving, setSaving] = useState(false);

  const handleTestConnection = async () => {
    setTestingConnection(true);
    setConnectionResult(null);
    
    // Simulate connection test
    try {
      await new Promise(resolve => setTimeout(resolve, 2000));
      
      // Mock success/failure based on form completeness
      if (nasSettings.host && nasSettings.username && nasSettings.password && nasSettings.sharedFolder) {
        setConnectionResult('success');
        setNasSettings({ ...nasSettings, isConnected: true });
      } else {
        setConnectionResult('error');
        setNasSettings({ ...nasSettings, isConnected: false });
      }
    } catch (error) {
      setConnectionResult('error');
      setNasSettings({ ...nasSettings, isConnected: false });
    } finally {
      setTestingConnection(false);
    }
  };

  const handleSaveSettings = async () => {
    setSaving(true);
    
    // Simulate saving
    await new Promise(resolve => setTimeout(resolve, 1000));
    
    setSaving(false);
    // In a real app, you would save to backend here
  };

  const handleInputChange = (field: keyof NASSettings, value: string) => {
    setNasSettings(prev => ({
      ...prev,
      [field]: value,
      isConnected: false // Reset connection status when settings change
    }));
    setConnectionResult(null);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Settings</h1>
        <p className="text-gray-600">Configure system settings and storage</p>
      </div>

      {/* NAS Storage Configuration */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-200">
        <div className="px-6 py-4 border-b border-gray-200">
          <div className="flex items-center space-x-3">
            <div className="bg-blue-100 p-2 rounded-lg">
              <HardDrive className="h-6 w-6 text-blue-600" />
            </div>
            <div>
              <h3 className="text-lg font-medium text-gray-900">NAS Storage Configuration</h3>
              <p className="text-sm text-gray-500">Configure connection to Synology NAS for file storage</p>
            </div>
          </div>
        </div>

        <div className="p-6">
          {/* Connection Status */}
          <div className="mb-6 p-4 rounded-lg border-2 border-dashed">
            <div className="flex items-center justify-center space-x-3">
              {nasSettings.isConnected ? (
                <>
                  <div className="flex items-center space-x-2 text-green-600">
                    <Wifi className="h-5 w-5" />
                    <span className="font-medium">Connected to NAS</span>
                  </div>
                </>
              ) : (
                <>
                  <div className="flex items-center space-x-2 text-gray-400">
                    <WifiOff className="h-5 w-5" />
                    <span className="font-medium">Not Connected</span>
                  </div>
                </>
              )}
            </div>
            
            {connectionResult === 'success' && (
              <div className="mt-2 flex items-center justify-center space-x-2 text-sm text-green-600">
                <CheckCircle className="h-4 w-4" />
                <span>Connection test successful</span>
              </div>
            )}
            
            {connectionResult === 'error' && (
              <div className="mt-2 flex items-center justify-center space-x-2 text-sm text-red-600">
                <AlertCircle className="h-4 w-4" />
                <span>Connection test failed. Please check your settings.</span>
              </div>
            )}
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                <Server className="inline h-4 w-4 mr-1" />
                NAS Host/IP Address
              </label>
              <input
                type="text"
                value={nasSettings.host}
                onChange={(e) => handleInputChange('host', e.target.value)}
                placeholder="192.168.1.100 or nas.company.local"
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
              <p className="text-xs text-gray-500 mt-1">
                IP address or hostname of your Synology NAS
              </p>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                <Shield className="inline h-4 w-4 mr-1" />
                Username
              </label>
              <input
                type="text"
                value={nasSettings.username}
                onChange={(e) => handleInputChange('username', e.target.value)}
                placeholder="admin"
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
              <p className="text-xs text-gray-500 mt-1">
                NAS user account with file access permissions
              </p>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Password
              </label>
              <input
                type="password"
                value={nasSettings.password}
                onChange={(e) => handleInputChange('password', e.target.value)}
                placeholder="Enter password"
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
              <p className="text-xs text-gray-500 mt-1">
                Password will be encrypted and stored securely
              </p>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                <Database className="inline h-4 w-4 mr-1" />
                Shared Folder Path
              </label>
              <input
                type="text"
                value={nasSettings.sharedFolder}
                onChange={(e) => handleInputChange('sharedFolder', e.target.value)}
                placeholder="/volume1/ImageLibrary"
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
              <p className="text-xs text-gray-500 mt-1">
                Path to the shared folder where images will be stored
              </p>
            </div>
          </div>

          {/* Test Connection Button */}
          <div className="mt-6">
            <button
              onClick={handleTestConnection}
              disabled={testingConnection || !nasSettings.host || !nasSettings.username || !nasSettings.password}
              className="bg-purple-600 text-white px-4 py-2 rounded-lg hover:bg-purple-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors flex items-center space-x-2"
            >
              <TestTube className="h-4 w-4" />
              <span>{testingConnection ? 'Testing Connection...' : 'Test Connection'}</span>
            </button>
          </div>
        </div>
      </div>

      {/* Storage Information */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-200">
        <div className="px-6 py-4 border-b border-gray-200">
          <h3 className="text-lg font-medium text-gray-900">Storage Information</h3>
        </div>
        <div className="p-6">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="text-center p-4 bg-gray-50 rounded-lg">
              <div className="text-2xl font-bold text-gray-900">2.4 TB</div>
              <div className="text-sm text-gray-500">Total Capacity</div>
            </div>
            <div className="text-center p-4 bg-blue-50 rounded-lg">
              <div className="text-2xl font-bold text-blue-600">847 GB</div>
              <div className="text-sm text-gray-500">Used Space</div>
            </div>
            <div className="text-center p-4 bg-green-50 rounded-lg">
              <div className="text-2xl font-bold text-green-600">1.6 TB</div>
              <div className="text-sm text-gray-500">Available</div>
            </div>
          </div>
        </div>
      </div>

      {/* File Storage Settings */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-200">
        <div className="px-6 py-4 border-b border-gray-200">
          <h3 className="text-lg font-medium text-gray-900">File Storage Settings</h3>
        </div>
        <div className="p-6 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h4 className="text-sm font-medium text-gray-900">Auto-generate thumbnails</h4>
              <p className="text-sm text-gray-500">Automatically create preview thumbnails for uploaded images</p>
            </div>
            <label className="relative inline-flex items-center cursor-pointer">
              <input type="checkbox" defaultChecked className="sr-only peer" />
              <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-blue-300 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-blue-600"></div>
            </label>
          </div>

          <div className="flex items-center justify-between">
            <div>
              <h4 className="text-sm font-medium text-gray-900">Automatic backup</h4>
              <p className="text-sm text-gray-500">Create backup copies of uploaded files</p>
            </div>
            <label className="relative inline-flex items-center cursor-pointer">
              <input type="checkbox" defaultChecked className="sr-only peer" />
              <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-blue-300 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-blue-600"></div>
            </label>
          </div>

          <div className="flex items-center justify-between">
            <div>
              <h4 className="text-sm font-medium text-gray-900">Virus scanning</h4>
              <p className="text-sm text-gray-500">Scan uploaded files for malware and viruses</p>
            </div>
            <label className="relative inline-flex items-center cursor-pointer">
              <input type="checkbox" className="sr-only peer" />
              <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-blue-300 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-blue-600"></div>
            </label>
          </div>
        </div>
      </div>

      {/* Save Button */}
      <div className="flex justify-end">
        <button
          onClick={handleSaveSettings}
          disabled={saving}
          className="bg-blue-600 text-white px-6 py-2 rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors flex items-center space-x-2"
        >
          <Save className="h-4 w-4" />
          <span>{saving ? 'Saving...' : 'Save Settings'}</span>
        </button>
      </div>
    </div>
  );
};