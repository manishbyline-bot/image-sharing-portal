-- Image Portal MySQL Database Schema
-- Run this script to create the database and tables

-- Create database
CREATE DATABASE IF NOT EXISTS image_portal CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- Use the database
USE image_portal;

-- Users table
CREATE TABLE IF NOT EXISTS users (
    id VARCHAR(36) PRIMARY KEY,
    username VARCHAR(50) UNIQUE NOT NULL,
    email VARCHAR(100) UNIQUE NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    role ENUM('admin', 'contributor', 'viewer') NOT NULL,
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    last_login TIMESTAMP NULL,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    INDEX idx_username (username),
    INDEX idx_email (email),
    INDEX idx_role (role),
    INDEX idx_is_active (is_active)
);

-- Categories table
CREATE TABLE IF NOT EXISTS categories (
    id VARCHAR(36) PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    description TEXT,
    parent_id VARCHAR(36) NULL,
    level INT DEFAULT 0,
    path VARCHAR(500),
    image_count INT DEFAULT 0,
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    created_by VARCHAR(36),
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (parent_id) REFERENCES categories(id) ON DELETE SET NULL,
    FOREIGN KEY (created_by) REFERENCES users(id) ON DELETE SET NULL,
    INDEX idx_parent_id (parent_id),
    INDEX idx_level (level),
    INDEX idx_is_active (is_active),
    INDEX idx_name (name)
);

-- Images table
CREATE TABLE IF NOT EXISTS images (
    id VARCHAR(36) PRIMARY KEY,
    filename VARCHAR(255) NOT NULL,
    original_name VARCHAR(255) NOT NULL,
    file_type VARCHAR(100) NOT NULL,
    file_size BIGINT NOT NULL,
    width INT NULL,
    height INT NULL,
    orientation ENUM('portrait', 'landscape', 'square') NULL,
    tags JSON,
    category_id VARCHAR(36) NULL,
    uploaded_by VARCHAR(36) NOT NULL,
    uploaded_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    download_count INT DEFAULT 0,
    thumbnail_path VARCHAR(500),
    file_path VARCHAR(500) NOT NULL,
    source_file_path VARCHAR(500) NULL,
    description TEXT,
    is_active BOOLEAN DEFAULT TRUE,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (category_id) REFERENCES categories(id) ON DELETE SET NULL,
    FOREIGN KEY (uploaded_by) REFERENCES users(id) ON DELETE CASCADE,
    INDEX idx_category_id (category_id),
    INDEX idx_uploaded_by (uploaded_by),
    INDEX idx_uploaded_at (uploaded_at),
    INDEX idx_is_active (is_active),
    INDEX idx_file_type (file_type),
    INDEX idx_orientation (orientation),
    FULLTEXT idx_search (original_name, description)
);

-- Icons table
CREATE TABLE IF NOT EXISTS icons (
    id VARCHAR(36) PRIMARY KEY,
    filename VARCHAR(255) NOT NULL,
    original_name VARCHAR(255) NOT NULL,
    file_type VARCHAR(100) NOT NULL,
    file_size BIGINT NOT NULL,
    width INT NULL,
    height INT NULL,
    tags JSON,
    category_id VARCHAR(36) NULL,
    style ENUM('outline', 'filled', 'duotone', 'color', 'hand-drawn') NULL,
    uploaded_by VARCHAR(36) NOT NULL,
    uploaded_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    download_count INT DEFAULT 0,
    thumbnail_path VARCHAR(500),
    file_path VARCHAR(500) NOT NULL,
    formats JSON,
    colors JSON,
    description TEXT,
    is_active BOOLEAN DEFAULT TRUE,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (category_id) REFERENCES categories(id) ON DELETE SET NULL,
    FOREIGN KEY (uploaded_by) REFERENCES users(id) ON DELETE CASCADE,
    INDEX idx_category_id (category_id),
    INDEX idx_uploaded_by (uploaded_by),
    INDEX idx_uploaded_at (uploaded_at),
    INDEX idx_is_active (is_active),
    INDEX idx_style (style),
    FULLTEXT idx_search (original_name, description)
);

-- Audit logs table
CREATE TABLE IF NOT EXISTS audit_logs (
    id VARCHAR(36) PRIMARY KEY,
    action ENUM('upload', 'download', 'delete', 'login', 'logout', 'create_user', 'update_user', 'delete_user', 'create_category', 'update_category', 'delete_category', 'update_settings', 'backup_database', 'cleanup_audit_logs') NOT NULL,
    user_id VARCHAR(36) NULL,
    username VARCHAR(50) NULL,
    file_id VARCHAR(36) NULL,
    filename VARCHAR(255) NULL,
    details JSON NULL,
    ip_address VARCHAR(45) NULL,
    user_agent TEXT NULL,
    timestamp TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL,
    INDEX idx_user_id (user_id),
    INDEX idx_timestamp (timestamp),
    INDEX idx_action (action),
    INDEX idx_username (username)
);

-- Settings table
CREATE TABLE IF NOT EXISTS settings (
    `key` VARCHAR(100) PRIMARY KEY,
    value TEXT,
    description TEXT,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

-- Insert default admin user
INSERT IGNORE INTO users (id, username, email, password_hash, role, is_active) 
VALUES (
    'admin-001', 
    'admin', 
    'admin@company.com', 
    '$2a$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', -- password: admin123
    'admin', 
    TRUE
);

-- Insert default categories
INSERT IGNORE INTO categories (id, name, description, level, path, created_by) VALUES
('cat-001', 'Marketing', 'Marketing materials and campaigns', 0, 'Marketing', 'admin-001'),
('cat-002', 'Corporate', 'Corporate images and team photos', 0, 'Corporate', 'admin-001'),
('cat-003', 'Projects', 'Project-specific images and assets', 0, 'Projects', 'admin-001'),
('cat-004', 'Education', 'Educational materials and training content', 0, 'Education', 'admin-001'),
('cat-005', 'Diversity & Inclusion', 'Diversity and inclusion imagery', 0, 'Diversity & Inclusion', 'admin-001');

-- Insert default settings
INSERT IGNORE INTO settings (`key`, value, description) VALUES
('max_file_size', '52428800', 'Maximum file size in bytes (50MB)'),
('allowed_file_types', 'image/jpeg,image/png,image/gif,image/svg+xml,image/tiff,application/postscript,application/pdf,application/x-photoshop,application/illustrator,application/x-indesign', 'Allowed file types for upload'),
('thumbnail_size', '400', 'Thumbnail size in pixels'),
('storage_path', '/volume1/ImageLibrary', 'Storage path for uploaded files'),
('app_name', 'Image Portal', 'Application name'),
('app_version', '1.0.0', 'Application version');

-- Create views for easier querying
CREATE OR REPLACE VIEW user_stats AS
SELECT 
    u.id,
    u.username,
    u.email,
    u.role,
    u.created_at as account_created,
    u.last_login,
    COUNT(i.id) as total_uploads,
    COALESCE(SUM(i.file_size), 0) as total_size,
    COALESCE(SUM(i.download_count), 0) as total_downloads,
    MIN(i.uploaded_at) as first_upload,
    MAX(i.uploaded_at) as last_upload
FROM users u
LEFT JOIN images i ON u.id = i.uploaded_by AND i.is_active = TRUE
WHERE u.is_active = TRUE
GROUP BY u.id, u.username, u.email, u.role, u.created_at, u.last_login;

CREATE OR REPLACE VIEW category_stats AS
SELECT 
    c.id,
    c.name,
    c.description,
    c.level,
    c.path,
    COUNT(i.id) as total_images,
    COALESCE(SUM(i.file_size), 0) as total_size,
    COALESCE(AVG(i.file_size), 0) as avg_size,
    COUNT(DISTINCT i.uploaded_by) as unique_uploaders,
    MIN(i.uploaded_at) as first_upload,
    MAX(i.uploaded_at) as last_upload
FROM categories c
LEFT JOIN images i ON c.id = i.category_id AND i.is_active = TRUE
WHERE c.is_active = TRUE
GROUP BY c.id, c.name, c.description, c.level, c.path;

-- Create stored procedures for common operations
DELIMITER //

CREATE PROCEDURE IF NOT EXISTS GetRecentActivity(IN limit_count INT)
BEGIN
    SELECT 
        al.*,
        u.username as user_username
    FROM audit_logs al
    LEFT JOIN users u ON al.user_id = u.id
    ORDER BY al.timestamp DESC
    LIMIT limit_count;
END //

CREATE PROCEDURE IF NOT EXISTS GetAuditStats(IN days_back INT)
BEGIN
    DECLARE start_date TIMESTAMP;
    SET start_date = DATE_SUB(NOW(), INTERVAL days_back DAY);
    
    SELECT 
        action,
        COUNT(*) as count
    FROM audit_logs
    WHERE timestamp >= start_date
    GROUP BY action
    ORDER BY count DESC;
END //

CREATE PROCEDURE IF NOT EXISTS CleanupAuditLogs(IN days_to_keep INT)
BEGIN
    DECLARE cutoff_date TIMESTAMP;
    SET cutoff_date = DATE_SUB(NOW(), INTERVAL days_to_keep DAY);
    
    DELETE FROM audit_logs WHERE timestamp < cutoff_date;
    
    SELECT ROW_COUNT() as records_deleted;
END //

DELIMITER ;

-- Create triggers for automatic updates
DELIMITER //

CREATE TRIGGER IF NOT EXISTS update_category_count_after_insert
AFTER INSERT ON images
FOR EACH ROW
BEGIN
    IF NEW.category_id IS NOT NULL AND NEW.is_active = TRUE THEN
        UPDATE categories 
        SET image_count = image_count + 1 
        WHERE id = NEW.category_id;
    END IF;
END //

CREATE TRIGGER IF NOT EXISTS update_category_count_after_delete
AFTER UPDATE ON images
FOR EACH ROW
BEGIN
    IF OLD.is_active = TRUE AND NEW.is_active = FALSE AND OLD.category_id IS NOT NULL THEN
        UPDATE categories 
        SET image_count = image_count - 1 
        WHERE id = OLD.category_id;
    END IF;
END //

DELIMITER ;

-- Grant permissions (adjust as needed for your setup)
-- GRANT ALL PRIVILEGES ON image_portal.* TO 'image_portal_user'@'%' IDENTIFIED BY 'your_secure_password';
-- FLUSH PRIVILEGES;

-- Show completion message
SELECT 'Image Portal database schema created successfully!' as message;
