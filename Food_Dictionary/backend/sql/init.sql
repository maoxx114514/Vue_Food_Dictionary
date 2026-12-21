/* ============================================================
   一日食光 · food_dictionary 数据库初始化脚本
   目标数据库：MySQL 5.7.26（utf8mb4 / utf8mb4_general_ci）
   内容：建库 + 17 张表 + 外键/索引 + 初始数据（字典 41 项、
         19 个账号（含前台演示账号 admin/123456）、16 道菜品及食材/步骤/贴士、5 条食谱审核提交、
         标签、10 项系统设置、少量演示互动数据）
   说明：
   - 重复执行会先删除同名表再重建（DROP TABLE IF EXISTS），请只在
     新建的 food_dictionary 库中运行，不要对已有数据的库直接执行。
   - 所有表使用 InnoDB / utf8mb4；不含 MySQL 8.0 专属语法
     （未使用 utf8mb4_0900_*、CTE、窗口函数等）。
   - 默认密码（bcrypt）：管理员 admin/123456，演示用户 foodie01 等/123456；
     密保答案：番茄炒蛋。
   ============================================================ */

SET NAMES utf8mb4;

CREATE DATABASE IF NOT EXISTS `food_dictionary`
  DEFAULT CHARACTER SET utf8mb4
  COLLATE utf8mb4_general_ci;
USE `food_dictionary`;

SET FOREIGN_KEY_CHECKS = 0;

/* ---------- 删除旧表（按依赖关系从子到父） ---------- */
DROP TABLE IF EXISTS `user_browse_history`;
DROP TABLE IF EXISTS `user_favorite`;
DROP TABLE IF EXISTS `user_like`;
DROP TABLE IF EXISTS `sys_setting`;
DROP TABLE IF EXISTS `recipe_submission`;
DROP TABLE IF EXISTS `dish_tip`;
DROP TABLE IF EXISTS `dish_step`;
DROP TABLE IF EXISTS `dish_material`;
DROP TABLE IF EXISTS `dish_tag`;
DROP TABLE IF EXISTS `dish_scene`;
DROP TABLE IF EXISTS `dish_ingredient`;
DROP TABLE IF EXISTS `dish_category`;
DROP TABLE IF EXISTS `dish`;
DROP TABLE IF EXISTS `tag`;
DROP TABLE IF EXISTS `dictionary_item`;
DROP TABLE IF EXISTS `app_user`;
DROP TABLE IF EXISTS `admin_user`;

/* ---------- 1. 后台管理员 admin_user ---------- */
CREATE TABLE `admin_user` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT COMMENT '管理员ID',
  `username` VARCHAR(32) NOT NULL COMMENT '登录账号',
  `password_hash` VARCHAR(100) NOT NULL COMMENT 'bcrypt 密码哈希',
  `display_name` VARCHAR(32) NOT NULL DEFAULT '' COMMENT '显示名称',
  `role` VARCHAR(20) NOT NULL DEFAULT 'admin' COMMENT 'super_admin/editor/guest',
  `status` TINYINT(1) NOT NULL DEFAULT 1 COMMENT '1=启用 0=停用',
  `last_login_at` DATETIME NULL DEFAULT NULL COMMENT '最后登录时间',
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_admin_username` (`username`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci COMMENT='后台管理员';

/* ---------- 2. 前台用户 app_user ---------- */
CREATE TABLE `app_user` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT COMMENT '用户ID',
  `username` VARCHAR(32) NOT NULL COMMENT '登录账号（2~16位中文/字母/数字/下划线）',
  `password_hash` VARCHAR(100) NOT NULL COMMENT 'bcrypt 密码哈希',
  `nickname` VARCHAR(32) NOT NULL DEFAULT '' COMMENT '昵称（1~12字，注册时填写）',
  `avatar_type` TINYINT NOT NULL DEFAULT 1 COMMENT '1=预设SVG图标 2=图片URL',
  `avatar_value` VARCHAR(255) NOT NULL DEFAULT '👤' COMMENT '图标关键字或图片地址',
  `security_question` VARCHAR(100) NOT NULL DEFAULT '' COMMENT '密保问题',
  `security_answer_hash` VARCHAR(100) NOT NULL DEFAULT '' COMMENT '密保答案哈希',
  `status` TINYINT(1) NOT NULL DEFAULT 1 COMMENT '1=正常 0=禁用',
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_user_username` (`username`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci COMMENT='前台注册用户';

/* ---------- 3. 动态字典 dictionary_item ---------- */
CREATE TABLE `dictionary_item` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT COMMENT '字典项ID',
  `dim` ENUM('categories','flavors','dish_types','ingredients','scenes') NOT NULL COMMENT '维度：分类/口味/菜品类型/主要食材/适用场景',
  `name` VARCHAR(20) NOT NULL COMMENT '选项名称',
  `status` ENUM('approved','pending','disabled','rejected') NOT NULL DEFAULT 'pending' COMMENT '已通过/待审核/已停用/已驳回',
  `sort` INT NOT NULL DEFAULT 0 COMMENT '排序（小的在前）',
  `description` VARCHAR(200) NOT NULL DEFAULT '' COMMENT '说明',
  `slot` ENUM('staple','meat','veg','soup','dessert','other') NULL DEFAULT NULL COMMENT '仅菜品类型：推荐角色',
  `is_seafood` TINYINT(1) NOT NULL DEFAULT 0 COMMENT '仅食材：是否海鲜（不要海鲜忌口用）',
  `created_via` ENUM('system','user','admin') NOT NULL DEFAULT 'system' COMMENT '来源',
  `created_by_user_id` INT UNSIGNED NULL DEFAULT NULL COMMENT '前台提交用户',
  `reviewed_by_admin_id` INT UNSIGNED NULL DEFAULT NULL COMMENT '审核管理员',
  `reject_reason` VARCHAR(255) NULL DEFAULT NULL COMMENT '驳回原因',
  `reviewed_at` DATETIME NULL DEFAULT NULL COMMENT '审核时间',
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_dict_dim_name` (`dim`,`name`),
  KEY `idx_dict_dim_status_sort` (`dim`,`status`,`sort`),
  CONSTRAINT `fk_dict_created_by` FOREIGN KEY (`created_by_user_id`) REFERENCES `app_user` (`id`) ON DELETE SET NULL,
  CONSTRAINT `fk_dict_reviewed_by` FOREIGN KEY (`reviewed_by_admin_id`) REFERENCES `admin_user` (`id`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci COMMENT='动态字典（分类/口味/菜品类型/主要食材/适用场景）';

/* ---------- 4. 自由标签 tag ---------- */
CREATE TABLE `tag` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `name` VARCHAR(20) NOT NULL COMMENT '标签名（如 高蛋白、下饭）',
  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_tag_name` (`name`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci COMMENT='菜品自由标签';

/* ---------- 5. 菜品 dish ---------- */
CREATE TABLE `dish` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `name` VARCHAR(50) NOT NULL COMMENT '菜名',
  `emoji` VARCHAR(16) NOT NULL DEFAULT '' COMMENT '本地SVG图标关键字（存原 emoji 字符，前端映射为本地SVG）',
  `image_url` VARCHAR(500) NOT NULL DEFAULT '' COMMENT '菜品图片URL（空则显示emoji图标）',
  `flavor_id` INT UNSIGNED NOT NULL COMMENT '口味字典ID（dim=flavors）',
  `type_id` INT UNSIGNED NOT NULL COMMENT '菜品类型字典ID（dim=dish_types，含slot）',
  `difficulty` VARCHAR(8) NOT NULL DEFAULT '简单' COMMENT '简单/中等/困难',
  `spicy` TINYINT UNSIGNED NOT NULL DEFAULT 0 COMMENT '辣度 0=不辣 1=微辣 2=中辣 3=特辣',
  `price` DECIMAL(8,2) NOT NULL DEFAULT 0.00 COMMENT '参考价格（元/份）',
  `kcal` INT UNSIGNED NOT NULL DEFAULT 0 COMMENT '热量 kcal',
  `minutes` INT UNSIGNED NOT NULL DEFAULT 0 COMMENT '耗时（分钟）',
  `time_text` VARCHAR(30) NOT NULL DEFAULT '' COMMENT '耗时展示文字，如 约30分钟',
  `badge` VARCHAR(30) NOT NULL DEFAULT '' COMMENT '角标，如 早餐/15分钟',
  `is_on_shelf` TINYINT(1) NOT NULL DEFAULT 1 COMMENT '1=上架 0=下架',
  `source_submission_id` INT UNSIGNED NULL DEFAULT NULL COMMENT '审核通过来源的食谱提交ID',
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_dish_name` (`name`),
  UNIQUE KEY `uk_dish_source_submission` (`source_submission_id`),
  KEY `idx_dish_shelf` (`is_on_shelf`),
  KEY `idx_dish_flavor` (`flavor_id`),
  KEY `idx_dish_type` (`type_id`),
  KEY `idx_dish_minutes` (`minutes`),
  CONSTRAINT `fk_dish_flavor` FOREIGN KEY (`flavor_id`) REFERENCES `dictionary_item` (`id`) ON DELETE RESTRICT,
  CONSTRAINT `fk_dish_type` FOREIGN KEY (`type_id`) REFERENCES `dictionary_item` (`id`) ON DELETE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci COMMENT='菜品库';

/* ---------- 6. 菜品 → 字典 多对多关系（分类/主要食材/适用场景） ---------- */
CREATE TABLE `dish_category` (
  `dish_id` INT UNSIGNED NOT NULL,
  `dict_item_id` INT UNSIGNED NOT NULL COMMENT '字典ID（dim=categories）',
  PRIMARY KEY (`dish_id`,`dict_item_id`),
  KEY `idx_dc_item` (`dict_item_id`),
  CONSTRAINT `fk_dc_dish` FOREIGN KEY (`dish_id`) REFERENCES `dish` (`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_dc_item` FOREIGN KEY (`dict_item_id`) REFERENCES `dictionary_item` (`id`) ON DELETE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci COMMENT='菜品-分类';

CREATE TABLE `dish_ingredient` (
  `dish_id` INT UNSIGNED NOT NULL,
  `dict_item_id` INT UNSIGNED NOT NULL COMMENT '字典ID（dim=ingredients）',
  PRIMARY KEY (`dish_id`,`dict_item_id`),
  KEY `idx_di_item` (`dict_item_id`),
  CONSTRAINT `fk_di_dish` FOREIGN KEY (`dish_id`) REFERENCES `dish` (`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_di_item` FOREIGN KEY (`dict_item_id`) REFERENCES `dictionary_item` (`id`) ON DELETE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci COMMENT='菜品-主要食材';

CREATE TABLE `dish_scene` (
  `dish_id` INT UNSIGNED NOT NULL,
  `dict_item_id` INT UNSIGNED NOT NULL COMMENT '字典ID（dim=scenes）',
  PRIMARY KEY (`dish_id`,`dict_item_id`),
  KEY `idx_ds_item` (`dict_item_id`),
  CONSTRAINT `fk_ds_dish` FOREIGN KEY (`dish_id`) REFERENCES `dish` (`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_ds_item` FOREIGN KEY (`dict_item_id`) REFERENCES `dictionary_item` (`id`) ON DELETE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci COMMENT='菜品-适用场景';

/* ---------- 7. 菜品 → 标签 ---------- */
CREATE TABLE `dish_tag` (
  `dish_id` INT UNSIGNED NOT NULL,
  `tag_id` INT UNSIGNED NOT NULL,
  `sort_no` INT NOT NULL DEFAULT 0,
  PRIMARY KEY (`dish_id`,`tag_id`),
  KEY `idx_dt_tag` (`tag_id`),
  CONSTRAINT `fk_dt_dish` FOREIGN KEY (`dish_id`) REFERENCES `dish` (`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_dt_tag` FOREIGN KEY (`tag_id`) REFERENCES `tag` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci COMMENT='菜品-标签';

/* ---------- 8. 教学内容：所需食材 / 烹饪步骤 / 小贴士 ---------- */
CREATE TABLE `dish_material` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `dish_id` INT UNSIGNED NOT NULL,
  `name` VARCHAR(60) NOT NULL COMMENT '食材名称',
  `amount` VARCHAR(30) NOT NULL DEFAULT '' COMMENT '用量',
  `sort_no` INT NOT NULL DEFAULT 0,
  PRIMARY KEY (`id`),
  KEY `idx_mat_dish` (`dish_id`,`sort_no`),
  CONSTRAINT `fk_mat_dish` FOREIGN KEY (`dish_id`) REFERENCES `dish` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci COMMENT='菜品所需食材';

CREATE TABLE `dish_step` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `dish_id` INT UNSIGNED NOT NULL,
  `step_no` INT NOT NULL COMMENT '第几步（从1开始）',
  `content` VARCHAR(500) NOT NULL COMMENT '步骤内容',
  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_step_dish_no` (`dish_id`,`step_no`),
  CONSTRAINT `fk_step_dish` FOREIGN KEY (`dish_id`) REFERENCES `dish` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci COMMENT='菜品烹饪步骤（可自定义多步）';

CREATE TABLE `dish_tip` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `dish_id` INT UNSIGNED NOT NULL,
  `sort_no` INT NOT NULL DEFAULT 0,
  `content` VARCHAR(500) NOT NULL COMMENT '贴士内容',
  PRIMARY KEY (`id`),
  KEY `idx_tip_dish` (`dish_id`,`sort_no`),
  CONSTRAINT `fk_tip_dish` FOREIGN KEY (`dish_id`) REFERENCES `dish` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci COMMENT='菜品小贴士';

/* ---------- 9. 食谱审核提交 recipe_submission ---------- */
CREATE TABLE `recipe_submission` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `submitter_user_id` INT UNSIGNED NOT NULL COMMENT '提交用户',
  `status` ENUM('pending','approved','rejected') NOT NULL DEFAULT 'pending' COMMENT '待审核/已通过/已驳回',
  `name` VARCHAR(50) NOT NULL COMMENT '食谱名称',
  `emoji` VARCHAR(16) NOT NULL DEFAULT '' COMMENT 'SVG图标关键字',
  `image_url` VARCHAR(500) NOT NULL DEFAULT '' COMMENT '图片URL',
  `flavor_id` INT UNSIGNED NULL DEFAULT NULL,
  `type_id` INT UNSIGNED NULL DEFAULT NULL,
  `difficulty` VARCHAR(8) NOT NULL DEFAULT '简单',
  `spicy` TINYINT UNSIGNED NOT NULL DEFAULT 0,
  `price` DECIMAL(8,2) NOT NULL DEFAULT 0.00,
  `kcal` INT UNSIGNED NOT NULL DEFAULT 0,
  `minutes` INT UNSIGNED NOT NULL DEFAULT 0,
  `time_text` VARCHAR(30) NOT NULL DEFAULT '',
  `badge` VARCHAR(30) NOT NULL DEFAULT '',
  `cats_json` JSON NOT NULL COMMENT '分类名称快照（JSON数组）',
  `ingredients_json` JSON NOT NULL COMMENT '主要食材名称快照',
  `scenes_json` JSON NOT NULL COMMENT '适用场景名称快照',
  `tags_json` JSON NOT NULL COMMENT '标签快照',
  `materials_json` JSON NOT NULL COMMENT '所需食材快照 ["鸡胸肉 150g", ...]',
  `steps_json` JSON NOT NULL COMMENT '烹饪步骤快照',
  `tips_json` JSON NOT NULL COMMENT '小贴士快照',
  `reject_reason` VARCHAR(500) NULL DEFAULT NULL COMMENT '驳回原因',
  `reviewed_by_admin_id` INT UNSIGNED NULL DEFAULT NULL,
  `submitted_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `reviewed_at` DATETIME NULL DEFAULT NULL,
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  `approved_dish_id` INT UNSIGNED NULL DEFAULT NULL COMMENT '审核通过后生成的菜品ID',
  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_rs_approved_dish` (`approved_dish_id`),
  KEY `idx_rs_status_submitted` (`status`,`submitted_at`),
  KEY `idx_rs_submitter_status` (`submitter_user_id`,`status`),
  CONSTRAINT `fk_rs_user` FOREIGN KEY (`submitter_user_id`) REFERENCES `app_user` (`id`) ON DELETE RESTRICT,
  CONSTRAINT `fk_rs_reviewer` FOREIGN KEY (`reviewed_by_admin_id`) REFERENCES `admin_user` (`id`) ON DELETE SET NULL,
  CONSTRAINT `fk_rs_flavor` FOREIGN KEY (`flavor_id`) REFERENCES `dictionary_item` (`id`) ON DELETE SET NULL,
  CONSTRAINT `fk_rs_type` FOREIGN KEY (`type_id`) REFERENCES `dictionary_item` (`id`) ON DELETE SET NULL,
  CONSTRAINT `fk_rs_approved_dish` FOREIGN KEY (`approved_dish_id`) REFERENCES `dish` (`id`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci COMMENT='用户上传食谱审核提交（含内容快照）';

/* 菜品 ← 审核提交 反向关联（可在审核通过时回填 source_submission_id） */
ALTER TABLE `dish`
  ADD CONSTRAINT `fk_dish_source_submission` FOREIGN KEY (`source_submission_id`) REFERENCES `recipe_submission` (`id`) ON DELETE SET NULL;

/* ---------- 10. 用户互动：点赞 / 收藏 / 浏览记录 ---------- */
CREATE TABLE `user_like` (
  `user_id` INT UNSIGNED NOT NULL,
  `dish_id` INT UNSIGNED NOT NULL,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`user_id`,`dish_id`),
  KEY `idx_like_dish` (`dish_id`),
  CONSTRAINT `fk_like_user` FOREIGN KEY (`user_id`) REFERENCES `app_user` (`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_like_dish` FOREIGN KEY (`dish_id`) REFERENCES `dish` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci COMMENT='用户点赞';

CREATE TABLE `user_favorite` (
  `user_id` INT UNSIGNED NOT NULL,
  `dish_id` INT UNSIGNED NOT NULL,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`user_id`,`dish_id`),
  KEY `idx_fav_dish` (`dish_id`),
  CONSTRAINT `fk_fav_user` FOREIGN KEY (`user_id`) REFERENCES `app_user` (`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_fav_dish` FOREIGN KEY (`dish_id`) REFERENCES `dish` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci COMMENT='用户收藏';

CREATE TABLE `user_browse_history` (
  `user_id` INT UNSIGNED NOT NULL,
  `dish_id` INT UNSIGNED NOT NULL,
  `viewed_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT '最近浏览时间',
  PRIMARY KEY (`user_id`,`dish_id`),
  KEY `idx_history_user_time` (`user_id`,`viewed_at`),
  CONSTRAINT `fk_hist_user` FOREIGN KEY (`user_id`) REFERENCES `app_user` (`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_hist_dish` FOREIGN KEY (`dish_id`) REFERENCES `dish` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci COMMENT='用户浏览记录（每道菜一行，重复浏览更新时间；保留最新10条）';

/* ---------- 11. 系统设置 sys_setting ---------- */
CREATE TABLE `sys_setting` (
  `setting_key` VARCHAR(50) NOT NULL COMMENT '配置键，如 siteName',
  `label` VARCHAR(50) NOT NULL DEFAULT '' COMMENT '显示名称',
  `setting_value` TEXT NOT NULL COMMENT '配置值（布尔存 true/false）',
  `value_type` VARCHAR(10) NOT NULL DEFAULT 'input' COMMENT 'input/select/number/switch',
  `options_json` JSON NULL DEFAULT NULL COMMENT '下拉选项（JSON数组）',
  `sort` INT NOT NULL DEFAULT 0,
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`setting_key`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci COMMENT='系统设置';

SET FOREIGN_KEY_CHECKS = 1;

/* ================= 初始数据 ================= */
INSERT INTO `admin_user` (`id`, `username`, `password_hash`, `display_name`, `role`, `status`, `last_login_at`, `created_at`) VALUES
  (1, 'admin', '$2b$10$E8mmMJWg7/4LbkGhpsT8AO98WqXTkuGiBXR6cZM6GImwdlxjtclzi', '董重阳', 'super_admin', 1, '2026-12-14 20:10:32', '2026-12-01 09:00:00'),
  (2, 'editor', '$2b$10$E8mmMJWg7/4LbkGhpsT8AO98WqXTkuGiBXR6cZM6GImwdlxjtclzi', '运营小张', 'editor', 1, '2026-12-12 09:24:10', '2026-12-01 09:00:00'),
  (3, 'guest', '$2b$10$E8mmMJWg7/4LbkGhpsT8AO98WqXTkuGiBXR6cZM6GImwdlxjtclzi', '访客', 'guest', 0, NULL, '2026-12-01 09:00:00');INSERT INTO `app_user` (`id`, `username`, `password_hash`, `nickname`, `avatar_type`, `avatar_value`, `security_question`, `security_answer_hash`, `status`, `created_at`, `updated_at`) VALUES
  (1, 'foodie01', '$2b$10$E8mmMJWg7/4LbkGhpsT8AO98WqXTkuGiBXR6cZM6GImwdlxjtclzi', '爱做饭的小林', 1, '👤', '你最喜欢的菜是什么？', '$2b$10$8GglqoCi8ye2PimqFB/dkO73ehM7Zeg2Nx4nUG2orBaQyrAZ3ecxO', 1, '2026-12-10 09:00:00', '2026-12-10 09:00:00'),
  (2, 'gaogao', '$2b$10$E8mmMJWg7/4LbkGhpsT8AO98WqXTkuGiBXR6cZM6GImwdlxjtclzi', '高一点', 1, '👤', '你最喜欢的菜是什么？', '$2b$10$8GglqoCi8ye2PimqFB/dkO73ehM7Zeg2Nx4nUG2orBaQyrAZ3ecxO', 1, '2026-12-11 09:00:00', '2026-12-11 09:00:00'),
  (3, 'liuyang', '$2b$10$E8mmMJWg7/4LbkGhpsT8AO98WqXTkuGiBXR6cZM6GImwdlxjtclzi', '刘洋', 1, '👤', '你最喜欢的菜是什么？', '$2b$10$8GglqoCi8ye2PimqFB/dkO73ehM7Zeg2Nx4nUG2orBaQyrAZ3ecxO', 1, '2026-12-12 09:00:00', '2026-12-12 09:00:00'),
  (4, 'mimi', '$2b$10$E8mmMJWg7/4LbkGhpsT8AO98WqXTkuGiBXR6cZM6GImwdlxjtclzi', '咪咪', 1, '👤', '你最喜欢的菜是什么？', '$2b$10$8GglqoCi8ye2PimqFB/dkO73ehM7Zeg2Nx4nUG2orBaQyrAZ3ecxO', 1, '2026-12-13 09:00:00', '2026-12-13 09:00:00'),
  (5, 'zhangsan', '$2b$10$E8mmMJWg7/4LbkGhpsT8AO98WqXTkuGiBXR6cZM6GImwdlxjtclzi', '张三', 1, '👤', '你最喜欢的菜是什么？', '$2b$10$8GglqoCi8ye2PimqFB/dkO73ehM7Zeg2Nx4nUG2orBaQyrAZ3ecxO', 1, '2026-12-14 09:00:00', '2026-12-14 09:00:00'),
  (6, 'admin', '$2b$10$E8mmMJWg7/4LbkGhpsT8AO98WqXTkuGiBXR6cZM6GImwdlxjtclzi', 'admin', 1, '👤', '你最喜欢的菜是什么？', '$2b$10$8GglqoCi8ye2PimqFB/dkO73ehM7Zeg2Nx4nUG2orBaQyrAZ3ecxO', 1, '2026-12-15 09:00:00', '2026-12-15 09:00:00');INSERT INTO `dictionary_item` (`id`, `dim`, `name`, `status`, `sort`, `description`, `slot`, `is_seafood`, `created_via`, `created_by_user_id`, `reviewed_by_admin_id`, `reject_reason`, `reviewed_at`, `created_at`, `updated_at`) VALUES
  (1, 'categories', '减脂', 'approved', 1, '低脂高蛋白，健身人群优先', NULL, 0, 'system', NULL, NULL, NULL, NULL, '2026-12-14 20:00:00', '2026-12-14 20:00:00'),
  (2, 'categories', '清淡', 'approved', 2, '少油少盐，口味清淡', NULL, 0, 'system', NULL, NULL, NULL, NULL, '2026-12-14 20:00:00', '2026-12-14 20:00:00'),
  (3, 'categories', '快手早餐', 'approved', 3, '10 分钟就能搞定', NULL, 0, 'system', NULL, NULL, NULL, NULL, '2026-12-14 20:00:00', '2026-12-14 20:00:00'),
  (4, 'categories', '香辣', 'approved', 4, '重口下饭', NULL, 0, 'system', NULL, NULL, NULL, NULL, '2026-12-14 20:00:00', '2026-12-14 20:00:00'),
  (5, 'categories', '汤品', 'approved', 5, '暖胃、适合秋冬', NULL, 0, 'system', NULL, NULL, NULL, NULL, '2026-12-14 20:00:00', '2026-12-14 20:00:00'),
  (6, 'categories', '甜品', 'approved', 6, '下午茶与饭后甜点', NULL, 0, 'system', NULL, NULL, NULL, NULL, '2026-12-14 20:00:00', '2026-12-14 20:00:00'),
  (7, 'categories', '一人食', 'pending', 7, '一人份量的快手套餐', NULL, 0, 'user', 1, NULL, NULL, NULL, '2026-12-18 19:05:00', '2026-12-18 19:05:00'),
  (8, 'flavors', '清淡', 'approved', 1, '少油少盐，突出食材本味', NULL, 0, 'system', NULL, NULL, NULL, NULL, '2026-12-14 20:00:00', '2026-12-14 20:00:00'),
  (9, 'flavors', '咸鲜', 'approved', 2, '咸香鲜美，家常主流口味', NULL, 0, 'system', NULL, NULL, NULL, NULL, '2026-12-14 20:00:00', '2026-12-14 20:00:00'),
  (10, 'flavors', '酸甜', 'approved', 3, '酸甜开胃', NULL, 0, 'system', NULL, NULL, NULL, NULL, '2026-12-14 20:00:00', '2026-12-14 20:00:00'),
  (11, 'flavors', '香辣', 'approved', 4, '香辣过瘾，下饭首选', NULL, 0, 'system', NULL, NULL, NULL, NULL, '2026-12-14 20:00:00', '2026-12-14 20:00:00'),
  (12, 'flavors', '甜香', 'approved', 5, '香甜软糯', NULL, 0, 'system', NULL, NULL, NULL, NULL, '2026-12-14 20:00:00', '2026-12-14 20:00:00'),
  (13, 'flavors', '麻辣', 'pending', 6, '花椒和辣椒激发的麻香味', NULL, 0, 'user', 1, NULL, NULL, NULL, '2026-12-18 19:06:00', '2026-12-18 19:06:00'),
  (14, 'flavors', '酸辣', 'rejected', 7, '又酸又辣', NULL, 0, 'user', 1, 1, '和「酸甜」「香辣」有重叠，等有对应菜品后再开放', '2026-12-17 11:00:00', '2026-12-17 10:20:00', '2026-12-17 11:00:00'),
  (15, 'flavors', '蒜香', 'disabled', 8, '此前上线过，暂时停用', NULL, 0, 'system', NULL, 1, NULL, '2026-12-16 15:00:00', '2026-12-10 09:00:00', '2026-12-16 15:00:00'),
  (16, 'dish_types', '主食', 'approved', 1, '米饭、面、粥等', 'staple', 0, 'system', NULL, NULL, NULL, NULL, '2026-12-14 20:00:00', '2026-12-14 20:00:00'),
  (17, 'dish_types', '荤菜', 'approved', 2, '以肉、蛋、水产为主的菜', 'meat', 0, 'system', NULL, NULL, NULL, NULL, '2026-12-14 20:00:00', '2026-12-14 20:00:00'),
  (18, 'dish_types', '素菜', 'approved', 3, '以蔬菜、豆制品为主的菜', 'veg', 0, 'system', NULL, NULL, NULL, NULL, '2026-12-14 20:00:00', '2026-12-14 20:00:00'),
  (19, 'dish_types', '汤品', 'approved', 4, '各种汤羹', 'soup', 0, 'system', NULL, NULL, NULL, NULL, '2026-12-14 20:00:00', '2026-12-14 20:00:00'),
  (20, 'dish_types', '甜品', 'approved', 5, '甜点 / 饮品', 'dessert', 0, 'system', NULL, NULL, NULL, NULL, '2026-12-14 20:00:00', '2026-12-14 20:00:00'),
  (21, 'dish_types', '卤味', 'pending', 6, '卤制的荤菜，如卤牛肉、卤鸡腿', 'meat', 0, 'user', 1, NULL, NULL, NULL, '2026-12-18 19:07:00', '2026-12-18 19:07:00'),
  (22, 'ingredients', '鸡肉', 'approved', 1, '', NULL, 0, 'system', NULL, NULL, NULL, NULL, '2026-12-14 20:00:00', '2026-12-14 20:00:00'),
  (23, 'ingredients', '畜肉', 'approved', 2, '', NULL, 0, 'system', NULL, NULL, NULL, NULL, '2026-12-14 20:00:00', '2026-12-14 20:00:00'),
  (24, 'ingredients', '水产', 'approved', 3, '', NULL, 1, 'system', NULL, NULL, NULL, NULL, '2026-12-14 20:00:00', '2026-12-14 20:00:00'),
  (25, 'ingredients', '蛋类', 'approved', 4, '', NULL, 0, 'system', NULL, NULL, NULL, NULL, '2026-12-14 20:00:00', '2026-12-14 20:00:00'),
  (26, 'ingredients', '奶制品', 'approved', 5, '', NULL, 0, 'system', NULL, NULL, NULL, NULL, '2026-12-14 20:00:00', '2026-12-14 20:00:00'),
  (27, 'ingredients', '豆类', 'approved', 6, '', NULL, 0, 'system', NULL, NULL, NULL, NULL, '2026-12-14 20:00:00', '2026-12-14 20:00:00'),
  (28, 'ingredients', '蔬菜', 'approved', 7, '', NULL, 0, 'system', NULL, NULL, NULL, NULL, '2026-12-14 20:00:00', '2026-12-14 20:00:00'),
  (29, 'ingredients', '菌菇', 'approved', 8, '', NULL, 0, 'system', NULL, NULL, NULL, NULL, '2026-12-14 20:00:00', '2026-12-14 20:00:00'),
  (30, 'ingredients', '主食', 'approved', 9, '', NULL, 0, 'system', NULL, NULL, NULL, NULL, '2026-12-14 20:00:00', '2026-12-14 20:00:00'),
  (31, 'ingredients', '薯类', 'approved', 10, '', NULL, 0, 'system', NULL, NULL, NULL, NULL, '2026-12-14 20:00:00', '2026-12-14 20:00:00'),
  (32, 'ingredients', '海鲜', 'pending', 11, '鱼、虾、蟹、贝等海产', NULL, 1, 'user', 1, NULL, NULL, NULL, '2026-12-18 19:08:00', '2026-12-18 19:08:00'),
  (33, 'scenes', '早餐', 'approved', 1, '', NULL, 0, 'system', NULL, NULL, NULL, NULL, '2026-12-14 20:00:00', '2026-12-14 20:00:00'),
  (34, 'scenes', '午餐', 'approved', 2, '', NULL, 0, 'system', NULL, NULL, NULL, NULL, '2026-12-14 20:00:00', '2026-12-14 20:00:00'),
  (35, 'scenes', '晚餐', 'approved', 3, '', NULL, 0, 'system', NULL, NULL, NULL, NULL, '2026-12-14 20:00:00', '2026-12-14 20:00:00'),
  (36, 'scenes', '夜宵', 'approved', 4, '', NULL, 0, 'system', NULL, NULL, NULL, NULL, '2026-12-14 20:00:00', '2026-12-14 20:00:00'),
  (37, 'scenes', '下午茶', 'approved', 5, '', NULL, 0, 'system', NULL, NULL, NULL, NULL, '2026-12-14 20:00:00', '2026-12-14 20:00:00'),
  (38, 'scenes', '下饭', 'approved', 6, '', NULL, 0, 'system', NULL, NULL, NULL, NULL, '2026-12-14 20:00:00', '2026-12-14 20:00:00'),
  (39, 'scenes', '减脂', 'approved', 7, '', NULL, 0, 'system', NULL, NULL, NULL, NULL, '2026-12-14 20:00:00', '2026-12-14 20:00:00'),
  (40, 'scenes', '宴客', 'approved', 8, '', NULL, 0, 'system', NULL, NULL, NULL, NULL, '2026-12-14 20:00:00', '2026-12-14 20:00:00'),
  (41, 'scenes', '聚会', 'pending', 9, '朋友聚餐、家庭聚会', NULL, 0, 'user', 1, NULL, NULL, NULL, '2026-12-18 19:09:00', '2026-12-18 19:09:00');INSERT INTO `tag` (`id`, `name`) VALUES
  (1, '减脂'),
  (2, '高蛋白'),
  (3, '高纤维'),
  (4, '低脂'),
  (5, '暖胃'),
  (6, '家常'),
  (7, '低卡'),
  (8, '浓香'),
  (9, '暖甜'),
  (10, '秋冬'),
  (11, '重口'),
  (12, '下饭'),
  (13, '爽脆'),
  (14, '麻香'),
  (15, '奶香'),
  (16, '微甜'),
  (17, '抹茶'),
  (18, '甜品'),
  (19, '西式');INSERT INTO `dish` (`id`, `name`, `emoji`, `image_url`, `flavor_id`, `type_id`, `difficulty`, `spicy`, `price`, `kcal`, `minutes`, `time_text`, `badge`, `is_on_shelf`, `source_submission_id`, `created_at`, `updated_at`) VALUES
  (1, '香煎鸡胸杂粮碗', '🍗', '', 9, 16, '中等', 0, 28, 380, 30, '约30分钟', '10分钟', 1, NULL, '2026-12-14 20:00:00', '2026-12-14 20:00:00'),
  (2, '番茄鸡蛋面', '🍜', '', 10, 16, '简单', 0, 18, 380, 30, '约30分钟', '早餐', 1, NULL, '2026-12-14 20:00:00', '2026-12-14 20:00:00'),
  (3, '冬瓜虾仁汤', '🍤', '', 8, 19, '简单', 0, 22, 86, 20, '约20分钟', '早餐', 1, NULL, '2026-12-14 20:00:00', '2026-12-14 20:00:00'),
  (4, '紫薯燕麦粥', '🍠', '', 12, 16, '简单', 0, 12, 230, 20, '约20分钟', '早餐', 1, NULL, '2026-12-14 20:00:00', '2026-12-14 20:00:00'),
  (5, '清蒸鲈鱼', '🐟', '', 8, 17, '中等', 0, 48, 210, 25, '约25分钟', '晚餐', 1, NULL, '2026-12-14 20:00:00', '2026-12-14 20:00:00'),
  (6, '玉米排骨汤', '🌽', '', 8, 19, '困难', 0, 38, 320, 60, '约60分钟', '60分钟', 1, NULL, '2026-12-14 20:00:00', '2026-12-14 20:00:00'),
  (7, '蒜蓉西兰花', '🥦', '', 8, 18, '简单', 0, 16, 120, 15, '约15分钟', '15分钟', 1, NULL, '2026-12-14 20:00:00', '2026-12-14 20:00:00'),
  (8, '番茄牛腩汤', '🍲', '', 10, 19, '困难', 0, 46, 410, 90, '约90分钟', '90分钟', 0, NULL, '2026-12-14 20:00:00', '2026-12-14 20:00:00'),
  (9, '桂花酒酿圆子', '🍡', '', 12, 20, '中等', 0, 14, 220, 25, '约25分钟', '甜品', 1, NULL, '2026-12-14 20:00:00', '2026-12-14 20:00:00'),
  (10, '麻辣香锅', '🌶️', '', 11, 17, '中等', 3, 42, 660, 25, '约25分钟', '25分钟', 1, NULL, '2026-12-14 20:00:00', '2026-12-14 20:00:00'),
  (11, '酸辣土豆丝', '🥔', '', 11, 18, '简单', 2, 14, 180, 10, '约10分钟', '10分钟', 1, NULL, '2026-12-14 20:00:00', '2026-12-14 20:00:00'),
  (12, '小炒黄牛肉', '🥩', '', 11, 17, '中等', 2, 45, 520, 20, '约20分钟', '20分钟', 1, NULL, '2026-12-14 20:00:00', '2026-12-14 20:00:00'),
  (13, '麻婆豆腐', '🍛', '', 11, 17, '中等', 2, 20, 320, 15, '约15分钟', '15分钟', 0, NULL, '2026-12-14 20:00:00', '2026-12-14 20:00:00'),
  (14, '红豆双皮奶', '🍮', '', 12, 20, '中等', 0, 16, 260, 40, '约40分钟', '甜品', 1, NULL, '2026-12-14 20:00:00', '2026-12-14 20:00:00'),
  (15, '抹茶红豆卷', '🍥', '', 12, 20, '困难', 0, 22, 300, 50, '约50分钟', '甜品', 1, NULL, '2026-12-14 20:00:00', '2026-12-14 20:00:00'),
  (16, '焦糖布丁', '🍮', '', 12, 20, '中等', 0, 18, 240, 35, '约35分钟', '甜品', 1, NULL, '2026-12-14 20:00:00', '2026-12-14 20:00:00');INSERT INTO `dish_category` (`dish_id`, `dict_item_id`) VALUES
  (1, 1),
  (2, 1),
  (2, 3),
  (3, 1),
  (3, 5),
  (4, 1),
  (4, 3),
  (5, 2),
  (6, 2),
  (6, 5),
  (7, 2),
  (7, 3),
  (8, 2),
  (8, 5),
  (9, 5),
  (9, 6),
  (10, 4),
  (11, 4),
  (11, 3),
  (12, 4),
  (13, 4),
  (14, 6),
  (15, 6),
  (16, 6);INSERT INTO `dish_ingredient` (`dish_id`, `dict_item_id`) VALUES
  (1, 22),
  (1, 30),
  (1, 28),
  (2, 25),
  (2, 30),
  (2, 28),
  (3, 24),
  (3, 28),
  (4, 31),
  (4, 30),
  (5, 24),
  (6, 23),
  (6, 28),
  (7, 28),
  (8, 23),
  (8, 28),
  (8, 29),
  (9, 30),
  (10, 23),
  (10, 28),
  (10, 29),
  (10, 27),
  (11, 31),
  (11, 28),
  (12, 23),
  (12, 28),
  (13, 27),
  (13, 23),
  (14, 26),
  (14, 25),
  (14, 27),
  (15, 26),
  (15, 25),
  (15, 27),
  (15, 30),
  (16, 26),
  (16, 25);INSERT INTO `dish_scene` (`dish_id`, `dict_item_id`) VALUES
  (1, 34),
  (1, 35),
  (1, 39),
  (2, 33),
  (2, 34),
  (2, 36),
  (3, 34),
  (3, 35),
  (3, 39),
  (4, 33),
  (4, 39),
  (5, 34),
  (5, 35),
  (5, 40),
  (5, 39),
  (6, 34),
  (6, 35),
  (6, 40),
  (7, 34),
  (7, 35),
  (7, 39),
  (8, 34),
  (8, 35),
  (8, 40),
  (9, 37),
  (9, 36),
  (10, 34),
  (10, 35),
  (10, 38),
  (11, 34),
  (11, 35),
  (11, 38),
  (12, 34),
  (12, 35),
  (12, 38),
  (12, 40),
  (13, 34),
  (13, 35),
  (13, 38),
  (14, 37),
  (15, 37),
  (16, 37);INSERT INTO `dish_tag` (`dish_id`, `tag_id`, `sort_no`) VALUES
  (1, 1, 1),
  (1, 2, 2),
  (2, 1, 1),
  (2, 2, 2),
  (3, 1, 1),
  (3, 2, 2),
  (4, 1, 1),
  (4, 3, 2),
  (5, 2, 1),
  (5, 4, 2),
  (6, 5, 1),
  (6, 6, 2),
  (7, 1, 1),
  (7, 7, 2),
  (8, 2, 1),
  (8, 8, 2),
  (9, 9, 1),
  (9, 10, 2),
  (10, 11, 1),
  (10, 12, 2),
  (11, 13, 1),
  (11, 12, 2),
  (12, 2, 1),
  (12, 12, 2),
  (13, 14, 1),
  (13, 12, 2),
  (14, 15, 1),
  (14, 16, 2),
  (15, 17, 1),
  (15, 18, 2),
  (16, 15, 1),
  (16, 16, 2);INSERT INTO `dish_material` (`dish_id`, `name`, `amount`, `sort_no`) VALUES
  (1, '鸡胸肉', '150g', 1),
  (1, '杂粮饭', '1 碗', 2),
  (1, '西兰花', '100g', 3),
  (1, '玉米粒', '50g', 4),
  (1, '黑胡椒、生抽、橄榄油', '适量', 5),
  (2, '鸡蛋', '2 个', 1),
  (2, '番茄', '2 个', 2),
  (2, '挂面', '1 把', 3),
  (2, '葱花、盐、糖', '适量', 4),
  (3, '冬瓜', '300g', 1),
  (3, '虾仁', '100g', 2),
  (3, '姜片', '2 片', 3),
  (3, '盐、白胡椒粉', '适量', 4),
  (4, '紫薯', '1 个', 1),
  (4, '燕麦片', '50g', 2),
  (4, '牛奶', '200ml', 3),
  (4, '清水', '300ml', 4),
  (5, '鲈鱼', '1 条', 1),
  (5, '姜', '1 块', 2),
  (5, '葱', '2 根', 3),
  (5, '蒸鱼豉油', '2 勺', 4),
  (5, '料酒', '1 勺', 5),
  (6, '排骨', '400g', 1),
  (6, '甜玉米', '1 根', 2),
  (6, '胡萝卜', '1 根', 3),
  (6, '姜', '3 片', 4),
  (6, '盐', '适量', 5),
  (7, '西兰花', '1 颗', 1),
  (7, '大蒜', '4 瓣', 2),
  (7, '盐、生抽', '适量', 3),
  (8, '牛腩', '400g', 1),
  (8, '番茄', '3 个', 2),
  (8, '洋葱', '半个', 3),
  (8, '姜', '3 片', 4),
  (8, '番茄酱', '1 勺', 5),
  (8, '盐', '适量', 6),
  (9, '小圆子', '150g', 1),
  (9, '酒酿', '3 勺', 2),
  (9, '干桂花', '1 小撮', 3),
  (9, '枸杞', '少许', 4),
  (9, '冰糖', '适量', 5),
  (10, '午餐肉或五花肉', '100g', 1),
  (10, '藕片、土豆片', '适量', 2),
  (10, '西兰花、金针菇', '适量', 3),
  (10, '火锅底料', '1 小块', 4),
  (10, '干辣椒、花椒', '适量', 5),
  (11, '土豆', '2 个', 1),
  (11, '干辣椒', '3 个', 2),
  (11, '蒜', '2 瓣', 3),
  (11, '白醋', '1 勺', 4);

INSERT INTO `dish_material` (`dish_id`, `name`, `amount`, `sort_no`) VALUES
  (11, '盐', '适量', 5),
  (12, '黄牛肉', '250g', 1),
  (12, '青红椒', '各 1 个', 2),
  (12, '香菜', '1 小把', 3),
  (12, '蒜', '2 瓣', 4),
  (12, '生抽、蚝油、淀粉', '适量', 5),
  (13, '嫩豆腐', '1 盒', 1),
  (13, '猪肉末', '100g', 2),
  (13, '豆瓣酱', '1 勺', 3),
  (13, '花椒粉、蒜末、葱花', '适量', 4),
  (13, '水淀粉', '适量', 5),
  (14, '全脂牛奶', '250ml', 1),
  (14, '蛋清', '2 个', 2),
  (14, '细砂糖', '20g', 3),
  (14, '蜜红豆', '适量', 4),
  (15, '鸡蛋', '4 个', 1),
  (15, '低筋面粉', '60g', 2),
  (15, '抹茶粉', '8g', 3),
  (15, '牛奶', '50ml', 4),
  (15, '玉米油', '40ml', 5),
  (15, '细砂糖', '50g', 6),
  (15, '蜜红豆', '适量', 7),
  (16, '牛奶', '250ml', 1),
  (16, '鸡蛋', '2 个', 2),
  (16, '细砂糖', '60g', 3),
  (16, '香草精', '2 滴', 4);INSERT INTO `dish_step` (`dish_id`, `step_no`, `content`) VALUES
  (1, 1, '鸡胸肉横切成两片，用黑胡椒、生抽和少许橄榄油抓匀，腌 10 分钟。'),
  (1, 2, '西兰花掰小朵、玉米粒洗净，焯水 2 分钟后捞出沥干。'),
  (1, 3, '平底锅刷薄油，中火把鸡胸肉每面煎 3~4 分钟，至表面金黄、内部全熟。'),
  (1, 4, '煎好的鸡胸肉切成条，和杂粮饭、西兰花、玉米粒一起装碗。'),
  (1, 5, '按口味撒一点黑胡椒或淋少许生抽，拌匀即可开吃。'),
  (2, 1, '番茄顶部划十字，开水烫一下去皮，切小块；鸡蛋打散加少许盐。'),
  (2, 2, '热锅下油，倒入蛋液炒至凝固盛出。'),
  (2, 3, '用底油炒番茄小块，加少许糖和盐，炒出红汁。'),
  (2, 4, '加两碗清水煮开，放入挂面煮至喜欢的软硬。'),
  (2, 5, '倒回炒好的鸡蛋，撒葱花，出锅。'),
  (3, 1, '冬瓜去皮去瓤，切薄片；虾仁去虾线，用少许盐和料酒抓洗。'),
  (3, 2, '锅中加清水和姜片烧开。'),
  (3, 3, '下冬瓜片煮 5 分钟至半透明。'),
  (3, 4, '放入虾仁再煮 2 分钟，虾仁变红卷曲即可。'),
  (3, 5, '加盐和白胡椒粉调味，关火。'),
  (4, 1, '紫薯去皮切小丁，上锅蒸 10 分钟或微波高火 3 分钟。'),
  (4, 2, '小锅中加清水和燕麦片，中小火煮 3 分钟至浓稠。'),
  (4, 3, '倒入牛奶继续煮开 1 分钟，注意搅拌防糊底。'),
  (4, 4, '加入蒸好的紫薯丁，再煮 1 分钟即可。'),
  (5, 1, '鲈鱼处理干净，两面划两刀，抹少许料酒和盐，鱼身放姜片腌 10 分钟。'),
  (5, 2, '盘底垫葱段，放上鲈鱼，水开后上锅大火蒸 8~10 分钟。'),
  (5, 3, '倒掉盘里蒸出的腥水，重新铺上葱丝、姜丝。'),
  (5, 4, '淋上蒸鱼豉油，另起锅把油烧热，浇在葱丝上激出香味。'),
  (6, 1, '排骨冷水下锅，加姜片和料酒焯水，撇去浮沫后捞出洗净。'),
  (6, 2, '玉米切段，胡萝卜滚刀切块。'),
  (6, 3, '排骨、玉米、胡萝卜和姜片一起放入汤锅，加足量清水。'),
  (6, 4, '大火烧开后转小火炖 50~60 分钟。'),
  (6, 5, '出锅前加盐调味即可。'),
  (7, 1, '西兰花掰小朵，用淡盐水泡 10 分钟后冲洗干净。'),
  (7, 2, '烧一锅开水，加少许盐和几滴油，西兰花焯水 1~2 分钟捞出。'),
  (7, 3, '蒜切末，热锅冷油小火炒香蒜末。'),
  (7, 4, '倒入西兰花大火翻炒 1 分钟，加盐和少许生抽调味。'),
  (8, 1, '牛腩切块，冷水下锅加姜片焯水，捞出洗净。'),
  (8, 2, '番茄去皮切块，洋葱切块。'),
  (8, 3, '热锅少油炒香洋葱，下番茄炒出汁，加一勺番茄酱。'),
  (8, 4, '放入牛腩翻炒均匀，加热水没过食材。'),
  (8, 5, '大火烧开转小火炖 80 分钟，最后加盐调味。'),
  (9, 1, '锅中烧水，水开后下小圆子，轻轻搅动防止粘底。'),
  (9, 2, '圆子浮起后再煮 1 分钟至全部漂浮。'),
  (9, 3, '加入酒酿和冰糖，小火煮 1 分钟。'),
  (9, 4, '放入枸杞，关火后撒上干桂花。'),
  (10, 1, '蔬菜洗净切好，肉类切片。'),
  (10, 2, '西兰花、藕片、土豆片焯水 2 分钟捞出。'),
  (10, 3, '热锅少油，小火炒香火锅底料、干辣椒和花椒。'),
  (10, 4, '先下肉片炒变色，再倒入所有蔬菜翻炒均匀。'),
  (10, 5, '加少许生抽和糖调味，炒 2 分钟出锅。'),
  (11, 1, '土豆去皮切细丝，放清水里洗去表面淀粉，沥干。'),
  (11, 2, '热锅冷油，下干辣椒和蒜末小火爆香。'),
  (11, 3, '倒入土豆丝大火快速翻炒 1 分钟。'),
  (11, 4, '沿锅边淋入白醋，加盐继续炒 30 秒至断生。');

INSERT INTO `dish_step` (`dish_id`, `step_no`, `content`) VALUES
  (11, 5, '喜欢爽脆的可以立刻出锅。'),
  (12, 1, '牛肉逆纹切薄片，加生抽、蚝油、淀粉和少许油抓匀腌 10 分钟。'),
  (12, 2, '青红椒切丝，蒜切片，香菜切段。'),
  (12, 3, '热锅下油，大火把牛肉快速炒至变色盛出。'),
  (12, 4, '原锅爆香蒜片和椒丝，倒回牛肉翻炒。'),
  (12, 5, '加香菜段，淋少许生抽翻匀出锅。'),
  (13, 1, '豆腐切小方块，放淡盐水中焯水 1 分钟，捞出沥干。'),
  (13, 2, '热锅下油，炒散肉末至变色。'),
  (13, 3, '加入豆瓣酱和蒜末，小火炒出红油。'),
  (13, 4, '加一小碗水烧开，放豆腐轻轻推匀，煮 3 分钟。'),
  (13, 5, '分两次淋入水淀粉勾芡，撒花椒粉和葱花出锅。'),
  (14, 1, '牛奶煮至边缘起小泡，倒入碗中放凉，表面会结一层奶皮。'),
  (14, 2, '用筷子把奶皮边缘挑开一个小口，把牛奶慢慢倒出，奶皮留在碗底。'),
  (14, 3, '牛奶加蛋清和细砂糖搅匀，过筛两次。'),
  (14, 4, '沿碗边把蛋奶液慢慢倒回有奶皮的碗里。'),
  (14, 5, '盖上保鲜膜，水开后上锅中火蒸 12 分钟，关火焖 5 分钟。'),
  (14, 6, '放凉后加上蜜红豆即可。'),
  (15, 1, '蛋清蛋黄分离，蛋黄加牛奶、玉米油拌匀，筛入面粉和抹茶粉拌成面糊。'),
  (15, 2, '蛋清分三次加糖打至湿性发泡。'),
  (15, 3, '取三分之一蛋白霜与面糊翻拌，再倒回剩余蛋白霜中拌匀。'),
  (15, 4, '倒入铺油纸的烤盘，170℃ 烤 18 分钟，取出晾至温热。'),
  (15, 5, '抹上淡奶油或少许果酱，铺上蜜红豆，卷起定型。'),
  (15, 6, '冷藏 30 分钟后切片。'),
  (16, 1, '小锅中放 40g 糖加少许水，小火煮至琥珀色焦糖，倒入模具底部。'),
  (16, 2, '牛奶小火加热至微温，加剩余糖搅至融化。'),
  (16, 3, '鸡蛋打散，慢慢倒入温牛奶搅匀，过筛。'),
  (16, 4, '倒入模具，盖锡纸，水浴法 160℃ 烤 35 分钟。'),
  (16, 5, '放凉后冷藏，倒扣脱模。');INSERT INTO `dish_tip` (`dish_id`, `sort_no`, `content`) VALUES
  (1, 1, '鸡胸肉不要煎太久，切开没有粉红色就好，久了会柴。'),
  (1, 2, '杂粮饭可以提前一次煮好分装冷藏，吃前微波加热。'),
  (2, 1, '番茄用熟透的更容易炒出沙。'),
  (2, 2, '想更清淡可以少放油，用不粘锅操作。'),
  (3, 1, '虾仁久煮会老，最后下锅最嫩。'),
  (3, 2, '冬瓜切薄一点更易熟。'),
  (4, 1, '燕麦片吸水性不同，稠度不够就多煮一会儿。'),
  (4, 2, '紫薯本身有甜味，可以不用额外加糖。'),
  (5, 1, '蒸的时间按鱼的大小调整，一斤左右的鱼 8~10 分钟刚好。'),
  (5, 2, '倒掉蒸出的水这一步别省，能明显去腥。'),
  (6, 1, '焯水一定要用冷水下锅，才能把血水慢慢逼出来。'),
  (6, 2, '水一次加够，中途加水要加热水。'),
  (7, 1, '焯水时加油能让西兰花保持翠绿。'),
  (7, 2, '蒜末用小火炒，火大容易糊发苦。'),
  (8, 1, '牛腩选带一点筋膜的更香，炖久也不会散。'),
  (8, 2, '番茄酱能加深汤色和酸甜味，没有可以不放。'),
  (9, 1, '酒酿不要煮太久，香味会挥发。'),
  (9, 2, '圆子浮起来就熟了，久煮会烂。'),
  (10, 1, '蔬菜先焯水，最后大火快炒才不会夹生。'),
  (10, 2, '火锅底料本身有咸味，盐要少放或不放。'),
  (11, 1, '土豆丝切好一定要洗淀粉，炒出来才不粘。'),
  (11, 2, '白醋沿锅边淋，香味更足。'),
  (12, 1, '牛肉逆着纹理切，口感更嫩。'),
  (12, 2, '全程大火快炒，牛肉才不老。'),
  (13, 1, '豆腐用盐水焯过更不易碎。'),
  (13, 2, '推豆腐用锅铲背面，别用铲尖乱翻。'),
  (14, 1, '一定要用全脂牛奶，奶皮才明显。'),
  (14, 2, '过筛能让口感更细腻，不要省。'),
  (15, 1, '翻拌手法要轻，避免消泡。'),
  (15, 2, '卷的时候趁温热卷，不容易开裂。'),
  (16, 1, '焦糖熬到琥珀色就好，太深会发苦。'),
  (16, 2, '水浴法让布丁受热均匀，口感更嫩。');INSERT INTO `recipe_submission` (`id`, `submitter_user_id`, `status`, `name`, `emoji`, `image_url`, `flavor_id`, `type_id`, `difficulty`, `spicy`, `price`, `kcal`, `minutes`, `time_text`, `badge`, `cats_json`, `ingredients_json`, `scenes_json`, `tags_json`, `materials_json`, `steps_json`, `tips_json`, `reject_reason`, `reviewed_by_admin_id`, `submitted_at`, `reviewed_at`, `updated_at`, `approved_dish_id`) VALUES
  (1, 1, 'pending', '蒜香柠檬虾', '🍤', '', 9, 17, '简单', 0, 32, 280, 25, '约25分钟', '25分钟', '["清淡","快手早餐"]', '["水产"]', '["晚餐","下饭","宴客"]', '["高蛋白","低脂"]', '["虾仁 300g","柠檬 1个","大蒜 4瓣","小米椒 1根","橄榄油 10g","盐、黑胡椒 适量"]', '["虾仁开背去虾线，洗净沥干，用少许盐、黑胡椒和几滴柠檬汁抓匀，腌 10 分钟。","大蒜切末，柠檬切两半（一半挤汁、一半切片），小米椒切圈。","平底锅倒橄榄油，小火爆香蒜末和小米椒，转中火放入虾仁煎至变色。","淋入柠檬汁，放入柠檬片，再煎 1 分钟，加盐调味即可出锅。"]', '["虾仁变红卷曲就熟了，煎太久会变老、发韧。","没有新鲜柠檬可以用 1 勺柠檬汁代替，酸味更柔和。"]', NULL, NULL, '2026-12-18 10:20:00', NULL, '2026-12-18 10:20:00', NULL),
  (2, 2, 'pending', '番茄肥牛卷', '🍲', '', 10, 17, '简单', 0, 28, 420, 20, '约20分钟', '20分钟', '["快手早餐","汤品"]', '["畜肉","蔬菜"]', '["午餐","晚餐","下饭"]', '["高蛋白","下饭"]', '["肥牛卷 250g","番茄 2个","金针菇 100g","洋葱 半个","蒜 2瓣","生抽 1勺","番茄酱 1勺","盐、糖 适量"]', '["番茄去皮切块，洋葱切丝，金针菇去根撕散，蒜切末。","烧一锅水，肥牛卷下锅焯水 10 秒，变色后立刻捞出。","热锅少油，炒香蒜末和洋葱，下番茄块炒出汁，加番茄酱和生抽。","加一碗水煮开，放入金针菇煮 2 分钟，再倒入肥牛卷，加盐和糖调味，煮开即可。"]', '["肥牛焯水时间一定要短，久了下锅炖就柴了。","番茄去皮后口感更细腻：顶部划十字，开水烫 30 秒就行。"]', NULL, NULL, '2026-12-18 11:05:00', NULL, '2026-12-18 11:05:00', NULL),
  (3, 3, 'approved', '照烧鸡腿饭', '🍗', '', 9, 16, '中等', 0, 26, 560, 30, '约30分钟', '30分钟', '["减脂","快手早餐"]', '["鸡肉","主食"]', '["早餐","午餐","下饭"]', '["高蛋白","下饭"]', '["去骨鸡腿 2只","米饭 2碗","西兰花 100g","生抽 2勺","老抽 半勺","蜂蜜 1勺","料酒 1勺","姜 2片","白芝麻 少许"]', '["鸡腿肉用刀背拍松，皮朝下用厨房纸吸干水分，加料酒和姜片腌 10 分钟。","调照烧汁：生抽、老抽、蜂蜜和 3 勺清水搅拌均匀备用。","平底锅不放油，鸡皮朝下中小火煎至金黄出油，翻面再煎 2 分钟。","倒入照烧汁，小火煮至浓稠收汁，期间翻面让两面都裹上酱汁。","鸡腿切块铺在热米饭上，配上焯水后的西兰花，撒白芝麻。"]', '["鸡皮朝下先煎出油，不用额外加油也不会粘锅。","照烧汁收浓到冒大泡就关火，太干会发苦。"]', NULL, 1, '2026-12-17 09:12:00', '2026-12-17 15:42:00', '2026-12-17 15:42:00', NULL),
  (4, 4, 'rejected', '奶油蘑菇意面', '🍝', '', 9, 16, '中等', 0, 30, 620, 30, '约30分钟', '30分钟', '["清淡"]', '["奶制品","菌菇","主食"]', '["午餐","晚餐"]', '["奶香","西式"]', '["意大利面 100g","口蘑 8个","淡奶油 100ml","黄油 15g","洋葱 半个","盐、黑胡椒 适量"]', '["口蘑切片，洋葱切末；意面按包装说明煮 8~10 分钟，捞出留少许面汤。","黄油化开，炒香洋葱和口蘑，炒软后倒入淡奶油。","加入煮好的意面翻炒，用面汤调节浓稠度，加盐和黑胡椒调味。"]', '["淡奶油不要大火久煮，容易油水分离。","留一点面汤，可以帮助酱汁更好地裹住意面。"]', '热量 620 kcal 与「清淡」分类不符，请调整分类或配方后重新提交。', 1, '2026-12-16 21:05:00', '2026-12-17 10:15:00', '2026-12-17 10:15:00', NULL),
  (5, 5, 'pending', '冰糖雪梨银耳羹', '🍐', '', 12, 20, '简单', 0, 8, 150, 40, '约40分钟', '40分钟', '["汤品","甜品"]', '["菌菇"]', '["下午茶","晚餐"]', '["暖甜","秋冬"]', '["雪梨 1个","干银耳 10g","冰糖 20g","枸杞 10粒","红枣 3颗"]', '["银耳提前泡发，去掉根部撕成小朵；雪梨去皮切块。","锅中加适量清水，放入银耳和红枣，大火煮开后转小火炖 20 分钟。","加入雪梨块继续炖 10 分钟，放冰糖和枸杞再煮 5 分钟即可。"]', '["银耳撕得越碎越容易出胶。","冰糖最后放，太早放不容易煮出胶质。"]', NULL, NULL, '2026-12-18 11:20:00', NULL, '2026-12-18 11:20:00', NULL);INSERT INTO `user_like` (`user_id`, `dish_id`, `created_at`) VALUES
  (1, 1, '2026-12-15 12:10:00'),
  (1, 3, '2026-12-15 12:30:00');INSERT INTO `user_favorite` (`user_id`, `dish_id`, `created_at`) VALUES
  (1, 2, '2026-12-15 12:20:00');INSERT INTO `user_browse_history` (`user_id`, `dish_id`, `viewed_at`) VALUES
  (1, 1, '2026-12-15 12:10:00'),
  (1, 2, '2026-12-15 12:20:00'),
  (1, 3, '2026-12-15 12:30:00');INSERT INTO `sys_setting` (`setting_key`, `label`, `setting_value`, `value_type`, `options_json`, `sort`, `updated_at`) VALUES
  ('siteName', '站点名称', '一日食光', 'input', NULL, 1, '2026-12-14 20:00:00'),
  ('slogan', '首页标语', '今天吃什么？', 'input', NULL, 2, '2026-12-14 20:00:00'),
  ('showKcal', '前台显示热量', 'true', 'switch', NULL, 3, '2026-12-14 20:00:00'),
  ('uploadLimit', '图片大小上限(MB)', '10', 'number', NULL, 4, '2026-12-14 20:00:00');
