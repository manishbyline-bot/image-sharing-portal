# Hosting Image Portal on Synology NAS

## Prerequisites
- Synology NAS with DSM 7.0+
- Docker package installed
- SSH access enabled
- Shared folder created for image storage

## Setup Instructions

### 1. Prepare Your NAS

1. **Create Shared Folders:**
   - Control Panel → Shared Folder → Create
   - Name: `ImageLibrary` (for uploaded images)
   - Name: `ImagePortalData` (for database and backups)
   - Location: `/volume1/ImageLibrary` and `/volume1/ImagePortalData`

2. **Enable Docker:**
   - Package Center → Install Docker
   - File Station → Create folder `docker/image-portal`

3. **Enable SSH:**
   - Control Panel → Terminal & SNMP → Enable SSH service

### 2. Deploy with Docker Compose (Recommended)

1. **Upload project files to `/volume1/docker/image-portal/`**
2. **SSH into your NAS:**
   ```bash
   ssh admin@your-nas-ip
   ```
3. **Navigate to project directory:**
   ```bash
   cd /volume1/docker/image-portal
   ```
4. **Create environment file:**
   ```bash
   cp backend/env.example backend/.env
   ```
5. **Edit environment variables:**
   ```bash
   nano backend/.env
   ```
   Update the following values:
   ```
   JWT_SECRET=your-super-secret-jwt-key-change-this-in-production
   DEFAULT_ADMIN_PASSWORD=your-secure-admin-password
   ```
6. **Build and start:**
   ```bash
   sudo docker-compose up -d
   ```

### 3. Access Your Application

- **Frontend:** `http://your-nas-ip:3000`
- **Backend API:** `http://your-nas-ip:3001`
- **Default Login:** username: `admin`, password: `admin123` (or your custom password)

### 4. Configure Reverse Proxy (Optional)

1. **Control Panel → Login Portal → Advanced → Reverse Proxy**
2. **Create Rules:**
   - **Frontend Rule:**
     - Description: `Image Portal Frontend`
     - Source: `imageportal.your-domain.com` (port 80/443)
     - Destination: `localhost:3000`
   - **Backend Rule:**
     - Description: `Image Portal API`
     - Source: `api.imageportal.your-domain.com` (port 80/443)
     - Destination: `localhost:3001`

### 5. SSL Certificate (Optional)

1. **Control Panel → Security → Certificate**
2. **Add certificate** for your domain
3. **Assign certificate** to reverse proxy rules

## Application Features

### User Management
- **Admin Users:** Full access to all features
- **Contributors:** Can upload and manage images
- **Viewers:** Can browse and download images

### Image Management
- **Upload:** Support for JPG, PNG, GIF, SVG, TIFF, PSD, AI, INDD, EPS
- **Categories:** Hierarchical category system
- **Tags:** Flexible tagging system
- **Search:** Full-text search across images
- **Thumbnails:** Automatic thumbnail generation

### Security Features
- **JWT Authentication:** Secure token-based authentication
- **Role-based Access:** Granular permission system
- **Audit Logging:** Complete activity tracking
- **File Validation:** Secure file upload validation

## Storage Integration

### File Structure
```
/volume1/ImageLibrary/
├── uploads/
│   ├── 2024/
│   │   ├── 12/
│   │   │   ├── images/
│   │   │   └── thumbnails/
├── categories/
│   ├── marketing/
│   ├── corporate/
│   └── projects/
└── temp/

/volume1/ImagePortalData/
├── data/
│   └── imageportal.db
└── backups/
    └── imageportal-backup-*.db
```

### Database
- **SQLite Database:** Lightweight, file-based database
- **Automatic Backups:** Built-in backup functionality
- **Data Persistence:** Database stored in mounted volume

## Environment Configuration

### Backend Environment Variables
```bash
# Server Configuration
PORT=3001
NODE_ENV=production

# Frontend URL for CORS
FRONTEND_URL=http://localhost:3000

# JWT Secret (CHANGE THIS!)
JWT_SECRET=your-super-secret-jwt-key-change-this-in-production

# Database Configuration
DATABASE_PATH=/app/data/imageportal.db

# Storage Configuration
NAS_STORAGE_PATH=/app/storage

# Default Admin User
DEFAULT_ADMIN_PASSWORD=admin123

# Application Information
APP_NAME=Image Portal
APP_VERSION=1.0.0
```

### Frontend Environment Variables
```bash
# API URL
VITE_API_URL=http://localhost:3001/api
```

## Security Considerations

1. **Change Default Passwords:** Update JWT_SECRET and DEFAULT_ADMIN_PASSWORD
2. **Firewall Rules:** Only allow access from trusted networks
3. **SSL/TLS:** Use HTTPS in production
4. **Regular Updates:** Keep Docker images updated
5. **Backup Strategy:** Regular database and file backups
6. **User Management:** Regularly review and update user accounts

## Monitoring & Maintenance

### Docker Commands
```bash
# View container status
sudo docker ps

# View logs
sudo docker logs image-portal-frontend
sudo docker logs image-portal-backend

# Restart containers
sudo docker-compose restart

# Update containers
sudo docker-compose pull
sudo docker-compose up -d
```

### Database Maintenance
```bash
# Access backend container
sudo docker exec -it image-portal-backend sh

# Create manual backup
curl -X POST http://localhost:3001/api/settings/backup \
  -H "Authorization: Bearer YOUR_TOKEN"

# Test storage connection
curl -X POST http://localhost:3001/api/settings/storage/test \
  -H "Authorization: Bearer YOUR_TOKEN"
```

### Backup Strategy
1. **Database Backups:** Automatic daily backups via API
2. **File Backups:** Regular backup of `/volume1/ImageLibrary`
3. **Configuration Backups:** Export Docker Compose configuration
4. **Version Control:** Keep application code in version control

## Troubleshooting

### Common Issues

1. **Port Conflicts:**
   - Change port mappings in docker-compose.yml
   - Check for other services using ports 3000/3001

2. **Permission Errors:**
   - Ensure proper folder permissions
   - Check Docker user permissions

3. **Database Issues:**
   - Verify database file permissions
   - Check disk space availability

4. **Storage Issues:**
   - Verify NAS storage mount points
   - Check available disk space

5. **Network Issues:**
   - Verify firewall settings
   - Check network connectivity

### Useful Commands

```bash
# View container logs
sudo docker logs -f image-portal-backend

# Access container shell
sudo docker exec -it image-portal-backend sh

# Check container resource usage
sudo docker stats

# Restart specific service
sudo docker-compose restart image-portal-backend

# View environment variables
sudo docker exec image-portal-backend env

# Test API connectivity
curl http://localhost:3001/api/health
```

## Performance Optimization

### For Large Deployments
1. **Database Optimization:** Consider PostgreSQL for large datasets
2. **Caching:** Implement Redis for session management
3. **Load Balancing:** Use nginx for multiple backend instances
4. **CDN:** Use CDN for static assets
5. **Monitoring:** Implement application monitoring

### Resource Requirements
- **Minimum:** 2GB RAM, 10GB storage
- **Recommended:** 4GB RAM, 50GB+ storage
- **CPU:** 2+ cores recommended for concurrent users

## Production Deployment Checklist

- [ ] Change default JWT secret
- [ ] Set secure admin password
- [ ] Configure SSL certificates
- [ ] Set up reverse proxy
- [ ] Configure firewall rules
- [ ] Set up monitoring
- [ ] Implement backup strategy
- [ ] Test all functionality
- [ ] Document access procedures
- [ ] Train users on system usage