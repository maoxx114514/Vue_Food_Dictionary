/*
 Navicat Premium Data Transfer

 Source Server         : localhost_3306
 Source Server Type    : MySQL
 Source Server Version : 50726
 Source Host           : 127.0.0.1:3306
 Source Schema         : food_dictionary

 Target Server Type    : MySQL
 Target Server Version : 50726
 File Encoding         : 65001

 Date: 31/12/2026 00:34:16
*/

SET NAMES utf8mb4;

-- ============================================================
-- 一键导入版：包含建库 + 切库语句，可直接对整个连接运行
-- Navicat：右键连接 →「运行 SQL 文件」；命令行：mysql -u root -p < food_dictionary_init.sql
-- 注意：脚本会 DROP TABLE 后重建并覆盖数据，仅适用于空库 / 开发库
-- ============================================================
CREATE DATABASE IF NOT EXISTS `food_dictionary`
  DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_general_ci;
USE `food_dictionary`;
SET FOREIGN_KEY_CHECKS = 0;

-- ----------------------------
-- Table structure for admin_user
-- ----------------------------
DROP TABLE IF EXISTS `admin_user`;
CREATE TABLE `admin_user`  (
  `id` int(10) UNSIGNED NOT NULL AUTO_INCREMENT COMMENT '管理员ID',
  `username` varchar(32) CHARACTER SET utf8mb4 COLLATE utf8mb4_general_ci NOT NULL COMMENT '登录账号',
  `password_hash` varchar(100) CHARACTER SET utf8mb4 COLLATE utf8mb4_general_ci NOT NULL COMMENT 'bcrypt 密码哈希',
  `display_name` varchar(32) CHARACTER SET utf8mb4 COLLATE utf8mb4_general_ci NOT NULL DEFAULT '' COMMENT '显示名称',
  `role` varchar(20) CHARACTER SET utf8mb4 COLLATE utf8mb4_general_ci NOT NULL DEFAULT 'admin' COMMENT 'super_admin/editor/guest',
  `status` tinyint(1) NOT NULL DEFAULT 1 COMMENT '1=启用 0=停用',
  `last_login_at` datetime(0) NULL DEFAULT NULL COMMENT '最后登录时间',
  `created_at` datetime(0) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`) USING BTREE,
  UNIQUE INDEX `uk_admin_username`(`username`) USING BTREE
) ENGINE = InnoDB AUTO_INCREMENT = 4 CHARACTER SET = utf8mb4 COLLATE = utf8mb4_general_ci COMMENT = '后台管理员' ROW_FORMAT = Dynamic;

-- ----------------------------
-- Records of admin_user
-- ----------------------------
INSERT INTO `admin_user` VALUES (1, 'admin', '$2b$10$E8mmMJWg7/4LbkGhpsT8AO98WqXTkuGiBXR6cZM6GImwdlxjtclzi', '董重阳', 'super_admin', 1, '2026-12-31 00:23:59', '2026-12-01 09:00:00');

-- ----------------------------
-- Table structure for app_user
-- ----------------------------
DROP TABLE IF EXISTS `app_user`;
CREATE TABLE `app_user`  (
  `id` int(10) UNSIGNED NOT NULL AUTO_INCREMENT COMMENT '用户ID',
  `username` varchar(32) CHARACTER SET utf8mb4 COLLATE utf8mb4_general_ci NOT NULL COMMENT '用户名（登录名，2~16位）',
  `password_hash` varchar(100) CHARACTER SET utf8mb4 COLLATE utf8mb4_general_ci NOT NULL COMMENT 'bcrypt 密码哈希',
  `nickname` varchar(32) CHARACTER SET utf8mb4 COLLATE utf8mb4_general_ci NOT NULL DEFAULT '' COMMENT '昵称（1~12字）',
  `avatar_type` tinyint(4) NOT NULL DEFAULT 1 COMMENT '1=预设SVG图标 2=图片URL',
  `avatar_value` varchar(255) CHARACTER SET utf8mb4 COLLATE utf8mb4_general_ci NOT NULL DEFAULT '👤' COMMENT '图标关键字或图片地址',
  `security_question` varchar(100) CHARACTER SET utf8mb4 COLLATE utf8mb4_general_ci NOT NULL DEFAULT '' COMMENT '密保问题',
  `security_answer_hash` varchar(100) CHARACTER SET utf8mb4 COLLATE utf8mb4_general_ci NOT NULL DEFAULT '' COMMENT '密保答案哈希',
  `status` tinyint(1) NOT NULL DEFAULT 1 COMMENT '1=正常 0=禁用',
  `created_at` datetime(0) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` datetime(0) NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP(0),
  PRIMARY KEY (`id`) USING BTREE,
  UNIQUE INDEX `uk_user_username`(`username`) USING BTREE
) ENGINE = InnoDB AUTO_INCREMENT = 31 CHARACTER SET = utf8mb4 COLLATE = utf8mb4_general_ci COMMENT = '前台注册用户' ROW_FORMAT = Dynamic;

-- ----------------------------
-- Records of app_user
-- ----------------------------
INSERT INTO `app_user` VALUES (6, 'admin', '$2b$10$E8mmMJWg7/4LbkGhpsT8AO98WqXTkuGiBXR6cZM6GImwdlxjtclzi', 'admin', 1, '👤', '你最喜欢的菜是什么？', '$2b$10$8GglqoCi8ye2PimqFB/dkO73ehM7Zeg2Nx4nUG2orBaQyrAZ3ecxO', 1, '2026-12-18 21:51:08', '2026-12-18 21:51:08');
INSERT INTO `app_user` VALUES (10, 'cooper', '$2a$10$3V0pPi7ou2BMUmviUqN2gOBOvks6yWn9/anhX1UYjVBfEg4IsNuDi', 'cooper', 1, '👤', '你的生日是几月几号？', '$2a$10$eWyjZBd8Hy2TM8zDO8.DQOnKMntvYCwDJoXqYMDXmQwOyOkD1rTaC', 1, '2026-12-18 23:21:29', '2026-12-30 23:39:39');

-- ----------------------------
-- Table structure for dictionary_item
-- ----------------------------
DROP TABLE IF EXISTS `dictionary_item`;
CREATE TABLE `dictionary_item`  (
  `id` int(10) UNSIGNED NOT NULL AUTO_INCREMENT COMMENT '字典项ID',
  `dim` enum('categories','flavors','dish_types','ingredients','scenes') CHARACTER SET utf8mb4 COLLATE utf8mb4_general_ci NOT NULL COMMENT '维度：分类/口味/菜品类型/主要食材/适用场景',
  `name` varchar(20) CHARACTER SET utf8mb4 COLLATE utf8mb4_general_ci NOT NULL COMMENT '选项名称',
  `status` enum('approved','pending','disabled','rejected') CHARACTER SET utf8mb4 COLLATE utf8mb4_general_ci NOT NULL DEFAULT 'pending' COMMENT '已通过/待审核/已停用/已驳回',
  `sort` int(11) NOT NULL DEFAULT 0 COMMENT '排序（小的在前）',
  `description` varchar(200) CHARACTER SET utf8mb4 COLLATE utf8mb4_general_ci NOT NULL DEFAULT '' COMMENT '说明',
  `slot` enum('staple','meat','veg','soup','dessert','other') CHARACTER SET utf8mb4 COLLATE utf8mb4_general_ci NULL DEFAULT NULL COMMENT '仅菜品类型：推荐角色',
  `is_seafood` tinyint(1) NOT NULL DEFAULT 0 COMMENT '仅食材：是否海鲜（不要海鲜忌口用）',
  `created_via` enum('system','user','admin') CHARACTER SET utf8mb4 COLLATE utf8mb4_general_ci NOT NULL DEFAULT 'system' COMMENT '来源',
  `created_by_user_id` int(10) UNSIGNED NULL DEFAULT NULL COMMENT '前台提交用户',
  `reviewed_by_admin_id` int(10) UNSIGNED NULL DEFAULT NULL COMMENT '审核管理员',
  `reject_reason` varchar(255) CHARACTER SET utf8mb4 COLLATE utf8mb4_general_ci NULL DEFAULT NULL COMMENT '驳回原因',
  `reviewed_at` datetime(0) NULL DEFAULT NULL COMMENT '审核时间',
  `created_at` datetime(0) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` datetime(0) NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP(0),
  PRIMARY KEY (`id`) USING BTREE,
  UNIQUE INDEX `uk_dict_dim_name`(`dim`, `name`) USING BTREE,
  INDEX `idx_dict_dim_status_sort`(`dim`, `status`, `sort`) USING BTREE,
  INDEX `fk_dict_created_by`(`created_by_user_id`) USING BTREE,
  INDEX `fk_dict_reviewed_by`(`reviewed_by_admin_id`) USING BTREE,
  CONSTRAINT `fk_dict_created_by` FOREIGN KEY (`created_by_user_id`) REFERENCES `app_user` (`id`) ON DELETE SET NULL ON UPDATE RESTRICT,
  CONSTRAINT `fk_dict_reviewed_by` FOREIGN KEY (`reviewed_by_admin_id`) REFERENCES `admin_user` (`id`) ON DELETE SET NULL ON UPDATE RESTRICT
) ENGINE = InnoDB AUTO_INCREMENT = 56 CHARACTER SET = utf8mb4 COLLATE = utf8mb4_general_ci COMMENT = '动态字典（分类/口味/菜品类型/主要食材/适用场景）' ROW_FORMAT = Dynamic;

-- ----------------------------
-- Records of dictionary_item
-- ----------------------------
INSERT INTO `dictionary_item` VALUES (1, 'categories', '减脂', 'approved', 1, '低脂高蛋白，健身人群优先', NULL, 0, 'system', NULL, NULL, NULL, NULL, '2026-12-14 20:00:00', '2026-12-14 20:00:00');
INSERT INTO `dictionary_item` VALUES (2, 'categories', '清淡', 'approved', 2, '少油少盐，口味清淡', NULL, 0, 'system', NULL, NULL, NULL, NULL, '2026-12-14 20:00:00', '2026-12-14 20:00:00');
INSERT INTO `dictionary_item` VALUES (3, 'categories', '快手早餐', 'approved', 3, '10 分钟就能搞定', NULL, 0, 'system', NULL, NULL, NULL, NULL, '2026-12-14 20:00:00', '2026-12-14 20:00:00');
INSERT INTO `dictionary_item` VALUES (4, 'categories', '香辣', 'approved', 4, '重口下饭', NULL, 0, 'system', NULL, NULL, NULL, NULL, '2026-12-14 20:00:00', '2026-12-14 20:00:00');
INSERT INTO `dictionary_item` VALUES (5, 'categories', '汤品', 'approved', 5, '暖胃、适合秋冬', NULL, 0, 'system', NULL, NULL, NULL, NULL, '2026-12-14 20:00:00', '2026-12-14 20:00:00');
INSERT INTO `dictionary_item` VALUES (6, 'categories', '甜品', 'approved', 6, '下午茶与饭后甜点', NULL, 0, 'system', NULL, NULL, NULL, NULL, '2026-12-14 20:00:00', '2026-12-14 20:00:00');
INSERT INTO `dictionary_item` VALUES (8, 'flavors', '清淡', 'approved', 1, '少油少盐，突出食材本味', NULL, 0, 'system', NULL, NULL, NULL, NULL, '2026-12-14 20:00:00', '2026-12-14 20:00:00');
INSERT INTO `dictionary_item` VALUES (9, 'flavors', '咸鲜', 'approved', 2, '咸香鲜美，家常主流口味', NULL, 0, 'system', NULL, NULL, NULL, NULL, '2026-12-14 20:00:00', '2026-12-14 20:00:00');
INSERT INTO `dictionary_item` VALUES (10, 'flavors', '酸甜', 'approved', 3, '酸甜开胃', NULL, 0, 'system', NULL, NULL, NULL, NULL, '2026-12-14 20:00:00', '2026-12-14 20:00:00');
INSERT INTO `dictionary_item` VALUES (11, 'flavors', '香辣', 'approved', 4, '香辣过瘾，下饭首选', NULL, 0, 'system', NULL, NULL, NULL, NULL, '2026-12-14 20:00:00', '2026-12-14 20:00:00');
INSERT INTO `dictionary_item` VALUES (12, 'flavors', '甜香', 'approved', 5, '香甜软糯', NULL, 0, 'system', NULL, NULL, NULL, NULL, '2026-12-14 20:00:00', '2026-12-14 20:00:00');
INSERT INTO `dictionary_item` VALUES (13, 'flavors', '麻辣', 'approved', 6, '花椒和辣椒激发的麻香味', NULL, 0, 'user', NULL, 1, NULL, '2026-12-18 23:05:47', '2026-12-18 19:06:00', '2026-12-18 23:05:47');
INSERT INTO `dictionary_item` VALUES (14, 'flavors', '酸辣', 'rejected', 7, '又酸又辣', NULL, 0, 'user', NULL, NULL, '和「酸甜」「香辣」有重叠，等有对应菜品后再开放', '2026-12-17 11:00:00', '2026-12-17 10:20:00', '2026-12-17 11:00:00');
INSERT INTO `dictionary_item` VALUES (15, 'flavors', '蒜香', 'disabled', 8, '此前上线过，暂时停用', NULL, 0, 'system', NULL, NULL, NULL, '2026-12-16 15:00:00', '2026-12-10 09:00:00', '2026-12-16 15:00:00');
INSERT INTO `dictionary_item` VALUES (16, 'dish_types', '主食', 'approved', 1, '米饭、面、粥等', 'staple', 0, 'system', NULL, NULL, NULL, NULL, '2026-12-14 20:00:00', '2026-12-14 20:00:00');
INSERT INTO `dictionary_item` VALUES (17, 'dish_types', '荤菜', 'approved', 2, '以肉、蛋、水产为主的菜', 'meat', 0, 'system', NULL, NULL, NULL, NULL, '2026-12-14 20:00:00', '2026-12-14 20:00:00');
INSERT INTO `dictionary_item` VALUES (18, 'dish_types', '素菜', 'approved', 3, '以蔬菜、豆制品为主的菜', 'veg', 0, 'system', NULL, NULL, NULL, NULL, '2026-12-14 20:00:00', '2026-12-14 20:00:00');
INSERT INTO `dictionary_item` VALUES (19, 'dish_types', '汤品', 'approved', 4, '各种汤羹', 'soup', 0, 'system', NULL, NULL, NULL, NULL, '2026-12-14 20:00:00', '2026-12-14 20:00:00');
INSERT INTO `dictionary_item` VALUES (20, 'dish_types', '甜品', 'approved', 5, '甜点 / 饮品', 'dessert', 0, 'system', NULL, NULL, NULL, NULL, '2026-12-14 20:00:00', '2026-12-14 20:00:00');
INSERT INTO `dictionary_item` VALUES (21, 'dish_types', '卤味', 'approved', 6, '卤制的荤菜，如卤牛肉、卤鸡腿', 'meat', 0, 'user', NULL, 1, NULL, '2026-12-18 23:05:31', '2026-12-18 19:07:00', '2026-12-18 23:05:31');
INSERT INTO `dictionary_item` VALUES (22, 'ingredients', '鸡肉', 'approved', 1, '', NULL, 0, 'system', NULL, NULL, NULL, NULL, '2026-12-14 20:00:00', '2026-12-14 20:00:00');
INSERT INTO `dictionary_item` VALUES (23, 'ingredients', '畜肉', 'approved', 2, '', NULL, 0, 'system', NULL, NULL, NULL, NULL, '2026-12-14 20:00:00', '2026-12-14 20:00:00');
INSERT INTO `dictionary_item` VALUES (24, 'ingredients', '水产', 'approved', 3, '', NULL, 1, 'system', NULL, NULL, NULL, NULL, '2026-12-14 20:00:00', '2026-12-14 20:00:00');
INSERT INTO `dictionary_item` VALUES (25, 'ingredients', '蛋类', 'approved', 4, '', NULL, 0, 'system', NULL, NULL, NULL, NULL, '2026-12-14 20:00:00', '2026-12-14 20:00:00');
INSERT INTO `dictionary_item` VALUES (26, 'ingredients', '奶制品', 'approved', 5, '', NULL, 0, 'system', NULL, NULL, NULL, NULL, '2026-12-14 20:00:00', '2026-12-14 20:00:00');
INSERT INTO `dictionary_item` VALUES (27, 'ingredients', '豆类', 'approved', 6, '', NULL, 0, 'system', NULL, NULL, NULL, NULL, '2026-12-14 20:00:00', '2026-12-14 20:00:00');
INSERT INTO `dictionary_item` VALUES (28, 'ingredients', '蔬菜', 'approved', 7, '', NULL, 0, 'system', NULL, NULL, NULL, NULL, '2026-12-14 20:00:00', '2026-12-14 20:00:00');
INSERT INTO `dictionary_item` VALUES (29, 'ingredients', '菌菇', 'approved', 8, '', NULL, 0, 'system', NULL, NULL, NULL, NULL, '2026-12-14 20:00:00', '2026-12-14 20:00:00');
INSERT INTO `dictionary_item` VALUES (30, 'ingredients', '主食', 'approved', 9, '', NULL, 0, 'system', NULL, NULL, NULL, NULL, '2026-12-14 20:00:00', '2026-12-14 20:00:00');
INSERT INTO `dictionary_item` VALUES (31, 'ingredients', '薯类', 'approved', 10, '', NULL, 0, 'system', NULL, NULL, NULL, NULL, '2026-12-14 20:00:00', '2026-12-14 20:00:00');
INSERT INTO `dictionary_item` VALUES (32, 'ingredients', '海鲜', 'approved', 11, '鱼、虾、蟹、贝等海产', NULL, 1, 'user', NULL, 1, NULL, '2026-12-18 23:05:21', '2026-12-18 19:08:00', '2026-12-18 23:05:21');
INSERT INTO `dictionary_item` VALUES (33, 'scenes', '早餐', 'approved', 1, '', NULL, 0, 'system', NULL, NULL, NULL, NULL, '2026-12-14 20:00:00', '2026-12-14 20:00:00');
INSERT INTO `dictionary_item` VALUES (34, 'scenes', '午餐', 'approved', 2, '', NULL, 0, 'system', NULL, NULL, NULL, NULL, '2026-12-14 20:00:00', '2026-12-14 20:00:00');
INSERT INTO `dictionary_item` VALUES (35, 'scenes', '晚餐', 'approved', 3, '', NULL, 0, 'system', NULL, NULL, NULL, NULL, '2026-12-14 20:00:00', '2026-12-14 20:00:00');
INSERT INTO `dictionary_item` VALUES (36, 'scenes', '夜宵', 'approved', 4, '', NULL, 0, 'system', NULL, NULL, NULL, NULL, '2026-12-14 20:00:00', '2026-12-14 20:00:00');
INSERT INTO `dictionary_item` VALUES (37, 'scenes', '下午茶', 'approved', 5, '', NULL, 0, 'system', NULL, NULL, NULL, NULL, '2026-12-14 20:00:00', '2026-12-14 20:00:00');
INSERT INTO `dictionary_item` VALUES (38, 'scenes', '下饭', 'approved', 6, '', NULL, 0, 'system', NULL, NULL, NULL, NULL, '2026-12-14 20:00:00', '2026-12-14 20:00:00');
INSERT INTO `dictionary_item` VALUES (39, 'scenes', '减脂', 'approved', 7, '', NULL, 0, 'system', NULL, NULL, NULL, NULL, '2026-12-14 20:00:00', '2026-12-14 20:00:00');
INSERT INTO `dictionary_item` VALUES (40, 'scenes', '宴客', 'approved', 8, '', NULL, 0, 'system', NULL, NULL, NULL, NULL, '2026-12-14 20:00:00', '2026-12-14 20:00:00');
INSERT INTO `dictionary_item` VALUES (46, 'dish_types', '快餐', 'approved', 7, '美式快餐', 'other', 0, 'user', 10, 1, NULL, '2026-12-18 23:30:25', '2026-12-18 23:30:05', '2026-12-18 23:30:25');

-- ----------------------------
-- Table structure for dish
-- ----------------------------
DROP TABLE IF EXISTS `dish`;
CREATE TABLE `dish`  (
  `id` int(10) UNSIGNED NOT NULL AUTO_INCREMENT,
  `name` varchar(50) CHARACTER SET utf8mb4 COLLATE utf8mb4_general_ci NOT NULL COMMENT '菜名',
  `emoji` varchar(16) CHARACTER SET utf8mb4 COLLATE utf8mb4_general_ci NOT NULL DEFAULT '' COMMENT '本地SVG图标关键字（存原 emoji 字符，前端映射为本地SVG）',
  `image_url` varchar(500) CHARACTER SET utf8mb4 COLLATE utf8mb4_general_ci NOT NULL DEFAULT '' COMMENT '菜品图片URL（空则显示emoji图标）',
  `flavor_id` int(10) UNSIGNED NOT NULL COMMENT '口味字典ID（dim=flavors）',
  `type_id` int(10) UNSIGNED NOT NULL COMMENT '菜品类型字典ID（dim=dish_types，含slot）',
  `difficulty` varchar(8) CHARACTER SET utf8mb4 COLLATE utf8mb4_general_ci NOT NULL DEFAULT '简单' COMMENT '简单/中等/困难',
  `spicy` tinyint(3) UNSIGNED NOT NULL DEFAULT 0 COMMENT '辣度 0=不辣 1=微辣 2=中辣 3=特辣',
  `price` decimal(8, 2) NOT NULL DEFAULT 0.00 COMMENT '参考价格（元/份）',
  `kcal` int(10) UNSIGNED NOT NULL DEFAULT 0 COMMENT '热量 kcal',
  `minutes` int(10) UNSIGNED NOT NULL DEFAULT 0 COMMENT '耗时（分钟）',
  `time_text` varchar(30) CHARACTER SET utf8mb4 COLLATE utf8mb4_general_ci NOT NULL DEFAULT '' COMMENT '耗时展示文字，如 约30分钟',
  `badge` varchar(30) CHARACTER SET utf8mb4 COLLATE utf8mb4_general_ci NOT NULL DEFAULT '' COMMENT '角标，如 早餐/15分钟',
  `is_on_shelf` tinyint(1) NOT NULL DEFAULT 1 COMMENT '1=上架 0=下架',
  `source_submission_id` int(10) UNSIGNED NULL DEFAULT NULL COMMENT '审核通过来源的食谱提交ID',
  `created_at` datetime(0) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` datetime(0) NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP(0),
  PRIMARY KEY (`id`) USING BTREE,
  UNIQUE INDEX `uk_dish_name`(`name`) USING BTREE,
  UNIQUE INDEX `uk_dish_source_submission`(`source_submission_id`) USING BTREE,
  INDEX `idx_dish_shelf`(`is_on_shelf`) USING BTREE,
  INDEX `idx_dish_flavor`(`flavor_id`) USING BTREE,
  INDEX `idx_dish_type`(`type_id`) USING BTREE,
  INDEX `idx_dish_minutes`(`minutes`) USING BTREE,
  CONSTRAINT `fk_dish_flavor` FOREIGN KEY (`flavor_id`) REFERENCES `dictionary_item` (`id`) ON DELETE RESTRICT ON UPDATE RESTRICT,
  CONSTRAINT `fk_dish_source_submission` FOREIGN KEY (`source_submission_id`) REFERENCES `recipe_submission` (`id`) ON DELETE SET NULL ON UPDATE RESTRICT,
  CONSTRAINT `fk_dish_type` FOREIGN KEY (`type_id`) REFERENCES `dictionary_item` (`id`) ON DELETE RESTRICT ON UPDATE RESTRICT
) ENGINE = InnoDB AUTO_INCREMENT = 29 CHARACTER SET = utf8mb4 COLLATE = utf8mb4_general_ci COMMENT = '菜品库' ROW_FORMAT = Dynamic;

-- ----------------------------
-- Records of dish
-- ----------------------------
INSERT INTO `dish` VALUES (1, '香煎鸡胸杂粮碗', '🍗', '/uploads/202612/1798644055628-e5483e62d7a1.webp', 9, 16, '中等', 0, 28.00, 380, 30, '约30分钟', '10分钟', 1, NULL, '2026-12-14 20:00:00', '2026-12-30 23:20:59');
INSERT INTO `dish` VALUES (2, '番茄鸡蛋面', '🍜', '/uploads/202612/1798644080198-ece0fd6bd1c0.webp', 10, 16, '简单', 0, 18.00, 380, 30, '约30分钟', '早餐', 1, NULL, '2026-12-14 20:00:00', '2026-12-30 23:21:22');
INSERT INTO `dish` VALUES (3, '冬瓜虾仁汤', '🍤', '/uploads/202612/1798644089160-51d7eeccc4d3.webp', 8, 19, '简单', 0, 22.00, 86, 20, '约20分钟', '早餐', 1, NULL, '2026-12-14 20:00:00', '2026-12-30 23:21:38');
INSERT INTO `dish` VALUES (4, '紫薯燕麦粥', '🍠', '/uploads/202612/1798645011075-5f11fe6e71ad.webp', 12, 16, '简单', 0, 12.00, 230, 20, '约20分钟', '早餐', 1, NULL, '2026-12-14 20:00:00', '2026-12-30 23:36:51');
INSERT INTO `dish` VALUES (5, '清蒸鲈鱼', '🐟', '/uploads/202612/1798645019715-8c576aec6f05.webp', 8, 17, '中等', 0, 48.00, 210, 25, '约25分钟', '晚餐', 1, NULL, '2026-12-14 20:00:00', '2026-12-30 23:37:01');
INSERT INTO `dish` VALUES (6, '玉米排骨汤', '🌽', '/uploads/202612/1798645030454-3d89cb1a41fa.webp', 8, 19, '困难', 0, 38.00, 320, 60, '约60分钟', '60分钟', 1, NULL, '2026-12-14 20:00:00', '2026-12-30 23:37:12');
INSERT INTO `dish` VALUES (7, '蒜蓉西兰花', '🥦', '/uploads/202612/1798645039143-0c8772634e2e.webp', 8, 18, '简单', 0, 16.00, 120, 15, '约15分钟', '15分钟', 1, NULL, '2026-12-14 20:00:00', '2026-12-30 23:37:19');
INSERT INTO `dish` VALUES (8, '番茄牛腩汤', '🍲', '/uploads/202612/1798645048332-fa5189d1105a.webp', 10, 19, '困难', 0, 46.00, 410, 90, '约90分钟', '90分钟', 1, NULL, '2026-12-14 20:00:00', '2026-12-30 23:37:29');
INSERT INTO `dish` VALUES (9, '桂花酒酿圆子', '🍡', '/uploads/202612/1798645071506-df094be9ee09.webp', 12, 20, '中等', 0, 14.00, 220, 25, '约25分钟', '甜品', 1, NULL, '2026-12-14 20:00:00', '2026-12-30 23:37:53');
INSERT INTO `dish` VALUES (10, '麻辣香锅', '🌶️', '/uploads/202612/1798645079296-54c32eeb3fd8.webp', 11, 17, '中等', 3, 42.00, 660, 25, '约25分钟', '25分钟', 1, NULL, '2026-12-14 20:00:00', '2026-12-30 23:38:00');
INSERT INTO `dish` VALUES (11, '酸辣土豆丝', '🥔', '/uploads/202612/1798645085788-18fb16bd2494.webp', 11, 18, '简单', 2, 14.00, 180, 10, '约10分钟', '10分钟', 1, NULL, '2026-12-14 20:00:00', '2026-12-30 23:38:06');
INSERT INTO `dish` VALUES (12, '小炒黄牛肉', '🥩', '/uploads/202612/1798645093655-9c0b20e2c220.webp', 11, 17, '中等', 2, 45.00, 520, 20, '约20分钟', '20分钟', 1, NULL, '2026-12-14 20:00:00', '2026-12-30 23:38:14');
INSERT INTO `dish` VALUES (13, '麻婆豆腐', '🍛', '/uploads/202612/1798645101495-c5afdc29fd91.webp', 11, 17, '中等', 2, 20.00, 320, 15, '约15分钟', '15分钟', 1, NULL, '2026-12-14 20:00:00', '2026-12-30 23:38:22');
INSERT INTO `dish` VALUES (14, '红豆双皮奶', '🍮', '/uploads/202612/1798645112747-582c20f2694a.webp', 12, 20, '中等', 0, 16.00, 260, 40, '约40分钟', '甜品', 1, NULL, '2026-12-14 20:00:00', '2026-12-30 23:38:34');
INSERT INTO `dish` VALUES (15, '抹茶红豆卷', '🍥', '/uploads/202612/1798645120974-33a852dfbe4c.webp', 12, 20, '困难', 0, 22.00, 300, 50, '约50分钟', '甜品', 1, NULL, '2026-12-14 20:00:00', '2026-12-30 23:38:41');
INSERT INTO `dish` VALUES (16, '焦糖布丁', '🍮', '/uploads/202612/1798645128926-555926e68fb9.webp', 12, 20, '中等', 0, 18.00, 240, 35, '约35分钟', '甜品', 1, NULL, '2026-12-14 20:00:00', '2026-12-30 23:38:49');
INSERT INTO `dish` VALUES (20, '番茄肥牛卷', '🍲', '/uploads/202612/1798645136082-b2b35d4ada9e.webp', 10, 17, '简单', 0, 28.00, 420, 20, '约20分钟', '20分钟', 1, NULL, '2026-12-18 22:48:59', '2026-12-30 23:38:57');
INSERT INTO `dish` VALUES (22, '可可燕麦曲奇（无黄油版）', '🍰', '/uploads/202612/1797608550236-2b0dde42a24c.webp', 12, 20, '简单', 0, 20.00, 300, 15, '约15分钟', '15分钟', 1, NULL, '2026-12-18 23:52:02', '2026-12-18 23:52:02');

-- ----------------------------
-- Table structure for dish_category
-- ----------------------------
DROP TABLE IF EXISTS `dish_category`;
CREATE TABLE `dish_category`  (
  `dish_id` int(10) UNSIGNED NOT NULL,
  `dict_item_id` int(10) UNSIGNED NOT NULL COMMENT '字典ID（dim=categories）',
  PRIMARY KEY (`dish_id`, `dict_item_id`) USING BTREE,
  INDEX `idx_dc_item`(`dict_item_id`) USING BTREE,
  CONSTRAINT `fk_dc_dish` FOREIGN KEY (`dish_id`) REFERENCES `dish` (`id`) ON DELETE CASCADE ON UPDATE RESTRICT,
  CONSTRAINT `fk_dc_item` FOREIGN KEY (`dict_item_id`) REFERENCES `dictionary_item` (`id`) ON DELETE RESTRICT ON UPDATE RESTRICT
) ENGINE = InnoDB CHARACTER SET = utf8mb4 COLLATE = utf8mb4_general_ci COMMENT = '菜品-分类' ROW_FORMAT = Dynamic;

-- ----------------------------
-- Records of dish_category
-- ----------------------------
INSERT INTO `dish_category` VALUES (1, 1);
INSERT INTO `dish_category` VALUES (2, 1);
INSERT INTO `dish_category` VALUES (3, 1);
INSERT INTO `dish_category` VALUES (4, 1);
INSERT INTO `dish_category` VALUES (5, 2);
INSERT INTO `dish_category` VALUES (6, 2);
INSERT INTO `dish_category` VALUES (7, 2);
INSERT INTO `dish_category` VALUES (8, 2);
INSERT INTO `dish_category` VALUES (2, 3);
INSERT INTO `dish_category` VALUES (4, 3);
INSERT INTO `dish_category` VALUES (7, 3);
INSERT INTO `dish_category` VALUES (11, 3);
INSERT INTO `dish_category` VALUES (20, 3);
INSERT INTO `dish_category` VALUES (10, 4);
INSERT INTO `dish_category` VALUES (11, 4);
INSERT INTO `dish_category` VALUES (12, 4);
INSERT INTO `dish_category` VALUES (13, 4);
INSERT INTO `dish_category` VALUES (3, 5);
INSERT INTO `dish_category` VALUES (6, 5);
INSERT INTO `dish_category` VALUES (8, 5);
INSERT INTO `dish_category` VALUES (9, 5);
INSERT INTO `dish_category` VALUES (20, 5);
INSERT INTO `dish_category` VALUES (9, 6);
INSERT INTO `dish_category` VALUES (14, 6);
INSERT INTO `dish_category` VALUES (15, 6);
INSERT INTO `dish_category` VALUES (16, 6);
INSERT INTO `dish_category` VALUES (22, 6);

-- ----------------------------
-- Table structure for dish_ingredient
-- ----------------------------
DROP TABLE IF EXISTS `dish_ingredient`;
CREATE TABLE `dish_ingredient`  (
  `dish_id` int(10) UNSIGNED NOT NULL,
  `dict_item_id` int(10) UNSIGNED NOT NULL COMMENT '字典ID（dim=ingredients）',
  PRIMARY KEY (`dish_id`, `dict_item_id`) USING BTREE,
  INDEX `idx_di_item`(`dict_item_id`) USING BTREE,
  CONSTRAINT `fk_di_dish` FOREIGN KEY (`dish_id`) REFERENCES `dish` (`id`) ON DELETE CASCADE ON UPDATE RESTRICT,
  CONSTRAINT `fk_di_item` FOREIGN KEY (`dict_item_id`) REFERENCES `dictionary_item` (`id`) ON DELETE RESTRICT ON UPDATE RESTRICT
) ENGINE = InnoDB CHARACTER SET = utf8mb4 COLLATE = utf8mb4_general_ci COMMENT = '菜品-主要食材' ROW_FORMAT = Dynamic;

-- ----------------------------
-- Records of dish_ingredient
-- ----------------------------
INSERT INTO `dish_ingredient` VALUES (1, 22);
INSERT INTO `dish_ingredient` VALUES (6, 23);
INSERT INTO `dish_ingredient` VALUES (8, 23);
INSERT INTO `dish_ingredient` VALUES (10, 23);
INSERT INTO `dish_ingredient` VALUES (12, 23);
INSERT INTO `dish_ingredient` VALUES (13, 23);
INSERT INTO `dish_ingredient` VALUES (20, 23);
INSERT INTO `dish_ingredient` VALUES (3, 24);
INSERT INTO `dish_ingredient` VALUES (5, 24);
INSERT INTO `dish_ingredient` VALUES (2, 25);
INSERT INTO `dish_ingredient` VALUES (14, 25);
INSERT INTO `dish_ingredient` VALUES (15, 25);
INSERT INTO `dish_ingredient` VALUES (16, 25);
INSERT INTO `dish_ingredient` VALUES (22, 25);
INSERT INTO `dish_ingredient` VALUES (14, 26);
INSERT INTO `dish_ingredient` VALUES (15, 26);
INSERT INTO `dish_ingredient` VALUES (16, 26);
INSERT INTO `dish_ingredient` VALUES (10, 27);
INSERT INTO `dish_ingredient` VALUES (13, 27);
INSERT INTO `dish_ingredient` VALUES (14, 27);
INSERT INTO `dish_ingredient` VALUES (15, 27);
INSERT INTO `dish_ingredient` VALUES (1, 28);
INSERT INTO `dish_ingredient` VALUES (2, 28);
INSERT INTO `dish_ingredient` VALUES (3, 28);
INSERT INTO `dish_ingredient` VALUES (6, 28);
INSERT INTO `dish_ingredient` VALUES (7, 28);
INSERT INTO `dish_ingredient` VALUES (8, 28);
INSERT INTO `dish_ingredient` VALUES (10, 28);
INSERT INTO `dish_ingredient` VALUES (11, 28);
INSERT INTO `dish_ingredient` VALUES (12, 28);
INSERT INTO `dish_ingredient` VALUES (20, 28);
INSERT INTO `dish_ingredient` VALUES (8, 29);
INSERT INTO `dish_ingredient` VALUES (10, 29);
INSERT INTO `dish_ingredient` VALUES (1, 30);
INSERT INTO `dish_ingredient` VALUES (2, 30);
INSERT INTO `dish_ingredient` VALUES (4, 30);
INSERT INTO `dish_ingredient` VALUES (9, 30);
INSERT INTO `dish_ingredient` VALUES (15, 30);
INSERT INTO `dish_ingredient` VALUES (4, 31);
INSERT INTO `dish_ingredient` VALUES (11, 31);

-- ----------------------------
-- Table structure for dish_material
-- ----------------------------
DROP TABLE IF EXISTS `dish_material`;
CREATE TABLE `dish_material`  (
  `id` int(10) UNSIGNED NOT NULL AUTO_INCREMENT,
  `dish_id` int(10) UNSIGNED NOT NULL,
  `name` varchar(60) CHARACTER SET utf8mb4 COLLATE utf8mb4_general_ci NOT NULL COMMENT '食材名称',
  `amount` varchar(30) CHARACTER SET utf8mb4 COLLATE utf8mb4_general_ci NOT NULL DEFAULT '' COMMENT '用量',
  `sort_no` int(11) NOT NULL DEFAULT 0,
  PRIMARY KEY (`id`) USING BTREE,
  INDEX `idx_mat_dish`(`dish_id`, `sort_no`) USING BTREE,
  CONSTRAINT `fk_mat_dish` FOREIGN KEY (`dish_id`) REFERENCES `dish` (`id`) ON DELETE CASCADE ON UPDATE RESTRICT
) ENGINE = InnoDB AUTO_INCREMENT = 194 CHARACTER SET = utf8mb4 COLLATE = utf8mb4_general_ci COMMENT = '菜品所需食材' ROW_FORMAT = Dynamic;

-- ----------------------------
-- Records of dish_material
-- ----------------------------
INSERT INTO `dish_material` VALUES (94, 22, '即食燕麦', '100g', 0);
INSERT INTO `dish_material` VALUES (95, 22, '香蕉', '1根', 1);
INSERT INTO `dish_material` VALUES (96, 22, '可可粉', '10g', 2);
INSERT INTO `dish_material` VALUES (97, 22, '鸡蛋', '半个', 3);
INSERT INTO `dish_material` VALUES (98, 22, '糖', '少许', 4);
INSERT INTO `dish_material` VALUES (106, 1, '鸡胸肉', '150g', 0);
INSERT INTO `dish_material` VALUES (107, 1, '杂粮饭', '1 碗', 1);
INSERT INTO `dish_material` VALUES (108, 1, '西兰花', '100g', 2);
INSERT INTO `dish_material` VALUES (109, 1, '玉米粒', '50g', 3);
INSERT INTO `dish_material` VALUES (110, 1, '黑胡椒、生抽、橄榄油', '适量', 4);
INSERT INTO `dish_material` VALUES (111, 2, '鸡蛋', '2 个', 0);
INSERT INTO `dish_material` VALUES (112, 2, '番茄', '2 个', 1);
INSERT INTO `dish_material` VALUES (113, 2, '挂面', '1 把', 2);
INSERT INTO `dish_material` VALUES (114, 2, '葱花、盐、糖', '适量', 3);
INSERT INTO `dish_material` VALUES (115, 3, '冬瓜', '300g', 0);
INSERT INTO `dish_material` VALUES (116, 3, '虾仁', '100g', 1);
INSERT INTO `dish_material` VALUES (117, 3, '姜片', '2 片', 2);
INSERT INTO `dish_material` VALUES (118, 3, '盐、白胡椒粉', '适量', 3);
INSERT INTO `dish_material` VALUES (119, 4, '紫薯', '1 个', 0);
INSERT INTO `dish_material` VALUES (120, 4, '燕麦片', '50g', 1);
INSERT INTO `dish_material` VALUES (121, 4, '牛奶', '200ml', 2);
INSERT INTO `dish_material` VALUES (122, 4, '清水', '300ml', 3);
INSERT INTO `dish_material` VALUES (123, 5, '鲈鱼', '1 条', 0);
INSERT INTO `dish_material` VALUES (124, 5, '姜', '1 块', 1);
INSERT INTO `dish_material` VALUES (125, 5, '葱', '2 根', 2);
INSERT INTO `dish_material` VALUES (126, 5, '蒸鱼豉油', '2 勺', 3);
INSERT INTO `dish_material` VALUES (127, 5, '料酒', '1 勺', 4);
INSERT INTO `dish_material` VALUES (128, 6, '排骨', '400g', 0);
INSERT INTO `dish_material` VALUES (129, 6, '甜玉米', '1 根', 1);
INSERT INTO `dish_material` VALUES (130, 6, '胡萝卜', '1 根', 2);
INSERT INTO `dish_material` VALUES (131, 6, '姜', '3 片', 3);
INSERT INTO `dish_material` VALUES (132, 6, '盐', '适量', 4);
INSERT INTO `dish_material` VALUES (133, 7, '西兰花', '1 颗', 0);
INSERT INTO `dish_material` VALUES (134, 7, '大蒜', '4 瓣', 1);
INSERT INTO `dish_material` VALUES (135, 7, '盐、生抽', '适量', 2);
INSERT INTO `dish_material` VALUES (136, 8, '牛腩', '400g', 0);
INSERT INTO `dish_material` VALUES (137, 8, '番茄', '3 个', 1);
INSERT INTO `dish_material` VALUES (138, 8, '洋葱', '半个', 2);
INSERT INTO `dish_material` VALUES (139, 8, '姜', '3 片', 3);
INSERT INTO `dish_material` VALUES (140, 8, '番茄酱', '1 勺', 4);
INSERT INTO `dish_material` VALUES (141, 8, '盐', '适量', 5);
INSERT INTO `dish_material` VALUES (142, 9, '小圆子', '150g', 0);
INSERT INTO `dish_material` VALUES (143, 9, '酒酿', '3 勺', 1);
INSERT INTO `dish_material` VALUES (144, 9, '干桂花', '1 小撮', 2);
INSERT INTO `dish_material` VALUES (145, 9, '枸杞', '少许', 3);
INSERT INTO `dish_material` VALUES (146, 9, '冰糖', '适量', 4);
INSERT INTO `dish_material` VALUES (147, 10, '午餐肉或五花肉', '100g', 0);
INSERT INTO `dish_material` VALUES (148, 10, '藕片、土豆片', '适量', 1);
INSERT INTO `dish_material` VALUES (149, 10, '西兰花、金针菇', '适量', 2);
INSERT INTO `dish_material` VALUES (150, 10, '火锅底料', '1 小块', 3);
INSERT INTO `dish_material` VALUES (151, 10, '干辣椒、花椒', '适量', 4);
INSERT INTO `dish_material` VALUES (152, 11, '土豆', '2 个', 0);
INSERT INTO `dish_material` VALUES (153, 11, '干辣椒', '3 个', 1);
INSERT INTO `dish_material` VALUES (154, 11, '蒜', '2 瓣', 2);
INSERT INTO `dish_material` VALUES (155, 11, '白醋', '1 勺', 3);
INSERT INTO `dish_material` VALUES (156, 11, '盐', '适量', 4);
INSERT INTO `dish_material` VALUES (157, 12, '黄牛肉', '250g', 0);
INSERT INTO `dish_material` VALUES (158, 12, '青红椒', '各 1 个', 1);
INSERT INTO `dish_material` VALUES (159, 12, '香菜', '1 小把', 2);
INSERT INTO `dish_material` VALUES (160, 12, '蒜', '2 瓣', 3);
INSERT INTO `dish_material` VALUES (161, 12, '生抽、蚝油、淀粉', '适量', 4);
INSERT INTO `dish_material` VALUES (162, 13, '嫩豆腐', '1 盒', 0);
INSERT INTO `dish_material` VALUES (163, 13, '猪肉末', '100g', 1);
INSERT INTO `dish_material` VALUES (164, 13, '豆瓣酱', '1 勺', 2);
INSERT INTO `dish_material` VALUES (165, 13, '花椒粉、蒜末、葱花', '适量', 3);
INSERT INTO `dish_material` VALUES (166, 13, '水淀粉', '适量', 4);
INSERT INTO `dish_material` VALUES (167, 14, '全脂牛奶', '250ml', 0);
INSERT INTO `dish_material` VALUES (168, 14, '蛋清', '2 个', 1);
INSERT INTO `dish_material` VALUES (169, 14, '细砂糖', '20g', 2);
INSERT INTO `dish_material` VALUES (170, 14, '蜜红豆', '适量', 3);
INSERT INTO `dish_material` VALUES (171, 15, '鸡蛋', '4 个', 0);
INSERT INTO `dish_material` VALUES (172, 15, '低筋面粉', '60g', 1);
INSERT INTO `dish_material` VALUES (173, 15, '抹茶粉', '8g', 2);
INSERT INTO `dish_material` VALUES (174, 15, '牛奶', '50ml', 3);
INSERT INTO `dish_material` VALUES (175, 15, '玉米油', '40ml', 4);
INSERT INTO `dish_material` VALUES (176, 15, '细砂糖', '50g', 5);
INSERT INTO `dish_material` VALUES (177, 15, '蜜红豆', '适量', 6);
INSERT INTO `dish_material` VALUES (178, 16, '牛奶', '250ml', 0);
INSERT INTO `dish_material` VALUES (179, 16, '鸡蛋', '2 个', 1);
INSERT INTO `dish_material` VALUES (180, 16, '细砂糖', '60g', 2);
INSERT INTO `dish_material` VALUES (181, 16, '香草精', '2 滴', 3);
INSERT INTO `dish_material` VALUES (182, 20, '肥牛卷', '250g', 0);
INSERT INTO `dish_material` VALUES (183, 20, '番茄', '2个', 1);
INSERT INTO `dish_material` VALUES (184, 20, '金针菇', '100g', 2);
INSERT INTO `dish_material` VALUES (185, 20, '洋葱', '半个', 3);
INSERT INTO `dish_material` VALUES (186, 20, '蒜', '2瓣', 4);
INSERT INTO `dish_material` VALUES (187, 20, '生抽', '1勺', 5);
INSERT INTO `dish_material` VALUES (188, 20, '番茄酱', '1勺', 6);
INSERT INTO `dish_material` VALUES (189, 20, '盐、糖', '适量', 7);

-- ----------------------------
-- Table structure for dish_scene
-- ----------------------------
DROP TABLE IF EXISTS `dish_scene`;
CREATE TABLE `dish_scene`  (
  `dish_id` int(10) UNSIGNED NOT NULL,
  `dict_item_id` int(10) UNSIGNED NOT NULL COMMENT '字典ID（dim=scenes）',
  PRIMARY KEY (`dish_id`, `dict_item_id`) USING BTREE,
  INDEX `idx_ds_item`(`dict_item_id`) USING BTREE,
  CONSTRAINT `fk_ds_dish` FOREIGN KEY (`dish_id`) REFERENCES `dish` (`id`) ON DELETE CASCADE ON UPDATE RESTRICT,
  CONSTRAINT `fk_ds_item` FOREIGN KEY (`dict_item_id`) REFERENCES `dictionary_item` (`id`) ON DELETE RESTRICT ON UPDATE RESTRICT
) ENGINE = InnoDB CHARACTER SET = utf8mb4 COLLATE = utf8mb4_general_ci COMMENT = '菜品-适用场景' ROW_FORMAT = Dynamic;

-- ----------------------------
-- Records of dish_scene
-- ----------------------------
INSERT INTO `dish_scene` VALUES (2, 33);
INSERT INTO `dish_scene` VALUES (4, 33);
INSERT INTO `dish_scene` VALUES (1, 34);
INSERT INTO `dish_scene` VALUES (2, 34);
INSERT INTO `dish_scene` VALUES (3, 34);
INSERT INTO `dish_scene` VALUES (5, 34);
INSERT INTO `dish_scene` VALUES (6, 34);
INSERT INTO `dish_scene` VALUES (7, 34);
INSERT INTO `dish_scene` VALUES (8, 34);
INSERT INTO `dish_scene` VALUES (10, 34);
INSERT INTO `dish_scene` VALUES (11, 34);
INSERT INTO `dish_scene` VALUES (12, 34);
INSERT INTO `dish_scene` VALUES (13, 34);
INSERT INTO `dish_scene` VALUES (20, 34);
INSERT INTO `dish_scene` VALUES (1, 35);
INSERT INTO `dish_scene` VALUES (3, 35);
INSERT INTO `dish_scene` VALUES (5, 35);
INSERT INTO `dish_scene` VALUES (6, 35);
INSERT INTO `dish_scene` VALUES (7, 35);
INSERT INTO `dish_scene` VALUES (8, 35);
INSERT INTO `dish_scene` VALUES (10, 35);
INSERT INTO `dish_scene` VALUES (11, 35);
INSERT INTO `dish_scene` VALUES (12, 35);
INSERT INTO `dish_scene` VALUES (13, 35);
INSERT INTO `dish_scene` VALUES (20, 35);
INSERT INTO `dish_scene` VALUES (2, 36);
INSERT INTO `dish_scene` VALUES (9, 36);
INSERT INTO `dish_scene` VALUES (9, 37);
INSERT INTO `dish_scene` VALUES (14, 37);
INSERT INTO `dish_scene` VALUES (15, 37);
INSERT INTO `dish_scene` VALUES (16, 37);
INSERT INTO `dish_scene` VALUES (22, 37);
INSERT INTO `dish_scene` VALUES (10, 38);
INSERT INTO `dish_scene` VALUES (11, 38);
INSERT INTO `dish_scene` VALUES (12, 38);
INSERT INTO `dish_scene` VALUES (13, 38);
INSERT INTO `dish_scene` VALUES (20, 38);
INSERT INTO `dish_scene` VALUES (1, 39);
INSERT INTO `dish_scene` VALUES (3, 39);
INSERT INTO `dish_scene` VALUES (4, 39);
INSERT INTO `dish_scene` VALUES (5, 39);
INSERT INTO `dish_scene` VALUES (7, 39);
INSERT INTO `dish_scene` VALUES (5, 40);
INSERT INTO `dish_scene` VALUES (6, 40);
INSERT INTO `dish_scene` VALUES (8, 40);
INSERT INTO `dish_scene` VALUES (12, 40);

-- ----------------------------
-- Table structure for dish_step
-- ----------------------------
DROP TABLE IF EXISTS `dish_step`;
CREATE TABLE `dish_step`  (
  `id` int(10) UNSIGNED NOT NULL AUTO_INCREMENT,
  `dish_id` int(10) UNSIGNED NOT NULL,
  `step_no` int(11) NOT NULL COMMENT '第几步（从1开始）',
  `content` varchar(500) CHARACTER SET utf8mb4 COLLATE utf8mb4_general_ci NOT NULL COMMENT '步骤内容',
  PRIMARY KEY (`id`) USING BTREE,
  UNIQUE INDEX `uk_step_dish_no`(`dish_id`, `step_no`) USING BTREE,
  CONSTRAINT `fk_step_dish` FOREIGN KEY (`dish_id`) REFERENCES `dish` (`id`) ON DELETE CASCADE ON UPDATE RESTRICT
) ENGINE = InnoDB AUTO_INCREMENT = 188 CHARACTER SET = utf8mb4 COLLATE = utf8mb4_general_ci COMMENT = '菜品烹饪步骤（可自定义多步）' ROW_FORMAT = Dynamic;

-- ----------------------------
-- Records of dish_step
-- ----------------------------
INSERT INTO `dish_step` VALUES (92, 22, 1, '香蕉压成泥，和其他材料拌匀。');
INSERT INTO `dish_step` VALUES (93, 22, 2, '分成小饼摆在烤盘上。');
INSERT INTO `dish_step` VALUES (94, 22, 3, '烤箱 170℃ 烤 15 分钟。');
INSERT INTO `dish_step` VALUES (102, 1, 1, '鸡胸肉横切成两片，用黑胡椒、生抽和少许橄榄油抓匀，腌 10 分钟。');
INSERT INTO `dish_step` VALUES (103, 1, 2, '西兰花掰小朵、玉米粒洗净，焯水 2 分钟后捞出沥干。');
INSERT INTO `dish_step` VALUES (104, 1, 3, '平底锅刷薄油，中火把鸡胸肉每面煎 3~4 分钟，至表面金黄、内部全熟。');
INSERT INTO `dish_step` VALUES (105, 1, 4, '煎好的鸡胸肉切成条，和杂粮饭、西兰花、玉米粒一起装碗。');
INSERT INTO `dish_step` VALUES (106, 1, 5, '按口味撒一点黑胡椒或淋少许生抽，拌匀即可开吃。');
INSERT INTO `dish_step` VALUES (107, 2, 1, '番茄顶部划十字，开水烫一下去皮，切小块；鸡蛋打散加少许盐。');
INSERT INTO `dish_step` VALUES (108, 2, 2, '热锅下油，倒入蛋液炒至凝固盛出。');
INSERT INTO `dish_step` VALUES (109, 2, 3, '用底油炒番茄小块，加少许糖和盐，炒出红汁。');
INSERT INTO `dish_step` VALUES (110, 2, 4, '加两碗清水煮开，放入挂面煮至喜欢的软硬。');
INSERT INTO `dish_step` VALUES (111, 2, 5, '倒回炒好的鸡蛋，撒葱花，出锅。');
INSERT INTO `dish_step` VALUES (112, 3, 1, '冬瓜去皮去瓤，切薄片；虾仁去虾线，用少许盐和料酒抓洗。');
INSERT INTO `dish_step` VALUES (113, 3, 2, '锅中加清水和姜片烧开。');
INSERT INTO `dish_step` VALUES (114, 3, 3, '下冬瓜片煮 5 分钟至半透明。');
INSERT INTO `dish_step` VALUES (115, 3, 4, '放入虾仁再煮 2 分钟，虾仁变红卷曲即可。');
INSERT INTO `dish_step` VALUES (116, 3, 5, '加盐和白胡椒粉调味，关火。');
INSERT INTO `dish_step` VALUES (117, 4, 1, '紫薯去皮切小丁，上锅蒸 10 分钟或微波高火 3 分钟。');
INSERT INTO `dish_step` VALUES (118, 4, 2, '小锅中加清水和燕麦片，中小火煮 3 分钟至浓稠。');
INSERT INTO `dish_step` VALUES (119, 4, 3, '倒入牛奶继续煮开 1 分钟，注意搅拌防糊底。');
INSERT INTO `dish_step` VALUES (120, 4, 4, '加入蒸好的紫薯丁，再煮 1 分钟即可。');
INSERT INTO `dish_step` VALUES (121, 5, 1, '鲈鱼处理干净，两面划两刀，抹少许料酒和盐，鱼身放姜片腌 10 分钟。');
INSERT INTO `dish_step` VALUES (122, 5, 2, '盘底垫葱段，放上鲈鱼，水开后上锅大火蒸 8~10 分钟。');
INSERT INTO `dish_step` VALUES (123, 5, 3, '倒掉盘里蒸出的腥水，重新铺上葱丝、姜丝。');
INSERT INTO `dish_step` VALUES (124, 5, 4, '淋上蒸鱼豉油，另起锅把油烧热，浇在葱丝上激出香味。');
INSERT INTO `dish_step` VALUES (125, 6, 1, '排骨冷水下锅，加姜片和料酒焯水，撇去浮沫后捞出洗净。');
INSERT INTO `dish_step` VALUES (126, 6, 2, '玉米切段，胡萝卜滚刀切块。');
INSERT INTO `dish_step` VALUES (127, 6, 3, '排骨、玉米、胡萝卜和姜片一起放入汤锅，加足量清水。');
INSERT INTO `dish_step` VALUES (128, 6, 4, '大火烧开后转小火炖 50~60 分钟。');
INSERT INTO `dish_step` VALUES (129, 6, 5, '出锅前加盐调味即可。');
INSERT INTO `dish_step` VALUES (130, 7, 1, '西兰花掰小朵，用淡盐水泡 10 分钟后冲洗干净。');
INSERT INTO `dish_step` VALUES (131, 7, 2, '烧一锅开水，加少许盐和几滴油，西兰花焯水 1~2 分钟捞出。');
INSERT INTO `dish_step` VALUES (132, 7, 3, '蒜切末，热锅冷油小火炒香蒜末。');
INSERT INTO `dish_step` VALUES (133, 7, 4, '倒入西兰花大火翻炒 1 分钟，加盐和少许生抽调味。');
INSERT INTO `dish_step` VALUES (134, 8, 1, '牛腩切块，冷水下锅加姜片焯水，捞出洗净。');
INSERT INTO `dish_step` VALUES (135, 8, 2, '番茄去皮切块，洋葱切块。');
INSERT INTO `dish_step` VALUES (136, 8, 3, '热锅少油炒香洋葱，下番茄炒出汁，加一勺番茄酱。');
INSERT INTO `dish_step` VALUES (137, 8, 4, '放入牛腩翻炒均匀，加热水没过食材。');
INSERT INTO `dish_step` VALUES (138, 8, 5, '大火烧开转小火炖 80 分钟，最后加盐调味。');
INSERT INTO `dish_step` VALUES (139, 9, 1, '锅中烧水，水开后下小圆子，轻轻搅动防止粘底。');
INSERT INTO `dish_step` VALUES (140, 9, 2, '圆子浮起后再煮 1 分钟至全部漂浮。');
INSERT INTO `dish_step` VALUES (141, 9, 3, '加入酒酿和冰糖，小火煮 1 分钟。');
INSERT INTO `dish_step` VALUES (142, 9, 4, '放入枸杞，关火后撒上干桂花。');
INSERT INTO `dish_step` VALUES (143, 10, 1, '蔬菜洗净切好，肉类切片。');
INSERT INTO `dish_step` VALUES (144, 10, 2, '西兰花、藕片、土豆片焯水 2 分钟捞出。');
INSERT INTO `dish_step` VALUES (145, 10, 3, '热锅少油，小火炒香火锅底料、干辣椒和花椒。');
INSERT INTO `dish_step` VALUES (146, 10, 4, '先下肉片炒变色，再倒入所有蔬菜翻炒均匀。');
INSERT INTO `dish_step` VALUES (147, 10, 5, '加少许生抽和糖调味，炒 2 分钟出锅。');
INSERT INTO `dish_step` VALUES (148, 11, 1, '土豆去皮切细丝，放清水里洗去表面淀粉，沥干。');
INSERT INTO `dish_step` VALUES (149, 11, 2, '热锅冷油，下干辣椒和蒜末小火爆香。');
INSERT INTO `dish_step` VALUES (150, 11, 3, '倒入土豆丝大火快速翻炒 1 分钟。');
INSERT INTO `dish_step` VALUES (151, 11, 4, '沿锅边淋入白醋，加盐继续炒 30 秒至断生。');
INSERT INTO `dish_step` VALUES (152, 11, 5, '喜欢爽脆的可以立刻出锅。');
INSERT INTO `dish_step` VALUES (153, 12, 1, '牛肉逆纹切薄片，加生抽、蚝油、淀粉和少许油抓匀腌 10 分钟。');
INSERT INTO `dish_step` VALUES (154, 12, 2, '青红椒切丝，蒜切片，香菜切段。');
INSERT INTO `dish_step` VALUES (155, 12, 3, '热锅下油，大火把牛肉快速炒至变色盛出。');
INSERT INTO `dish_step` VALUES (156, 12, 4, '原锅爆香蒜片和椒丝，倒回牛肉翻炒。');
INSERT INTO `dish_step` VALUES (157, 12, 5, '加香菜段，淋少许生抽翻匀出锅。');
INSERT INTO `dish_step` VALUES (158, 13, 1, '豆腐切小方块，放淡盐水中焯水 1 分钟，捞出沥干。');
INSERT INTO `dish_step` VALUES (159, 13, 2, '热锅下油，炒散肉末至变色。');
INSERT INTO `dish_step` VALUES (160, 13, 3, '加入豆瓣酱和蒜末，小火炒出红油。');
INSERT INTO `dish_step` VALUES (161, 13, 4, '加一小碗水烧开，放豆腐轻轻推匀，煮 3 分钟。');
INSERT INTO `dish_step` VALUES (162, 13, 5, '分两次淋入水淀粉勾芡，撒花椒粉和葱花出锅。');
INSERT INTO `dish_step` VALUES (163, 14, 1, '牛奶煮至边缘起小泡，倒入碗中放凉，表面会结一层奶皮。');
INSERT INTO `dish_step` VALUES (164, 14, 2, '用筷子把奶皮边缘挑开一个小口，把牛奶慢慢倒出，奶皮留在碗底。');
INSERT INTO `dish_step` VALUES (165, 14, 3, '牛奶加蛋清和细砂糖搅匀，过筛两次。');
INSERT INTO `dish_step` VALUES (166, 14, 4, '沿碗边把蛋奶液慢慢倒回有奶皮的碗里。');
INSERT INTO `dish_step` VALUES (167, 14, 5, '盖上保鲜膜，水开后上锅中火蒸 12 分钟，关火焖 5 分钟。');
INSERT INTO `dish_step` VALUES (168, 14, 6, '放凉后加上蜜红豆即可。');
INSERT INTO `dish_step` VALUES (169, 15, 1, '蛋清蛋黄分离，蛋黄加牛奶、玉米油拌匀，筛入面粉和抹茶粉拌成面糊。');
INSERT INTO `dish_step` VALUES (170, 15, 2, '蛋清分三次加糖打至湿性发泡。');
INSERT INTO `dish_step` VALUES (171, 15, 3, '取三分之一蛋白霜与面糊翻拌，再倒回剩余蛋白霜中拌匀。');
INSERT INTO `dish_step` VALUES (172, 15, 4, '倒入铺油纸的烤盘，170℃ 烤 18 分钟，取出晾至温热。');
INSERT INTO `dish_step` VALUES (173, 15, 5, '抹上淡奶油或少许果酱，铺上蜜红豆，卷起定型。');
INSERT INTO `dish_step` VALUES (174, 15, 6, '冷藏 30 分钟后切片。');
INSERT INTO `dish_step` VALUES (175, 16, 1, '小锅中放 40g 糖加少许水，小火煮至琥珀色焦糖，倒入模具底部。');
INSERT INTO `dish_step` VALUES (176, 16, 2, '牛奶小火加热至微温，加剩余糖搅至融化。');
INSERT INTO `dish_step` VALUES (177, 16, 3, '鸡蛋打散，慢慢倒入温牛奶搅匀，过筛。');
INSERT INTO `dish_step` VALUES (178, 16, 4, '倒入模具，盖锡纸，水浴法 160℃ 烤 35 分钟。');
INSERT INTO `dish_step` VALUES (179, 16, 5, '放凉后冷藏，倒扣脱模。');
INSERT INTO `dish_step` VALUES (180, 20, 1, '番茄去皮切块，洋葱切丝，金针菇去根撕散，蒜切末。');
INSERT INTO `dish_step` VALUES (181, 20, 2, '烧一锅水，肥牛卷下锅焯水 10 秒，变色后立刻捞出。');
INSERT INTO `dish_step` VALUES (182, 20, 3, '热锅少油，炒香蒜末和洋葱，下番茄块炒出汁，加番茄酱和生抽。');
INSERT INTO `dish_step` VALUES (183, 20, 4, '加一碗水煮开，放入金针菇煮 2 分钟，再倒入肥牛卷，加盐和糖调味，煮开即可。');

-- ----------------------------
-- Table structure for dish_tag
-- ----------------------------
DROP TABLE IF EXISTS `dish_tag`;
CREATE TABLE `dish_tag`  (
  `dish_id` int(10) UNSIGNED NOT NULL,
  `tag_id` int(10) UNSIGNED NOT NULL,
  `sort_no` int(11) NOT NULL DEFAULT 0,
  PRIMARY KEY (`dish_id`, `tag_id`) USING BTREE,
  INDEX `idx_dt_tag`(`tag_id`) USING BTREE,
  CONSTRAINT `fk_dt_dish` FOREIGN KEY (`dish_id`) REFERENCES `dish` (`id`) ON DELETE CASCADE ON UPDATE RESTRICT,
  CONSTRAINT `fk_dt_tag` FOREIGN KEY (`tag_id`) REFERENCES `tag` (`id`) ON DELETE CASCADE ON UPDATE RESTRICT
) ENGINE = InnoDB CHARACTER SET = utf8mb4 COLLATE = utf8mb4_general_ci COMMENT = '菜品-标签' ROW_FORMAT = Dynamic;

-- ----------------------------
-- Records of dish_tag
-- ----------------------------
INSERT INTO `dish_tag` VALUES (1, 1, 0);
INSERT INTO `dish_tag` VALUES (1, 2, 1);
INSERT INTO `dish_tag` VALUES (2, 1, 0);
INSERT INTO `dish_tag` VALUES (2, 2, 1);
INSERT INTO `dish_tag` VALUES (3, 1, 0);
INSERT INTO `dish_tag` VALUES (3, 2, 1);
INSERT INTO `dish_tag` VALUES (4, 1, 0);
INSERT INTO `dish_tag` VALUES (4, 3, 1);
INSERT INTO `dish_tag` VALUES (5, 2, 0);
INSERT INTO `dish_tag` VALUES (5, 4, 1);
INSERT INTO `dish_tag` VALUES (6, 5, 0);
INSERT INTO `dish_tag` VALUES (6, 6, 1);
INSERT INTO `dish_tag` VALUES (7, 1, 0);
INSERT INTO `dish_tag` VALUES (7, 7, 1);
INSERT INTO `dish_tag` VALUES (8, 2, 0);
INSERT INTO `dish_tag` VALUES (8, 8, 1);
INSERT INTO `dish_tag` VALUES (9, 9, 0);
INSERT INTO `dish_tag` VALUES (9, 10, 1);
INSERT INTO `dish_tag` VALUES (10, 11, 0);
INSERT INTO `dish_tag` VALUES (10, 12, 1);
INSERT INTO `dish_tag` VALUES (11, 12, 1);
INSERT INTO `dish_tag` VALUES (11, 13, 0);
INSERT INTO `dish_tag` VALUES (12, 2, 0);
INSERT INTO `dish_tag` VALUES (12, 12, 1);
INSERT INTO `dish_tag` VALUES (13, 12, 1);
INSERT INTO `dish_tag` VALUES (13, 14, 0);
INSERT INTO `dish_tag` VALUES (14, 15, 0);
INSERT INTO `dish_tag` VALUES (14, 16, 1);
INSERT INTO `dish_tag` VALUES (15, 17, 0);
INSERT INTO `dish_tag` VALUES (15, 18, 1);
INSERT INTO `dish_tag` VALUES (16, 15, 0);
INSERT INTO `dish_tag` VALUES (16, 16, 1);
INSERT INTO `dish_tag` VALUES (20, 2, 0);
INSERT INTO `dish_tag` VALUES (20, 12, 1);
INSERT INTO `dish_tag` VALUES (22, 13, 0);
INSERT INTO `dish_tag` VALUES (22, 18, 1);

-- ----------------------------
-- Table structure for dish_tip
-- ----------------------------
DROP TABLE IF EXISTS `dish_tip`;
CREATE TABLE `dish_tip`  (
  `id` int(10) UNSIGNED NOT NULL AUTO_INCREMENT,
  `dish_id` int(10) UNSIGNED NOT NULL,
  `sort_no` int(11) NOT NULL DEFAULT 0,
  `content` varchar(500) CHARACTER SET utf8mb4 COLLATE utf8mb4_general_ci NOT NULL COMMENT '贴士内容',
  PRIMARY KEY (`id`) USING BTREE,
  INDEX `idx_tip_dish`(`dish_id`, `sort_no`) USING BTREE,
  CONSTRAINT `fk_tip_dish` FOREIGN KEY (`dish_id`) REFERENCES `dish` (`id`) ON DELETE CASCADE ON UPDATE RESTRICT
) ENGINE = InnoDB AUTO_INCREMENT = 83 CHARACTER SET = utf8mb4 COLLATE = utf8mb4_general_ci COMMENT = '菜品小贴士' ROW_FORMAT = Dynamic;

-- ----------------------------
-- Records of dish_tip
-- ----------------------------
INSERT INTO `dish_tip` VALUES (40, 22, 0, '为什么会有banana？');
INSERT INTO `dish_tip` VALUES (45, 1, 0, '鸡胸肉不要煎太久，切开没有粉红色就好，久了会柴。');
INSERT INTO `dish_tip` VALUES (46, 1, 1, '杂粮饭可以提前一次煮好分装冷藏，吃前微波加热。');
INSERT INTO `dish_tip` VALUES (47, 2, 0, '番茄用熟透的更容易炒出沙。');
INSERT INTO `dish_tip` VALUES (48, 2, 1, '想更清淡可以少放油，用不粘锅操作。');
INSERT INTO `dish_tip` VALUES (49, 3, 0, '虾仁久煮会老，最后下锅最嫩。');
INSERT INTO `dish_tip` VALUES (50, 3, 1, '冬瓜切薄一点更易熟。');
INSERT INTO `dish_tip` VALUES (51, 4, 0, '燕麦片吸水性不同，稠度不够就多煮一会儿。');
INSERT INTO `dish_tip` VALUES (52, 4, 1, '紫薯本身有甜味，可以不用额外加糖。');
INSERT INTO `dish_tip` VALUES (53, 5, 0, '蒸的时间按鱼的大小调整，一斤左右的鱼 8~10 分钟刚好。');
INSERT INTO `dish_tip` VALUES (54, 5, 1, '倒掉蒸出的水这一步别省，能明显去腥。');
INSERT INTO `dish_tip` VALUES (55, 6, 0, '焯水一定要用冷水下锅，才能把血水慢慢逼出来。');
INSERT INTO `dish_tip` VALUES (56, 6, 1, '水一次加够，中途加水要加热水。');
INSERT INTO `dish_tip` VALUES (57, 7, 0, '焯水时加油能让西兰花保持翠绿。');
INSERT INTO `dish_tip` VALUES (58, 7, 1, '蒜末用小火炒，火大容易糊发苦。');
INSERT INTO `dish_tip` VALUES (59, 8, 0, '牛腩选带一点筋膜的更香，炖久也不会散。');
INSERT INTO `dish_tip` VALUES (60, 8, 1, '番茄酱能加深汤色和酸甜味，没有可以不放。');
INSERT INTO `dish_tip` VALUES (61, 9, 0, '酒酿不要煮太久，香味会挥发。');
INSERT INTO `dish_tip` VALUES (62, 9, 1, '圆子浮起来就熟了，久煮会烂。');
INSERT INTO `dish_tip` VALUES (63, 10, 0, '蔬菜先焯水，最后大火快炒才不会夹生。');
INSERT INTO `dish_tip` VALUES (64, 10, 1, '火锅底料本身有咸味，盐要少放或不放。');
INSERT INTO `dish_tip` VALUES (65, 11, 0, '土豆丝切好一定要洗淀粉，炒出来才不粘。');
INSERT INTO `dish_tip` VALUES (66, 11, 1, '白醋沿锅边淋，香味更足。');
INSERT INTO `dish_tip` VALUES (67, 12, 0, '牛肉逆着纹理切，口感更嫩。');
INSERT INTO `dish_tip` VALUES (68, 12, 1, '全程大火快炒，牛肉才不老。');
INSERT INTO `dish_tip` VALUES (69, 13, 0, '豆腐用盐水焯过更不易碎。');
INSERT INTO `dish_tip` VALUES (70, 13, 1, '推豆腐用锅铲背面，别用铲尖乱翻。');
INSERT INTO `dish_tip` VALUES (71, 14, 0, '一定要用全脂牛奶，奶皮才明显。');
INSERT INTO `dish_tip` VALUES (72, 14, 1, '过筛能让口感更细腻，不要省。');
INSERT INTO `dish_tip` VALUES (73, 15, 0, '翻拌手法要轻，避免消泡。');
INSERT INTO `dish_tip` VALUES (74, 15, 1, '卷的时候趁温热卷，不容易开裂。');
INSERT INTO `dish_tip` VALUES (75, 16, 0, '焦糖熬到琥珀色就好，太深会发苦。');
INSERT INTO `dish_tip` VALUES (76, 16, 1, '水浴法让布丁受热均匀，口感更嫩。');
INSERT INTO `dish_tip` VALUES (77, 20, 0, '肥牛焯水时间一定要短，久了下锅炖就柴了。');
INSERT INTO `dish_tip` VALUES (78, 20, 1, '番茄去皮后口感更细腻：顶部划十字，开水烫 30 秒就行。');

-- ----------------------------
-- Table structure for recipe_submission
-- ----------------------------
DROP TABLE IF EXISTS `recipe_submission`;
CREATE TABLE `recipe_submission`  (
  `id` int(10) UNSIGNED NOT NULL AUTO_INCREMENT,
  `submitter_user_id` int(10) UNSIGNED NOT NULL COMMENT '提交用户',
  `status` enum('pending','approved','rejected') CHARACTER SET utf8mb4 COLLATE utf8mb4_general_ci NOT NULL DEFAULT 'pending' COMMENT '待审核/已通过/已驳回',
  `name` varchar(50) CHARACTER SET utf8mb4 COLLATE utf8mb4_general_ci NOT NULL COMMENT '食谱名称',
  `emoji` varchar(16) CHARACTER SET utf8mb4 COLLATE utf8mb4_general_ci NOT NULL DEFAULT '' COMMENT 'SVG图标关键字',
  `image_url` varchar(500) CHARACTER SET utf8mb4 COLLATE utf8mb4_general_ci NOT NULL DEFAULT '' COMMENT '图片URL',
  `flavor_id` int(10) UNSIGNED NULL DEFAULT NULL,
  `type_id` int(10) UNSIGNED NULL DEFAULT NULL,
  `difficulty` varchar(8) CHARACTER SET utf8mb4 COLLATE utf8mb4_general_ci NOT NULL DEFAULT '简单',
  `spicy` tinyint(3) UNSIGNED NOT NULL DEFAULT 0,
  `price` decimal(8, 2) NOT NULL DEFAULT 0.00,
  `kcal` int(10) UNSIGNED NOT NULL DEFAULT 0,
  `minutes` int(10) UNSIGNED NOT NULL DEFAULT 0,
  `time_text` varchar(30) CHARACTER SET utf8mb4 COLLATE utf8mb4_general_ci NOT NULL DEFAULT '',
  `badge` varchar(30) CHARACTER SET utf8mb4 COLLATE utf8mb4_general_ci NOT NULL DEFAULT '',
  `cats_json` json NOT NULL COMMENT '分类名称快照（JSON数组）',
  `ingredients_json` json NOT NULL COMMENT '主要食材名称快照',
  `scenes_json` json NOT NULL COMMENT '适用场景名称快照',
  `tags_json` json NOT NULL COMMENT '标签快照',
  `materials_json` json NOT NULL COMMENT '所需食材快照 [\"鸡胸肉 150g\", ...]',
  `steps_json` json NOT NULL COMMENT '烹饪步骤快照',
  `tips_json` json NOT NULL COMMENT '小贴士快照',
  `reject_reason` varchar(500) CHARACTER SET utf8mb4 COLLATE utf8mb4_general_ci NULL DEFAULT NULL COMMENT '驳回原因',
  `reviewed_by_admin_id` int(10) UNSIGNED NULL DEFAULT NULL,
  `submitted_at` datetime(0) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `reviewed_at` datetime(0) NULL DEFAULT NULL,
  `updated_at` datetime(0) NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP(0),
  `approved_dish_id` int(10) UNSIGNED NULL DEFAULT NULL COMMENT '审核通过后生成的菜品ID',
  PRIMARY KEY (`id`) USING BTREE,
  UNIQUE INDEX `uk_rs_approved_dish`(`approved_dish_id`) USING BTREE,
  INDEX `idx_rs_status_submitted`(`status`, `submitted_at`) USING BTREE,
  INDEX `idx_rs_submitter_status`(`submitter_user_id`, `status`) USING BTREE,
  INDEX `fk_rs_reviewer`(`reviewed_by_admin_id`) USING BTREE,
  INDEX `fk_rs_flavor`(`flavor_id`) USING BTREE,
  INDEX `fk_rs_type`(`type_id`) USING BTREE,
  CONSTRAINT `fk_rs_approved_dish` FOREIGN KEY (`approved_dish_id`) REFERENCES `dish` (`id`) ON DELETE SET NULL ON UPDATE RESTRICT,
  CONSTRAINT `fk_rs_flavor` FOREIGN KEY (`flavor_id`) REFERENCES `dictionary_item` (`id`) ON DELETE SET NULL ON UPDATE RESTRICT,
  CONSTRAINT `fk_rs_reviewer` FOREIGN KEY (`reviewed_by_admin_id`) REFERENCES `admin_user` (`id`) ON DELETE SET NULL ON UPDATE RESTRICT,
  CONSTRAINT `fk_rs_type` FOREIGN KEY (`type_id`) REFERENCES `dictionary_item` (`id`) ON DELETE SET NULL ON UPDATE RESTRICT,
  CONSTRAINT `fk_rs_user` FOREIGN KEY (`submitter_user_id`) REFERENCES `app_user` (`id`) ON DELETE RESTRICT ON UPDATE RESTRICT
) ENGINE = InnoDB AUTO_INCREMENT = 22 CHARACTER SET = utf8mb4 COLLATE = utf8mb4_general_ci COMMENT = '用户上传食谱审核提交（含内容快照）' ROW_FORMAT = Dynamic;

-- ----------------------------
-- Table structure for sys_setting
-- ----------------------------
DROP TABLE IF EXISTS `sys_setting`;
CREATE TABLE `sys_setting`  (
  `setting_key` varchar(50) CHARACTER SET utf8mb4 COLLATE utf8mb4_general_ci NOT NULL COMMENT '配置键，如 siteName',
  `label` varchar(50) CHARACTER SET utf8mb4 COLLATE utf8mb4_general_ci NOT NULL DEFAULT '' COMMENT '显示名称',
  `setting_value` text CHARACTER SET utf8mb4 COLLATE utf8mb4_general_ci NOT NULL COMMENT '配置值（布尔存 true/false）',
  `value_type` varchar(10) CHARACTER SET utf8mb4 COLLATE utf8mb4_general_ci NOT NULL DEFAULT 'input' COMMENT 'input/select/number/switch',
  `options_json` json NULL COMMENT '下拉选项（JSON数组）',
  `sort` int(11) NOT NULL DEFAULT 0,
  `updated_at` datetime(0) NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP(0),
  PRIMARY KEY (`setting_key`) USING BTREE
) ENGINE = InnoDB CHARACTER SET = utf8mb4 COLLATE = utf8mb4_general_ci COMMENT = '系统设置' ROW_FORMAT = Dynamic;

-- ----------------------------
-- Records of sys_setting
-- ----------------------------
INSERT INTO `sys_setting` VALUES ('showKcal', '前台显示热量', 'true', 'switch', NULL, 3, '2026-12-30 22:21:55');
INSERT INTO `sys_setting` VALUES ('siteName', '站点名称', '一日食光', 'input', NULL, 1, '2026-12-30 22:21:55');
INSERT INTO `sys_setting` VALUES ('slogan', '首页标语', '今天吃什么？', 'input', NULL, 2, '2026-12-30 22:21:55');
INSERT INTO `sys_setting` VALUES ('uploadLimit', '图片大小上限(MB)', '10', 'number', NULL, 4, '2026-12-30 22:21:55');

-- ----------------------------
-- Table structure for tag
-- ----------------------------
DROP TABLE IF EXISTS `tag`;
CREATE TABLE `tag`  (
  `id` int(10) UNSIGNED NOT NULL AUTO_INCREMENT,
  `name` varchar(20) CHARACTER SET utf8mb4 COLLATE utf8mb4_general_ci NOT NULL COMMENT '标签名（如 高蛋白、下饭）',
  PRIMARY KEY (`id`) USING BTREE,
  UNIQUE INDEX `uk_tag_name`(`name`) USING BTREE
) ENGINE = InnoDB AUTO_INCREMENT = 60 CHARACTER SET = utf8mb4 COLLATE = utf8mb4_general_ci COMMENT = '菜品自由标签' ROW_FORMAT = Dynamic;

-- ----------------------------
-- Records of tag
-- ----------------------------
INSERT INTO `tag` VALUES (12, '下饭');
INSERT INTO `tag` VALUES (7, '低卡');
INSERT INTO `tag` VALUES (4, '低脂');
INSERT INTO `tag` VALUES (1, '减脂');
INSERT INTO `tag` VALUES (15, '奶香');
INSERT INTO `tag` VALUES (6, '家常');
INSERT INTO `tag` VALUES (16, '微甜');
INSERT INTO `tag` VALUES (17, '抹茶');
INSERT INTO `tag` VALUES (9, '暖甜');
INSERT INTO `tag` VALUES (5, '暖胃');
INSERT INTO `tag` VALUES (58, '测试');
INSERT INTO `tag` VALUES (21, '测试标签');
INSERT INTO `tag` VALUES (8, '浓香');
INSERT INTO `tag` VALUES (13, '爽脆');
INSERT INTO `tag` VALUES (18, '甜品');
INSERT INTO `tag` VALUES (10, '秋冬');
INSERT INTO `tag` VALUES (19, '西式');
INSERT INTO `tag` VALUES (11, '重口');
INSERT INTO `tag` VALUES (3, '高纤维');
INSERT INTO `tag` VALUES (2, '高蛋白');
INSERT INTO `tag` VALUES (14, '麻香');

-- ----------------------------
-- Table structure for user_browse_history
-- ----------------------------
DROP TABLE IF EXISTS `user_browse_history`;
CREATE TABLE `user_browse_history`  (
  `user_id` int(10) UNSIGNED NOT NULL,
  `dish_id` int(10) UNSIGNED NOT NULL,
  `viewed_at` datetime(0) NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT '最近浏览时间',
  PRIMARY KEY (`user_id`, `dish_id`) USING BTREE,
  INDEX `idx_history_user_time`(`user_id`, `viewed_at`) USING BTREE,
  INDEX `fk_hist_dish`(`dish_id`) USING BTREE,
  CONSTRAINT `fk_hist_dish` FOREIGN KEY (`dish_id`) REFERENCES `dish` (`id`) ON DELETE CASCADE ON UPDATE RESTRICT,
  CONSTRAINT `fk_hist_user` FOREIGN KEY (`user_id`) REFERENCES `app_user` (`id`) ON DELETE CASCADE ON UPDATE RESTRICT
) ENGINE = InnoDB CHARACTER SET = utf8mb4 COLLATE = utf8mb4_general_ci COMMENT = '用户浏览记录（每道菜一行，重复浏览更新时间；保留最新10条）' ROW_FORMAT = Dynamic;

-- ----------------------------
-- Records of user_browse_history
-- ----------------------------
INSERT INTO `user_browse_history` VALUES (10, 2, '2026-12-18 23:22:27');
INSERT INTO `user_browse_history` VALUES (10, 20, '2026-12-18 23:25:47');
INSERT INTO `user_browse_history` VALUES (10, 22, '2026-12-30 23:25:07');
INSERT INTO `user_browse_history` VALUES (10, 7, '2026-12-30 23:25:09');
INSERT INTO `user_browse_history` VALUES (10, 3, '2026-12-30 23:25:11');
INSERT INTO `user_browse_history` VALUES (10, 13, '2026-12-30 23:52:46');

-- ----------------------------
-- Table structure for user_favorite
-- ----------------------------
DROP TABLE IF EXISTS `user_favorite`;
CREATE TABLE `user_favorite`  (
  `user_id` int(10) UNSIGNED NOT NULL,
  `dish_id` int(10) UNSIGNED NOT NULL,
  `created_at` datetime(0) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`user_id`, `dish_id`) USING BTREE,
  INDEX `idx_fav_dish`(`dish_id`) USING BTREE,
  CONSTRAINT `fk_fav_dish` FOREIGN KEY (`dish_id`) REFERENCES `dish` (`id`) ON DELETE CASCADE ON UPDATE RESTRICT,
  CONSTRAINT `fk_fav_user` FOREIGN KEY (`user_id`) REFERENCES `app_user` (`id`) ON DELETE CASCADE ON UPDATE RESTRICT
) ENGINE = InnoDB CHARACTER SET = utf8mb4 COLLATE = utf8mb4_general_ci COMMENT = '用户收藏' ROW_FORMAT = Dynamic;

-- ----------------------------
-- Records of user_favorite
-- ----------------------------
INSERT INTO `user_favorite` VALUES (10, 20, '2026-12-18 23:25:56');

-- ----------------------------
-- Table structure for user_like
-- ----------------------------
DROP TABLE IF EXISTS `user_like`;
CREATE TABLE `user_like`  (
  `user_id` int(10) UNSIGNED NOT NULL,
  `dish_id` int(10) UNSIGNED NOT NULL,
  `created_at` datetime(0) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`user_id`, `dish_id`) USING BTREE,
  INDEX `idx_like_dish`(`dish_id`) USING BTREE,
  CONSTRAINT `fk_like_dish` FOREIGN KEY (`dish_id`) REFERENCES `dish` (`id`) ON DELETE CASCADE ON UPDATE RESTRICT,
  CONSTRAINT `fk_like_user` FOREIGN KEY (`user_id`) REFERENCES `app_user` (`id`) ON DELETE CASCADE ON UPDATE RESTRICT
) ENGINE = InnoDB CHARACTER SET = utf8mb4 COLLATE = utf8mb4_general_ci COMMENT = '用户点赞' ROW_FORMAT = Dynamic;

-- ----------------------------
-- Records of user_like
-- ----------------------------
INSERT INTO `user_like` VALUES (10, 20, '2026-12-18 23:25:55');

SET FOREIGN_KEY_CHECKS = 1;
