import React, { useState } from 'react';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import { Login } from './components/Login';
import { Layout } from './components/Layout';
import { ImageLibrary } from './components/ImageLibrary';
import { IconLibrary } from './components/IconLibrary';
import { Upload } from './components/Upload';
import { IconUpload } from './components/IconUpload';
import { AdminUsers } from './components/AdminUsers';
import { CategoryManager } from './components/CategoryManager';
import { ActivityLogs } from './components/ActivityLogs';
import { Settings } from './components/Settings';

const AppContent: React.FC = () => {
  const { isAuthenticated, loading } = useAuth();
  const [currentView, setCurrentView] = useState('library');

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p className="text-gray-600">Loading...</p>
        </div>
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Login />;
  }

  const renderView = () => {
    switch (currentView) {
      case 'library':
        return <ImageLibrary onNavigate={setCurrentView} />;
      case 'icons':
        return <IconLibrary onNavigate={setCurrentView} />;
      case 'upload':
        return <Upload />;
      case 'upload-icons':
        return <IconUpload />;
      case 'users':
        return <AdminUsers />;
      case 'categories':
        return <CategoryManager />;
      case 'activity':
        return <ActivityLogs />;
      case 'settings':
        return <Settings />;
      default:
        return <ImageLibrary onNavigate={setCurrentView} />;
    }
  };

  return (
    <Layout currentView={currentView} onViewChange={setCurrentView}>
      {renderView()}
    </Layout>
  );
};

function App() {
  return (
    <AuthProvider>
      <AppContent />
    </AuthProvider>
  );
}

export default App;