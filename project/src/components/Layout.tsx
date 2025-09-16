import React from 'react';
import { useAuth } from '../contexts/AuthContext';
import { 
  Images, 
  Upload, 
  Settings, 
  Users, 
  Activity,
  Folder,
  LogOut,
  User as UserIcon,
  Zap
} from 'lucide-react';

interface LayoutProps {
  children: React.ReactNode;
  currentView: string;
  onViewChange: (view: string) => void;
}

export const Layout: React.FC<LayoutProps> = ({ children, currentView, onViewChange }) => {
  const { user, logout } = useAuth();

  const navigation = [
    { id: 'library', label: 'Image Library', icon: Images, roles: ['admin', 'contributor', 'viewer'] },
    { id: 'icons', label: 'Icon Library', icon: Zap, roles: ['admin', 'contributor', 'viewer'] },
    { id: 'upload', label: 'Upload', icon: Upload, roles: ['admin', 'contributor'] },
    { id: 'upload-icons', label: 'Upload Icons', icon: Upload, roles: ['admin', 'contributor'] },
  ];

  const adminNavigation = [
    { id: 'users', label: 'Users', icon: Users, roles: ['admin'] },
    { id: 'categories', label: 'Categories', icon: Folder, roles: ['admin'] },
    { id: 'activity', label: 'Activity Logs', icon: Activity, roles: ['admin'] },
    { id: 'settings', label: 'Settings', icon: Settings, roles: ['admin'] },
  ];

  const canAccess = (roles: string[]) => user && roles.includes(user.role);

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-white shadow-lg border-b border-gray-300">
        <div className="w-full px-6 lg:px-8">
          <div className="flex items-center h-24">
            {/* Left Side - Byline Logo and Image Portal Text */}
            <div className="flex items-center space-x-8">
              {/* Byline Logo SVG - Larger Size */}
              <div className="flex-shrink-0">
                <svg width="240" height="80" viewBox="0 0 120 40" fill="none" xmlns="http://www.w3.org/2000/svg" className="h-20 w-auto">
                  {/* Fountain Pen Icon */}
                  <g>
                    {/* Pen nib outline */}
                    <path d="M8 25 L12 15 L16 25 L14 28 L10 28 Z" fill="none" stroke="black" strokeWidth="2.5" strokeLinejoin="round"/>
                    {/* Pen tip */}
                    <circle cx="12" cy="25" r="2.5" fill="#DC2626" stroke="black" strokeWidth="1"/>
                    {/* Ink line */}
                    <line x1="12" y1="25" x2="12" y2="15" stroke="black" strokeWidth="2"/>
                    {/* Ink drop */}
                    <circle cx="12" cy="15" r="2" fill="white" stroke="black" strokeWidth="1"/>
                    {/* Pen body */}
                    <rect x="10" y="8" width="4" height="6" fill="black" rx="1"/>
                  </g>
                  
                  {/* Byline Text */}
                  <text x="25" y="25" fontFamily="Arial, sans-serif" fontSize="26" fontWeight="bold" fill="black">byline</text>
                  
                  {/* Red dot on 'i' */}
                  <circle cx="55" cy="15" r="2.5" fill="#DC2626"/>
                  
                  {/* Horizontal bars */}
                  <line x1="8" y1="32" x2="45" y2="30" stroke="black" strokeWidth="2.5"/>
                  <line x1="8" y1="35" x2="45" y2="33" stroke="#DC2626" strokeWidth="2.5"/>
                  <line x1="8" y1="38" x2="45" y2="36" stroke="black" strokeWidth="2.5"/>
                </svg>
              </div>
              
              {/* Image Portal Text */}
              <div className="flex flex-col">
                <h1 className="text-3xl font-bold text-gray-900 tracking-tight">Image Sharing Portal</h1>
                <p className="text-sm text-gray-600 font-medium">Private Stock Library</p>
              </div>
            </div>
            
            {/* Right Side - User Info and Actions */}
            <div className="flex items-center space-x-4 ml-auto -mr-6">
              {/* User Info */}
              <div className="flex items-center space-x-3 bg-blue-50 px-4 py-2 rounded-xl border border-blue-200 shadow-sm">
                <div className="bg-blue-100 p-2 rounded-lg">
                  <UserIcon className="h-5 w-5 text-blue-600" />
                </div>
                <div className="flex flex-col">
                  <span className="text-sm font-semibold text-gray-800">{user?.username}</span>
                  <span className="px-2 py-1 text-xs font-bold bg-blue-500 text-white rounded-full capitalize shadow-sm">
                    {user?.role}
                  </span>
                </div>
              </div>
              
              {/* Logout Button */}
              <button
                onClick={logout}
                className="flex items-center space-x-2 px-5 py-3 bg-red-50 hover:bg-red-100 text-red-600 hover:text-red-700 rounded-xl border border-red-200 hover:border-red-300 transition-all duration-200 shadow-sm hover:shadow-md -mr-6"
              >
                <LogOut className="h-5 w-5" />
                <span className="font-medium">Logout</span>
              </button>
            </div>
          </div>
        </div>
      </header>

      <div className="flex">
        {/* Sidebar */}
        <aside className="w-64 bg-white shadow-sm min-h-screen border-r border-gray-200">
          <nav className="p-4 space-y-8">
            <div>
              <h3 className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-3">
                Main
              </h3>
              <div className="space-y-1">
                {navigation
                  .filter(item => canAccess(item.roles))
                  .map(item => {
                    const Icon = item.icon;
                    return (
                      <button
                        key={item.id}
                        onClick={() => onViewChange(item.id)}
                        className={`w-full flex items-center space-x-3 px-3 py-2 text-sm font-medium rounded-lg transition-colors ${
                          currentView === item.id
                            ? 'bg-blue-50 text-blue-700 border-r-2 border-blue-700'
                            : 'text-gray-700 hover:bg-gray-50 hover:text-gray-900'
                        }`}
                      >
                        <Icon className="h-4 w-4" />
                        <span>{item.label}</span>
                      </button>
                    );
                  })
                }
              </div>
            </div>

            {user?.role === 'admin' && (
              <div>
                <h3 className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-3">
                  Administration
                </h3>
                <div className="space-y-1">
                  {adminNavigation.map(item => {
                    const Icon = item.icon;
                    return (
                      <button
                        key={item.id}
                        onClick={() => onViewChange(item.id)}
                        className={`w-full flex items-center space-x-3 px-3 py-2 text-sm font-medium rounded-lg transition-colors ${
                          currentView === item.id
                            ? 'bg-blue-50 text-blue-700 border-r-2 border-blue-700'
                            : 'text-gray-700 hover:bg-gray-50 hover:text-gray-900'
                        }`}
                      >
                        <Icon className="h-4 w-4" />
                        <span>{item.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </nav>
        </aside>

        {/* Main Content */}
        <main className="flex-1 p-8">
          {children}
        </main>
      </div>
    </div>
  );
};