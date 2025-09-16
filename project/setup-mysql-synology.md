# MySQL Setup for Image Portal on Synology NAS

## Prerequisites
- Synology NAS with DSM 7.0+
- MySQL Server installed from Package Center
- SSH access enabled

## Step 1: Install MySQL Server

1. **Open Package Center** on your Synology NAS
2. **Search for "MySQL"** and install **MySQL 8.0** or **MariaDB 10**
3. **Launch MySQL** and set up initial configuration:
   - Set root password
   - Configure port (default: 3306)
   - Enable remote access if needed

## Step 2: Create Database and User

### Option A: Using phpMyAdmin (Recommended)
1. **Install phpMyAdmin** from Package Center
2. **Access phpMyAdmin** via `http://your-nas-ip/phpMyAdmin`
3. **Login** with root credentials
4. **Create Database:**
   ```sql
   CREATE DATABASE image_portal CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
   ```
5. **Create User:**
   ```sql
   CREATE USER 'image_portal_user'@'%' IDENTIFIED BY 'your_secure_password';
   GRANT ALL PRIVILEGES ON image_portal.* TO 'image_portal_user'@'%';
   FLUSH PRIVILEGES;
   ```

### Option B: Using SSH/Command Line
1. **SSH into your NAS:**
   ```bash
   ssh admin@your-nas-ip
   ```
2. **Connect to MySQL:**
   ```bash
   mysql -u root -p
   ```
3. **Run the database setup:**
   ```sql
   CREATE DATABASE image_portal CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
   CREATE USER 'image_portal_user'@'%' IDENTIFIED BY 'your_secure_password';
   GRANT ALL PRIVILEGES ON image_portal.* TO 'image_portal_user'@'%';
   FLUSH PRIVILEGES;
   EXIT;
   ```

## Step 3: Import Database Schema

### Using phpMyAdmin:
1. **Select the `image_portal` database**
2. **Go to Import tab**
3. **Upload the `mysql-schema.sql` file**
4. **Click Go to execute**

### Using Command Line:
```bash
mysql -u image_portal_user -p image_portal < /path/to/mysql-schema.sql
```

## Step 4: Configure Application

1. **Copy environment file:**
   ```bash
   cp backend/env.mysql backend/.env
   ```

2. **Edit the environment file:**
   ```bash
   nano backend/.env
   ```

3. **Update database configuration:**
   ```bash
   # MySQL Database Configuration
   DB_HOST=localhost
   DB_PORT=3306
   DB_USER=image_portal_user
   DB_PASSWORD=your_secure_mysql_password
   DB_NAME=image_portal
   ```

## Step 5: Install MySQL Dependencies

```bash
cd backend
npm install mysql2
```

## Step 6: Update Server Configuration

Update your `server.js` to use MySQL instead of SQLite:

```javascript
// Replace SQLite import with MySQL
import { initDatabase, testConnection } from './database/mysql.js';

// In your server startup
const startServer = async () => {
  try {
    // Test MySQL connection
    await testConnection();
    
    // Initialize database
    await initDatabase();
    
    // Rest of your server startup code...
  } catch (error) {
    console.error('Failed to start server:', error);
    process.exit(1);
  }
};
```

## Step 7: Test the Setup

1. **Start the backend server:**
   ```bash
   cd backend
   npm start
   ```

2. **Test the API:**
   ```bash
   curl http://localhost:3001/api/health
   ```

3. **Test login:**
   ```bash
   curl -X POST http://localhost:3001/api/auth/login \
     -H "Content-Type: application/json" \
     -d '{"username":"admin","password":"admin123"}'
   ```

## Database Schema Overview

The MySQL database includes the following tables:

- **users** - User accounts and authentication
- **categories** - Hierarchical image categories
- **images** - Image metadata and file information
- **icons** - Icon metadata (if using icon features)
- **audit_logs** - Activity tracking and compliance
- **settings** - Application configuration

### Key Features:
- **Full-text search** on images (name, description, tags)
- **JSON columns** for flexible data storage (tags, formats, colors)
- **Foreign key constraints** for data integrity
- **Indexes** for optimal performance
- **Views** for common queries
- **Stored procedures** for complex operations
- **Triggers** for automatic updates

## Security Considerations

1. **Change default passwords:**
   - MySQL root password
   - Application database user password
   - JWT secret in environment file

2. **Network security:**
   - Configure firewall rules
   - Use SSL/TLS for database connections
   - Restrict database access to application only

3. **Regular maintenance:**
   - Monitor database performance
   - Regular backups
   - Update MySQL server

## Backup Strategy

### Automated Backups:
```bash
# Create backup script
#!/bin/bash
DATE=$(date +%Y%m%d_%H%M%S)
mysqldump -u image_portal_user -p image_portal > /volume1/backups/image_portal_$DATE.sql
```

### Restore from backup:
```bash
mysql -u image_portal_user -p image_portal < backup_file.sql
```

## Performance Optimization

### For Large Deployments:
1. **Increase MySQL memory limits**
2. **Optimize query indexes**
3. **Use connection pooling**
4. **Implement caching (Redis)**
5. **Regular database maintenance**

### MySQL Configuration Tuning:
```ini
# In MySQL configuration file
[mysqld]
innodb_buffer_pool_size = 1G
max_connections = 200
query_cache_size = 64M
```

## Troubleshooting

### Common Issues:

1. **Connection refused:**
   - Check MySQL service status
   - Verify port configuration
   - Check firewall settings

2. **Authentication failed:**
   - Verify username/password
   - Check user privileges
   - Ensure user can connect from application host

3. **Database not found:**
   - Verify database exists
   - Check database name in configuration
   - Ensure user has access to database

### Useful Commands:

```bash
# Check MySQL status
systemctl status mysql

# View MySQL logs
tail -f /var/log/mysql/error.log

# Connect to MySQL
mysql -u image_portal_user -p image_portal

# Show databases
SHOW DATABASES;

# Show tables
SHOW TABLES;

# Check table structure
DESCRIBE users;
```

## Migration from SQLite

If you're migrating from SQLite to MySQL:

1. **Export SQLite data:**
   ```bash
   sqlite3 imageportal.db .dump > sqlite_export.sql
   ```

2. **Convert SQLite dump to MySQL format:**
   - Remove SQLite-specific syntax
   - Convert data types
   - Update AUTOINCREMENT to AUTO_INCREMENT

3. **Import to MySQL:**
   ```bash
   mysql -u image_portal_user -p image_portal < converted_dump.sql
   ```

This setup provides a robust, scalable database solution for your Image Portal application on Synology NAS!

