# Image Portal

A comprehensive image management system designed for teams and organizations. Built with React, Node.js, and optimized for deployment on Synology NAS.

## Features

### 🖼️ Image Management
- **Multi-format Support**: JPG, PNG, GIF, SVG, TIFF, PSD, AI, INDD, EPS
- **Automatic Thumbnails**: Generate thumbnails for quick previews
- **Hierarchical Categories**: Organize images with nested categories
- **Flexible Tagging**: Tag images for easy discovery
- **Advanced Search**: Full-text search across filenames, tags, and descriptions
- **Bulk Operations**: Select and manage multiple images at once

### 👥 User Management
- **Role-based Access**: Admin, Contributor, and Viewer roles
- **Secure Authentication**: JWT-based authentication system
- **User Activity Tracking**: Complete audit logs for all actions
- **Profile Management**: User profiles with activity statistics

### 🔒 Security & Compliance
- **Secure File Upload**: Validation and sanitization of uploaded files
- **Audit Logging**: Complete activity tracking for compliance
- **Role-based Permissions**: Granular access control
- **Data Protection**: Secure storage and access controls

### 📊 Analytics & Reporting
- **Usage Statistics**: Track downloads, uploads, and user activity
- **Category Analytics**: Monitor category usage and growth
- **Export Capabilities**: Export audit logs and reports
- **System Monitoring**: Health checks and performance metrics

## Quick Start

### Prerequisites
- Docker and Docker Compose
- Synology NAS (for production deployment)
- 2GB+ RAM, 10GB+ storage

### Local Development

1. **Clone the repository**
   ```bash
   git clone <repository-url>
   cd image-portal
   ```

2. **Start the application**
   ```bash
   # On Linux/Mac
   ./start.sh
   
   # On Windows
   start.bat
   ```

3. **Access the application**
   - Frontend: http://localhost:3000
   - Backend API: http://localhost:3001
   - Default login: admin / admin123

### Production Deployment (Synology NAS)

1. **Prepare your NAS**
   - Install Docker package
   - Enable SSH access
   - Create shared folders: `ImageLibrary` and `ImagePortalData`

2. **Deploy the application**
   ```bash
   # Upload files to /volume1/docker/image-portal/
   ssh admin@your-nas-ip
   cd /volume1/docker/image-portal
   ./start.sh
   ```

3. **Configure access**
   - Set up reverse proxy (optional)
   - Configure SSL certificates (recommended)
   - Update firewall rules

## Architecture

### Frontend (React + TypeScript)
- **Modern UI**: Built with React 18 and TypeScript
- **Responsive Design**: Works on desktop, tablet, and mobile
- **State Management**: Context API for authentication and state
- **API Integration**: RESTful API communication
- **Build Optimization**: Vite for fast development and builds

### Backend (Node.js + Express)
- **RESTful API**: Clean, documented API endpoints
- **Database**: SQLite for simplicity and portability
- **File Processing**: Sharp for image processing and thumbnails
- **Security**: Helmet, CORS, rate limiting, and input validation
- **Authentication**: JWT-based authentication with role management

### Storage
- **File Storage**: Organized file structure with automatic categorization
- **Database**: SQLite with proper indexing and relationships
- **Backups**: Automated backup system with retention policies
- **Thumbnails**: Automatic thumbnail generation for performance

## API Documentation

### Authentication
- `POST /api/auth/login` - User login
- `POST /api/auth/logout` - User logout
- `GET /api/auth/profile` - Get user profile
- `POST /api/auth/change-password` - Change password

### Images
- `GET /api/images` - List images with filtering and pagination
- `GET /api/images/:id` - Get image details
- `POST /api/images/upload` - Upload images
- `GET /api/images/:id/download` - Download image
- `PUT /api/images/:id` - Update image metadata
- `DELETE /api/images/:id` - Delete image

### Categories
- `GET /api/categories` - List categories
- `POST /api/categories` - Create category
- `PUT /api/categories/:id` - Update category
- `DELETE /api/categories/:id` - Delete category

### Users (Admin only)
- `GET /api/users` - List users
- `POST /api/users` - Create user
- `PUT /api/users/:id` - Update user
- `DELETE /api/users/:id` - Delete user

### Audit Logs (Admin only)
- `GET /api/audit` - Get audit logs
- `GET /api/audit/stats` - Get audit statistics
- `GET /api/audit/export` - Export audit logs

## Configuration

### Environment Variables

#### Backend (.env)
```bash
# Server Configuration
PORT=3001
NODE_ENV=production

# Security
JWT_SECRET=your-super-secret-jwt-key
DEFAULT_ADMIN_PASSWORD=admin123

# Storage
NAS_STORAGE_PATH=/app/storage
DATABASE_PATH=/app/data/imageportal.db

# CORS
FRONTEND_URL=http://localhost:3000
```

#### Frontend (.env)
```bash
VITE_API_URL=http://localhost:3001/api
```

## User Roles

### Admin
- Full system access
- User management
- Category management
- System settings
- Audit log access
- Backup management

### Contributor
- Upload and manage images
- Create and edit categories
- View audit logs
- Manage own profile

### Viewer
- Browse and search images
- Download images
- View categories
- Manage own profile

## File Structure

```
image-portal/
├── backend/                 # Node.js backend
│   ├── routes/             # API routes
│   ├── middleware/         # Authentication and validation
│   ├── database/           # Database initialization
│   └── server.js           # Main server file
├── src/                    # React frontend
│   ├── components/         # React components
│   ├── contexts/           # React contexts
│   ├── services/           # API services
│   └── types/              # TypeScript types
├── docker-compose.yml      # Docker configuration
├── Dockerfile.frontend     # Frontend Docker image
├── nginx.conf              # Nginx configuration
└── start.sh               # Startup script
```

## Security Considerations

1. **Change Default Passwords**: Update JWT secret and admin password
2. **Use HTTPS**: Configure SSL certificates for production
3. **Firewall Rules**: Restrict access to trusted networks
4. **Regular Updates**: Keep Docker images and dependencies updated
5. **Backup Strategy**: Implement regular backups
6. **User Management**: Regularly review and update user accounts

## Monitoring & Maintenance

### Health Checks
- API health endpoint: `GET /api/health`
- Database connectivity checks
- Storage availability monitoring

### Backup Strategy
- Automated database backups
- File system backups
- Configuration backups
- Version control for code

### Performance Monitoring
- Container resource usage
- Database performance metrics
- File storage usage
- User activity analytics

## Troubleshooting

### Common Issues

1. **Port Conflicts**: Change port mappings in docker-compose.yml
2. **Permission Errors**: Check folder permissions and Docker user
3. **Database Issues**: Verify database file permissions and disk space
4. **Storage Issues**: Check NAS storage mount points and available space
5. **Network Issues**: Verify firewall settings and network connectivity

### Useful Commands

```bash
# View container logs
docker-compose logs -f

# Restart services
docker-compose restart

# Update services
docker-compose pull && docker-compose up -d

# Access container shell
docker exec -it image-portal-backend sh

# Check system health
curl http://localhost:3001/api/health
```

## Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Add tests if applicable
5. Submit a pull request

## License

This project is licensed under the MIT License - see the LICENSE file for details.

## Support

For support and questions:
- Check the troubleshooting section
- Review the NAS setup documentation
- Create an issue in the repository

## Roadmap

- [ ] PostgreSQL support for large deployments
- [ ] Redis caching for improved performance
- [ ] Advanced image processing features
- [ ] Mobile app development
- [ ] Integration with external storage providers
- [ ] Advanced analytics and reporting
- [ ] Multi-language support
- [ ] API rate limiting improvements

