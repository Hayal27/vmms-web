-- --------------------------------------------------------
-- Create config_audit_log table for tracking permission changes
-- --------------------------------------------------------

CREATE TABLE IF NOT EXISTS `config_audit_log` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `user_id` int(11) DEFAULT NULL,
  `action` varchar(50) NOT NULL COMMENT 'CREATE, UPDATE, DELETE',
  `entity_type` varchar(100) NOT NULL COMMENT 'MENU_ITEM, PERMISSION, ROLE_PERMISSIONS, PERMISSION_BULK',
  `entity_id` int(11) DEFAULT NULL,
  `category` varchar(100) DEFAULT 'permission-matrix',
  `description` text DEFAULT NULL,
  `changes` longtext DEFAULT NULL COMMENT 'JSON payload of changes',
  `ip_address` varchar(45) DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  PRIMARY KEY (`id`),
  KEY `idx_user_id` (`user_id`),
  KEY `idx_category` (`category`),
  KEY `idx_created_at` (`created_at`),
  KEY `idx_action` (`action`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
