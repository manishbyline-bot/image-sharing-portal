# Development Guide

## Quick Start for Development

### Option 1: Frontend Only (Mock Data)
If you want to develop the frontend without running the backend:

1. **Start the frontend development server:**
   ```bash
   npm run dev
   ```

2. **Access the application:**
   - URL: http://localhost:5173
   - Login with mock credentials:
     - Username: `admin`, Password: `password`
     - Username: `contributor`, Password: `password`
     - Username: `viewer`, Password: `password`

3. **Features available in mock mode:**
   - All UI components and navigation
   - Mock data for images, categories, and users
   - Local storage for uploaded images
   - All frontend functionality

### Option 2: Full Stack Development
To run both frontend and backend:

1. **Start the backend server:**
   ```bash
   cd backend
   npm install
   npm run dev
   ```

2. **Start the frontend (in a new terminal):**
   ```bash
   npm run dev
   ```

3. **Access the application:**
   - Frontend: http://localhost:5173
   - Backend API: http://localhost:3001
   - Login with real credentials:
     - Username: `admin`, Password: `admin123`

### Option 3: Docker Development
To run everything in Docker:

1. **Start all services:**
   ```bash
   docker-compose up -d
   ```

2. **Access the application:**
   - Frontend: http://localhost:3000
   - Backend API: http://localhost:3001

## Development Features

### Mock Authentication
When the backend is not available, the application automatically falls back to mock authentication for development. This allows you to:

- Test all UI components
- Develop frontend features
- Work offline
- Test different user roles

### Mock Data
The application includes comprehensive mock data:

- **Images**: Sample images with various formats and categories
- **Categories**: Hierarchical category structure
- **Users**: Admin, contributor, and viewer roles
- **Uploads**: Local storage simulation for uploaded files

### Hot Reload
Both frontend and backend support hot reload for fast development:

- Frontend: Vite provides instant updates
- Backend: Nodemon restarts on file changes

## File Structure

```
project/
├── src/                    # Frontend React application
│   ├── components/         # React components
│   ├── contexts/           # React contexts (Auth, etc.)
│   ├── services/           # API services
│   └── types/              # TypeScript types
├── backend/                # Node.js backend
│   ├── routes/             # API routes
│   ├── middleware/         # Authentication, validation
│   ├── database/           # Database setup
│   └── server.js           # Main server file
└── docker-compose.yml      # Docker configuration
```

## API Development

### Backend API Endpoints
- `GET /api/health` - Health check
- `POST /api/auth/login` - User login
- `GET /api/images` - List images
- `POST /api/images/upload` - Upload images
- `GET /api/categories` - List categories
- `GET /api/users` - List users (admin only)

### Testing API
```bash
# Health check
curl http://localhost:3001/api/health

# Login
curl -X POST http://localhost:3001/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"username":"admin","password":"admin123"}'
```

## Troubleshooting

### Common Issues

1. **"useAuth must be used within an AuthProvider"**
   - This error occurs when the AuthContext is not properly set up
   - The application now handles this gracefully with mock fallback

2. **Backend connection errors**
   - The frontend automatically falls back to mock mode
   - Check if backend is running on port 3001

3. **Port conflicts**
   - Frontend: Change port in vite.config.ts
   - Backend: Change PORT in backend/.env

4. **Database errors**
   - Backend creates SQLite database automatically
   - Check file permissions in backend/data/

### Development Tips

1. **Use mock mode for UI development**
   - Faster iteration
   - No backend dependency
   - Consistent test data

2. **Test with real API for integration**
   - Start backend for full testing
   - Test file uploads and downloads
   - Verify authentication flow

3. **Use browser dev tools**
   - Check network requests
   - Monitor localStorage
   - Debug React components

## Production Deployment

When ready for production:

1. **Build the application:**
   ```bash
   npm run build
   ```

2. **Deploy with Docker:**
   ```bash
   docker-compose up -d
   ```

3. **Configure environment variables:**
   - Update backend/.env
   - Set secure JWT secret
   - Configure storage paths

See the main README.md for complete deployment instructions.

