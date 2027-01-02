-- 一日食光 Food Dictionary 初始化脚本
-- 直接导入本文件即可得到完整表结构与初始数据（12 张表）
SET NAMES utf8mb4;
SET FOREIGN_KEY_CHECKS = 0;
DROP DATABASE IF EXISTS `food_dictionary`;
CREATE DATABASE `food_dictionary` DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_general_ci;
USE `food_dictionary`;

CREATE TABLE `admin_user` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `username` VARCHAR(32) NOT NULL,
  `password_hash` VARCHAR(100) NOT NULL,
  `display_name` VARCHAR(50) NOT NULL,
  `status` TINYINT(1) NOT NULL DEFAULT 1,
  `last_login_at` DATETIME NULL,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_admin_username` (`username`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
CREATE TABLE `app_user` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `username` VARCHAR(32) NOT NULL,
  `password_hash` VARCHAR(100) NOT NULL,
  `nickname` VARCHAR(50) NOT NULL,
  `avatar` VARCHAR(255) NOT NULL DEFAULT '/icons/1f464.svg',
  `security_question` VARCHAR(100) NOT NULL,
  `security_answer_hash` VARCHAR(100) NOT NULL,
  `status` TINYINT(1) NOT NULL DEFAULT 1,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_app_user_username` (`username`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
CREATE TABLE `dictionary_item` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `dim` ENUM('flavors','scenes') NOT NULL,
  `name` VARCHAR(50) NOT NULL,
  `description` VARCHAR(255) NOT NULL DEFAULT '',
  `sort_no` INT NOT NULL DEFAULT 0,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_dict_dim_name` (`dim`,`name`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
CREATE TABLE `dish` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `name` VARCHAR(60) NOT NULL,
  `icon` VARCHAR(255) NOT NULL DEFAULT '/icons/1f37d.svg',
  `image_url` VARCHAR(255) NOT NULL DEFAULT '',
  `flavor_id` INT UNSIGNED NOT NULL,
  `kcal` INT UNSIGNED NOT NULL,
  `minutes` INT UNSIGNED NOT NULL,
  `is_on_shelf` TINYINT(1) NOT NULL DEFAULT 1,
  `source_submission_id` INT UNSIGNED NULL,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_dish_name` (`name`),
  KEY `idx_dish_flavor` (`flavor_id`),
  CONSTRAINT `fk_dish_flavor` FOREIGN KEY (`flavor_id`) REFERENCES `dictionary_item` (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
CREATE TABLE `dish_scene` (
  `dish_id` INT UNSIGNED NOT NULL,
  `dictionary_item_id` INT UNSIGNED NOT NULL,
  PRIMARY KEY (`dish_id`,`dictionary_item_id`),
  CONSTRAINT `fk_ds_dish` FOREIGN KEY (`dish_id`) REFERENCES `dish` (`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_ds_scene` FOREIGN KEY (`dictionary_item_id`) REFERENCES `dictionary_item` (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
CREATE TABLE `dish_material` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `dish_id` INT UNSIGNED NOT NULL,
  `name` VARCHAR(60) NOT NULL,
  `amount` VARCHAR(40) NOT NULL DEFAULT '',
  `sort_no` INT NOT NULL DEFAULT 0,
  PRIMARY KEY (`id`),
  KEY `idx_dm_dish` (`dish_id`),
  CONSTRAINT `fk_dm_dish` FOREIGN KEY (`dish_id`) REFERENCES `dish` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
CREATE TABLE `dish_step` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `dish_id` INT UNSIGNED NOT NULL,
  `step_no` INT NOT NULL DEFAULT 0,
  `content` TEXT NOT NULL,
  PRIMARY KEY (`id`),
  KEY `idx_dst_dish` (`dish_id`),
  CONSTRAINT `fk_dst_dish` FOREIGN KEY (`dish_id`) REFERENCES `dish` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
CREATE TABLE `dish_tip` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `dish_id` INT UNSIGNED NOT NULL,
  `tip_no` INT NOT NULL DEFAULT 0,
  `content` TEXT NOT NULL,
  PRIMARY KEY (`id`),
  KEY `idx_dt_dish` (`dish_id`),
  CONSTRAINT `fk_dt_dish` FOREIGN KEY (`dish_id`) REFERENCES `dish` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
CREATE TABLE `recipe_submission` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `submitter_user_id` INT UNSIGNED NOT NULL,
  `status` ENUM('pending','approved','rejected') NOT NULL DEFAULT 'pending',
  `name` VARCHAR(60) NOT NULL,
  `icon` VARCHAR(255) NOT NULL DEFAULT '/icons/1f37d.svg',
  `image_url` VARCHAR(255) NOT NULL DEFAULT '',
  `flavor_id` INT UNSIGNED NOT NULL,
  `kcal` INT UNSIGNED NOT NULL,
  `minutes` INT UNSIGNED NOT NULL,
  `scenes_json` TEXT NOT NULL,
  `materials_json` TEXT NOT NULL,
  `steps_json` TEXT NOT NULL,
  `tips_json` TEXT NOT NULL,
  `reject_reason` VARCHAR(255) NOT NULL DEFAULT '',
  `reviewed_by_admin_id` INT UNSIGNED NULL,
  `approved_dish_id` INT UNSIGNED NULL,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  `reviewed_at` DATETIME NULL,
  PRIMARY KEY (`id`),
  KEY `idx_rs_user` (`submitter_user_id`),
  KEY `idx_rs_status` (`status`),
  CONSTRAINT `fk_rs_user` FOREIGN KEY (`submitter_user_id`) REFERENCES `app_user` (`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_rs_flavor` FOREIGN KEY (`flavor_id`) REFERENCES `dictionary_item` (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
CREATE TABLE `user_like` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `user_id` INT UNSIGNED NOT NULL,
  `dish_id` INT UNSIGNED NOT NULL,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_like_user_dish` (`user_id`,`dish_id`),
  CONSTRAINT `fk_like_user` FOREIGN KEY (`user_id`) REFERENCES `app_user` (`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_like_dish` FOREIGN KEY (`dish_id`) REFERENCES `dish` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
CREATE TABLE `user_favorite` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `user_id` INT UNSIGNED NOT NULL,
  `dish_id` INT UNSIGNED NOT NULL,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_fav_user_dish` (`user_id`,`dish_id`),
  CONSTRAINT `fk_fav_user` FOREIGN KEY (`user_id`) REFERENCES `app_user` (`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_fav_dish` FOREIGN KEY (`dish_id`) REFERENCES `dish` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
CREATE TABLE `user_browse_history` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `user_id` INT UNSIGNED NOT NULL,
  `dish_id` INT UNSIGNED NOT NULL,
  `viewed_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_history_user_dish` (`user_id`,`dish_id`),
  KEY `idx_history_user_time` (`user_id`,`viewed_at`),
  CONSTRAINT `fk_history_user` FOREIGN KEY (`user_id`) REFERENCES `app_user` (`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_history_dish` FOREIGN KEY (`dish_id`) REFERENCES `dish` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

INSERT INTO `admin_user` (`username`,`password_hash`,`display_name`,`status`,`last_login_at`,`created_at`) VALUES ('admin','$2b$10$E8mmMJWg7/4LbkGhpsT8AO98WqXTkuGiBXR6cZM6GImwdlxjtclzi','董重阳',1,'2026-12-31 23:31:45.000','2026-12-01 09:00:00.000');
INSERT INTO `app_user` (`username`,`password_hash`,`nickname`,`security_question`,`security_answer_hash`,`status`,`created_at`) VALUES ('admin','$2b$10$E8mmMJWg7/4LbkGhpsT8AO98WqXTkuGiBXR6cZM6GImwdlxjtclzi','admin','你最喜欢的菜是什么？','$2b$10$8GglqoCi8ye2PimqFB/dkO73ehM7Zeg2Nx4nUG2orBaQyrAZ3ecxO',1,'2026-12-18 21:51:08.000');
INSERT INTO `app_user` (`username`,`password_hash`,`nickname`,`security_question`,`security_answer_hash`,`status`,`created_at`) VALUES ('cooper','$2a$10$3V0pPi7ou2BMUmviUqN2gOBOvks6yWn9/anhX1UYjVBfEg4IsNuDi','cooper','你的生日是几月几号？','$2a$10$eWyjZBd8Hy2TM8zDO8.DQOnKMntvYCwDJoXqYMDXmQwOyOkD1rTaC',1,'2026-12-18 23:21:29.000');
INSERT INTO `dictionary_item` (`id`,`dim`,`name`,`description`,`sort_no`) VALUES (8,'flavors','清淡','少油少盐，突出食材本味',1);
INSERT INTO `dictionary_item` (`id`,`dim`,`name`,`description`,`sort_no`) VALUES (9,'flavors','咸鲜','咸香鲜美，家常主流口味',2);
INSERT INTO `dictionary_item` (`id`,`dim`,`name`,`description`,`sort_no`) VALUES (10,'flavors','酸甜','酸甜开胃',3);
INSERT INTO `dictionary_item` (`id`,`dim`,`name`,`description`,`sort_no`) VALUES (11,'flavors','香辣','香辣过瘾，下饭首选',4);
INSERT INTO `dictionary_item` (`id`,`dim`,`name`,`description`,`sort_no`) VALUES (12,'flavors','甜香','香甜软糯',5);
INSERT INTO `dictionary_item` (`id`,`dim`,`name`,`description`,`sort_no`) VALUES (13,'flavors','麻辣','花椒和辣椒激发的麻香味',6);
INSERT INTO `dictionary_item` (`id`,`dim`,`name`,`description`,`sort_no`) VALUES (33,'scenes','早餐','',1);
INSERT INTO `dictionary_item` (`id`,`dim`,`name`,`description`,`sort_no`) VALUES (34,'scenes','午餐','',2);
INSERT INTO `dictionary_item` (`id`,`dim`,`name`,`description`,`sort_no`) VALUES (35,'scenes','晚餐','',3);
INSERT INTO `dictionary_item` (`id`,`dim`,`name`,`description`,`sort_no`) VALUES (36,'scenes','夜宵','',4);
INSERT INTO `dictionary_item` (`id`,`dim`,`name`,`description`,`sort_no`) VALUES (37,'scenes','下午茶','',5);
INSERT INTO `dictionary_item` (`id`,`dim`,`name`,`description`,`sort_no`) VALUES (38,'scenes','下饭','',6);
INSERT INTO `dictionary_item` (`id`,`dim`,`name`,`description`,`sort_no`) VALUES (39,'scenes','减脂','',7);
INSERT INTO `dictionary_item` (`id`,`dim`,`name`,`description`,`sort_no`) VALUES (40,'scenes','宴客','',8);
INSERT INTO `dish` (`id`,`name`,`icon`,`image_url`,`flavor_id`,`kcal`,`minutes`,`is_on_shelf`,`source_submission_id`,`created_at`,`updated_at`) VALUES (1,'香煎鸡胸杂粮碗','/icons/1f35b.svg','/uploads/202612/1798644055628-e5483e62d7a1.webp',9,380,30,1,NULL,'2026-12-14 20:00:00.000','2026-12-30 23:20:59.000');
INSERT INTO `dish` (`id`,`name`,`icon`,`image_url`,`flavor_id`,`kcal`,`minutes`,`is_on_shelf`,`source_submission_id`,`created_at`,`updated_at`) VALUES (2,'番茄鸡蛋面','/icons/1f35c.svg','/uploads/202612/1798644080198-ece0fd6bd1c0.webp',10,380,30,1,NULL,'2026-12-14 20:00:00.000','2026-12-30 23:21:22.000');
INSERT INTO `dish` (`id`,`name`,`icon`,`image_url`,`flavor_id`,`kcal`,`minutes`,`is_on_shelf`,`source_submission_id`,`created_at`,`updated_at`) VALUES (3,'冬瓜虾仁汤','/icons/1f372.svg','/uploads/202612/1798644089160-51d7eeccc4d3.webp',8,86,20,1,NULL,'2026-12-14 20:00:00.000','2026-12-30 23:21:38.000');
INSERT INTO `dish` (`id`,`name`,`icon`,`image_url`,`flavor_id`,`kcal`,`minutes`,`is_on_shelf`,`source_submission_id`,`created_at`,`updated_at`) VALUES (4,'紫薯燕麦粥','/icons/1f35a.svg','/uploads/202612/1798645011075-5f11fe6e71ad.webp',12,230,20,1,NULL,'2026-12-14 20:00:00.000','2026-12-30 23:36:51.000');
INSERT INTO `dish` (`id`,`name`,`icon`,`image_url`,`flavor_id`,`kcal`,`minutes`,`is_on_shelf`,`source_submission_id`,`created_at`,`updated_at`) VALUES (5,'清蒸鲈鱼','/icons/1f41f.svg','/uploads/202612/1798645019715-8c576aec6f05.webp',8,210,25,1,NULL,'2026-12-14 20:00:00.000','2026-12-30 23:37:01.000');
INSERT INTO `dish` (`id`,`name`,`icon`,`image_url`,`flavor_id`,`kcal`,`minutes`,`is_on_shelf`,`source_submission_id`,`created_at`,`updated_at`) VALUES (6,'玉米排骨汤','/icons/1f35b.svg','/uploads/202612/1798645030454-3d89cb1a41fa.webp',8,320,60,1,NULL,'2026-12-14 20:00:00.000','2026-12-30 23:37:12.000');
INSERT INTO `dish` (`id`,`name`,`icon`,`image_url`,`flavor_id`,`kcal`,`minutes`,`is_on_shelf`,`source_submission_id`,`created_at`,`updated_at`) VALUES (7,'蒜蓉西兰花','/icons/1f966.svg','/uploads/202612/1798645039143-0c8772634e2e.webp',8,120,15,1,NULL,'2026-12-14 20:00:00.000','2026-12-30 23:37:19.000');
INSERT INTO `dish` (`id`,`name`,`icon`,`image_url`,`flavor_id`,`kcal`,`minutes`,`is_on_shelf`,`source_submission_id`,`created_at`,`updated_at`) VALUES (8,'番茄牛腩汤','/icons/1f372.svg','/uploads/202612/1798645048332-fa5189d1105a.webp',10,410,90,1,NULL,'2026-12-14 20:00:00.000','2026-12-30 23:37:29.000');
INSERT INTO `dish` (`id`,`name`,`icon`,`image_url`,`flavor_id`,`kcal`,`minutes`,`is_on_shelf`,`source_submission_id`,`created_at`,`updated_at`) VALUES (9,'桂花酒酿圆子','/icons/1f37d.svg','/uploads/202612/1798645071506-df094be9ee09.webp',12,220,25,1,NULL,'2026-12-14 20:00:00.000','2026-12-30 23:37:53.000');
INSERT INTO `dish` (`id`,`name`,`icon`,`image_url`,`flavor_id`,`kcal`,`minutes`,`is_on_shelf`,`source_submission_id`,`created_at`,`updated_at`) VALUES (10,'麻辣香锅','/icons/1f37d.svg','/uploads/202612/1798645079296-54c32eeb3fd8.webp',11,660,25,1,NULL,'2026-12-14 20:00:00.000','2026-12-30 23:38:00.000');
INSERT INTO `dish` (`id`,`name`,`icon`,`image_url`,`flavor_id`,`kcal`,`minutes`,`is_on_shelf`,`source_submission_id`,`created_at`,`updated_at`) VALUES (11,'酸辣土豆丝','/icons/1f37d.svg','/uploads/202612/1798645085788-18fb16bd2494.webp',11,180,10,1,NULL,'2026-12-14 20:00:00.000','2026-12-30 23:38:06.000');
INSERT INTO `dish` (`id`,`name`,`icon`,`image_url`,`flavor_id`,`kcal`,`minutes`,`is_on_shelf`,`source_submission_id`,`created_at`,`updated_at`) VALUES (12,'小炒黄牛肉','/icons/1f37d.svg','/uploads/202612/1798645093655-9c0b20e2c220.webp',11,520,20,1,NULL,'2026-12-14 20:00:00.000','2026-12-30 23:38:14.000');
INSERT INTO `dish` (`id`,`name`,`icon`,`image_url`,`flavor_id`,`kcal`,`minutes`,`is_on_shelf`,`source_submission_id`,`created_at`,`updated_at`) VALUES (13,'麻婆豆腐','/icons/1f37d.svg','/uploads/202612/1798645101495-c5afdc29fd91.webp',11,320,15,1,NULL,'2026-12-14 20:00:00.000','2026-12-30 23:38:22.000');
INSERT INTO `dish` (`id`,`name`,`icon`,`image_url`,`flavor_id`,`kcal`,`minutes`,`is_on_shelf`,`source_submission_id`,`created_at`,`updated_at`) VALUES (14,'红豆双皮奶','/icons/1f37d.svg','/uploads/202612/1798645112747-582c20f2694a.webp',12,260,40,1,NULL,'2026-12-14 20:00:00.000','2026-12-30 23:38:34.000');
INSERT INTO `dish` (`id`,`name`,`icon`,`image_url`,`flavor_id`,`kcal`,`minutes`,`is_on_shelf`,`source_submission_id`,`created_at`,`updated_at`) VALUES (15,'抹茶红豆卷','/icons/1f37d.svg','/uploads/202612/1798645120974-33a852dfbe4c.webp',12,300,50,1,NULL,'2026-12-14 20:00:00.000','2026-12-30 23:38:41.000');
INSERT INTO `dish` (`id`,`name`,`icon`,`image_url`,`flavor_id`,`kcal`,`minutes`,`is_on_shelf`,`source_submission_id`,`created_at`,`updated_at`) VALUES (16,'焦糖布丁','/icons/1f37d.svg','/uploads/202612/1798645128926-555926e68fb9.webp',12,240,35,1,NULL,'2026-12-14 20:00:00.000','2026-12-30 23:38:49.000');
INSERT INTO `dish` (`id`,`name`,`icon`,`image_url`,`flavor_id`,`kcal`,`minutes`,`is_on_shelf`,`source_submission_id`,`created_at`,`updated_at`) VALUES (20,'番茄肥牛卷','/icons/1f37d.svg','/uploads/202612/1798645136082-b2b35d4ada9e.webp',10,420,20,1,NULL,'2026-12-18 22:48:59.000','2026-12-30 23:38:57.000');
INSERT INTO `dish` (`id`,`name`,`icon`,`image_url`,`flavor_id`,`kcal`,`minutes`,`is_on_shelf`,`source_submission_id`,`created_at`,`updated_at`) VALUES (22,'可可燕麦曲奇（无黄油版）','/icons/1f37d.svg','/uploads/202612/1797608550236-2b0dde42a24c.webp',12,300,15,1,NULL,'2026-12-18 23:52:02.000','2026-12-18 23:52:02.000');
INSERT INTO `dish_scene` (`dish_id`,`dictionary_item_id`) VALUES (1,(SELECT id FROM dictionary_item WHERE dim='scenes' AND name='午餐' LIMIT 1));
INSERT INTO `dish_scene` (`dish_id`,`dictionary_item_id`) VALUES (1,(SELECT id FROM dictionary_item WHERE dim='scenes' AND name='晚餐' LIMIT 1));
INSERT INTO `dish_scene` (`dish_id`,`dictionary_item_id`) VALUES (1,(SELECT id FROM dictionary_item WHERE dim='scenes' AND name='减脂' LIMIT 1));
INSERT INTO `dish_scene` (`dish_id`,`dictionary_item_id`) VALUES (2,(SELECT id FROM dictionary_item WHERE dim='scenes' AND name='早餐' LIMIT 1));
INSERT INTO `dish_scene` (`dish_id`,`dictionary_item_id`) VALUES (2,(SELECT id FROM dictionary_item WHERE dim='scenes' AND name='午餐' LIMIT 1));
INSERT INTO `dish_scene` (`dish_id`,`dictionary_item_id`) VALUES (2,(SELECT id FROM dictionary_item WHERE dim='scenes' AND name='夜宵' LIMIT 1));
INSERT INTO `dish_scene` (`dish_id`,`dictionary_item_id`) VALUES (3,(SELECT id FROM dictionary_item WHERE dim='scenes' AND name='午餐' LIMIT 1));
INSERT INTO `dish_scene` (`dish_id`,`dictionary_item_id`) VALUES (3,(SELECT id FROM dictionary_item WHERE dim='scenes' AND name='晚餐' LIMIT 1));
INSERT INTO `dish_scene` (`dish_id`,`dictionary_item_id`) VALUES (3,(SELECT id FROM dictionary_item WHERE dim='scenes' AND name='减脂' LIMIT 1));
INSERT INTO `dish_scene` (`dish_id`,`dictionary_item_id`) VALUES (4,(SELECT id FROM dictionary_item WHERE dim='scenes' AND name='早餐' LIMIT 1));
INSERT INTO `dish_scene` (`dish_id`,`dictionary_item_id`) VALUES (4,(SELECT id FROM dictionary_item WHERE dim='scenes' AND name='减脂' LIMIT 1));
INSERT INTO `dish_scene` (`dish_id`,`dictionary_item_id`) VALUES (5,(SELECT id FROM dictionary_item WHERE dim='scenes' AND name='午餐' LIMIT 1));
INSERT INTO `dish_scene` (`dish_id`,`dictionary_item_id`) VALUES (5,(SELECT id FROM dictionary_item WHERE dim='scenes' AND name='晚餐' LIMIT 1));
INSERT INTO `dish_scene` (`dish_id`,`dictionary_item_id`) VALUES (5,(SELECT id FROM dictionary_item WHERE dim='scenes' AND name='减脂' LIMIT 1));
INSERT INTO `dish_scene` (`dish_id`,`dictionary_item_id`) VALUES (5,(SELECT id FROM dictionary_item WHERE dim='scenes' AND name='宴客' LIMIT 1));
INSERT INTO `dish_scene` (`dish_id`,`dictionary_item_id`) VALUES (6,(SELECT id FROM dictionary_item WHERE dim='scenes' AND name='午餐' LIMIT 1));
INSERT INTO `dish_scene` (`dish_id`,`dictionary_item_id`) VALUES (6,(SELECT id FROM dictionary_item WHERE dim='scenes' AND name='晚餐' LIMIT 1));
INSERT INTO `dish_scene` (`dish_id`,`dictionary_item_id`) VALUES (6,(SELECT id FROM dictionary_item WHERE dim='scenes' AND name='宴客' LIMIT 1));
INSERT INTO `dish_scene` (`dish_id`,`dictionary_item_id`) VALUES (7,(SELECT id FROM dictionary_item WHERE dim='scenes' AND name='午餐' LIMIT 1));
INSERT INTO `dish_scene` (`dish_id`,`dictionary_item_id`) VALUES (7,(SELECT id FROM dictionary_item WHERE dim='scenes' AND name='晚餐' LIMIT 1));
INSERT INTO `dish_scene` (`dish_id`,`dictionary_item_id`) VALUES (7,(SELECT id FROM dictionary_item WHERE dim='scenes' AND name='减脂' LIMIT 1));
INSERT INTO `dish_scene` (`dish_id`,`dictionary_item_id`) VALUES (8,(SELECT id FROM dictionary_item WHERE dim='scenes' AND name='午餐' LIMIT 1));
INSERT INTO `dish_scene` (`dish_id`,`dictionary_item_id`) VALUES (8,(SELECT id FROM dictionary_item WHERE dim='scenes' AND name='晚餐' LIMIT 1));
INSERT INTO `dish_scene` (`dish_id`,`dictionary_item_id`) VALUES (8,(SELECT id FROM dictionary_item WHERE dim='scenes' AND name='宴客' LIMIT 1));
INSERT INTO `dish_scene` (`dish_id`,`dictionary_item_id`) VALUES (9,(SELECT id FROM dictionary_item WHERE dim='scenes' AND name='夜宵' LIMIT 1));
INSERT INTO `dish_scene` (`dish_id`,`dictionary_item_id`) VALUES (9,(SELECT id FROM dictionary_item WHERE dim='scenes' AND name='下午茶' LIMIT 1));
INSERT INTO `dish_scene` (`dish_id`,`dictionary_item_id`) VALUES (10,(SELECT id FROM dictionary_item WHERE dim='scenes' AND name='午餐' LIMIT 1));
INSERT INTO `dish_scene` (`dish_id`,`dictionary_item_id`) VALUES (10,(SELECT id FROM dictionary_item WHERE dim='scenes' AND name='晚餐' LIMIT 1));
INSERT INTO `dish_scene` (`dish_id`,`dictionary_item_id`) VALUES (10,(SELECT id FROM dictionary_item WHERE dim='scenes' AND name='下饭' LIMIT 1));
INSERT INTO `dish_scene` (`dish_id`,`dictionary_item_id`) VALUES (11,(SELECT id FROM dictionary_item WHERE dim='scenes' AND name='午餐' LIMIT 1));
INSERT INTO `dish_scene` (`dish_id`,`dictionary_item_id`) VALUES (11,(SELECT id FROM dictionary_item WHERE dim='scenes' AND name='晚餐' LIMIT 1));
INSERT INTO `dish_scene` (`dish_id`,`dictionary_item_id`) VALUES (11,(SELECT id FROM dictionary_item WHERE dim='scenes' AND name='下饭' LIMIT 1));
INSERT INTO `dish_scene` (`dish_id`,`dictionary_item_id`) VALUES (12,(SELECT id FROM dictionary_item WHERE dim='scenes' AND name='午餐' LIMIT 1));
INSERT INTO `dish_scene` (`dish_id`,`dictionary_item_id`) VALUES (12,(SELECT id FROM dictionary_item WHERE dim='scenes' AND name='晚餐' LIMIT 1));
INSERT INTO `dish_scene` (`dish_id`,`dictionary_item_id`) VALUES (12,(SELECT id FROM dictionary_item WHERE dim='scenes' AND name='下饭' LIMIT 1));
INSERT INTO `dish_scene` (`dish_id`,`dictionary_item_id`) VALUES (12,(SELECT id FROM dictionary_item WHERE dim='scenes' AND name='宴客' LIMIT 1));
INSERT INTO `dish_scene` (`dish_id`,`dictionary_item_id`) VALUES (13,(SELECT id FROM dictionary_item WHERE dim='scenes' AND name='午餐' LIMIT 1));
INSERT INTO `dish_scene` (`dish_id`,`dictionary_item_id`) VALUES (13,(SELECT id FROM dictionary_item WHERE dim='scenes' AND name='晚餐' LIMIT 1));
INSERT INTO `dish_scene` (`dish_id`,`dictionary_item_id`) VALUES (13,(SELECT id FROM dictionary_item WHERE dim='scenes' AND name='下饭' LIMIT 1));
INSERT INTO `dish_scene` (`dish_id`,`dictionary_item_id`) VALUES (14,(SELECT id FROM dictionary_item WHERE dim='scenes' AND name='下午茶' LIMIT 1));
INSERT INTO `dish_scene` (`dish_id`,`dictionary_item_id`) VALUES (15,(SELECT id FROM dictionary_item WHERE dim='scenes' AND name='下午茶' LIMIT 1));
INSERT INTO `dish_scene` (`dish_id`,`dictionary_item_id`) VALUES (16,(SELECT id FROM dictionary_item WHERE dim='scenes' AND name='下午茶' LIMIT 1));
INSERT INTO `dish_scene` (`dish_id`,`dictionary_item_id`) VALUES (20,(SELECT id FROM dictionary_item WHERE dim='scenes' AND name='午餐' LIMIT 1));
INSERT INTO `dish_scene` (`dish_id`,`dictionary_item_id`) VALUES (20,(SELECT id FROM dictionary_item WHERE dim='scenes' AND name='晚餐' LIMIT 1));
INSERT INTO `dish_scene` (`dish_id`,`dictionary_item_id`) VALUES (20,(SELECT id FROM dictionary_item WHERE dim='scenes' AND name='下饭' LIMIT 1));
INSERT INTO `dish_scene` (`dish_id`,`dictionary_item_id`) VALUES (22,(SELECT id FROM dictionary_item WHERE dim='scenes' AND name='下午茶' LIMIT 1));
INSERT INTO `dish_material` (`dish_id`,`name`,`amount`,`sort_no`) VALUES (1,'鸡胸肉','150g',0);
INSERT INTO `dish_material` (`dish_id`,`name`,`amount`,`sort_no`) VALUES (1,'杂粮饭','1 碗',1);
INSERT INTO `dish_material` (`dish_id`,`name`,`amount`,`sort_no`) VALUES (1,'西兰花','100g',2);
INSERT INTO `dish_material` (`dish_id`,`name`,`amount`,`sort_no`) VALUES (1,'玉米粒','50g',3);
INSERT INTO `dish_material` (`dish_id`,`name`,`amount`,`sort_no`) VALUES (1,'黑胡椒、生抽、橄榄油','适量',4);
INSERT INTO `dish_material` (`dish_id`,`name`,`amount`,`sort_no`) VALUES (2,'鸡蛋','2 个',0);
INSERT INTO `dish_material` (`dish_id`,`name`,`amount`,`sort_no`) VALUES (2,'番茄','2 个',1);
INSERT INTO `dish_material` (`dish_id`,`name`,`amount`,`sort_no`) VALUES (2,'挂面','1 把',2);
INSERT INTO `dish_material` (`dish_id`,`name`,`amount`,`sort_no`) VALUES (2,'葱花、盐、糖','适量',3);
INSERT INTO `dish_material` (`dish_id`,`name`,`amount`,`sort_no`) VALUES (3,'冬瓜','300g',0);
INSERT INTO `dish_material` (`dish_id`,`name`,`amount`,`sort_no`) VALUES (3,'虾仁','100g',1);
INSERT INTO `dish_material` (`dish_id`,`name`,`amount`,`sort_no`) VALUES (3,'姜片','2 片',2);
INSERT INTO `dish_material` (`dish_id`,`name`,`amount`,`sort_no`) VALUES (3,'盐、白胡椒粉','适量',3);
INSERT INTO `dish_material` (`dish_id`,`name`,`amount`,`sort_no`) VALUES (4,'紫薯','1 个',0);
INSERT INTO `dish_material` (`dish_id`,`name`,`amount`,`sort_no`) VALUES (4,'燕麦片','50g',1);
INSERT INTO `dish_material` (`dish_id`,`name`,`amount`,`sort_no`) VALUES (4,'牛奶','200ml',2);
INSERT INTO `dish_material` (`dish_id`,`name`,`amount`,`sort_no`) VALUES (4,'清水','300ml',3);
INSERT INTO `dish_material` (`dish_id`,`name`,`amount`,`sort_no`) VALUES (5,'鲈鱼','1 条',0);
INSERT INTO `dish_material` (`dish_id`,`name`,`amount`,`sort_no`) VALUES (5,'姜','1 块',1);
INSERT INTO `dish_material` (`dish_id`,`name`,`amount`,`sort_no`) VALUES (5,'葱','2 根',2);
INSERT INTO `dish_material` (`dish_id`,`name`,`amount`,`sort_no`) VALUES (5,'蒸鱼豉油','2 勺',3);
INSERT INTO `dish_material` (`dish_id`,`name`,`amount`,`sort_no`) VALUES (5,'料酒','1 勺',4);
INSERT INTO `dish_material` (`dish_id`,`name`,`amount`,`sort_no`) VALUES (6,'排骨','400g',0);
INSERT INTO `dish_material` (`dish_id`,`name`,`amount`,`sort_no`) VALUES (6,'甜玉米','1 根',1);
INSERT INTO `dish_material` (`dish_id`,`name`,`amount`,`sort_no`) VALUES (6,'胡萝卜','1 根',2);
INSERT INTO `dish_material` (`dish_id`,`name`,`amount`,`sort_no`) VALUES (6,'姜','3 片',3);
INSERT INTO `dish_material` (`dish_id`,`name`,`amount`,`sort_no`) VALUES (6,'盐','适量',4);
INSERT INTO `dish_material` (`dish_id`,`name`,`amount`,`sort_no`) VALUES (7,'西兰花','1 颗',0);
INSERT INTO `dish_material` (`dish_id`,`name`,`amount`,`sort_no`) VALUES (7,'大蒜','4 瓣',1);
INSERT INTO `dish_material` (`dish_id`,`name`,`amount`,`sort_no`) VALUES (7,'盐、生抽','适量',2);
INSERT INTO `dish_material` (`dish_id`,`name`,`amount`,`sort_no`) VALUES (8,'牛腩','400g',0);
INSERT INTO `dish_material` (`dish_id`,`name`,`amount`,`sort_no`) VALUES (8,'番茄','3 个',1);
INSERT INTO `dish_material` (`dish_id`,`name`,`amount`,`sort_no`) VALUES (8,'洋葱','半个',2);
INSERT INTO `dish_material` (`dish_id`,`name`,`amount`,`sort_no`) VALUES (8,'姜','3 片',3);
INSERT INTO `dish_material` (`dish_id`,`name`,`amount`,`sort_no`) VALUES (8,'番茄酱','1 勺',4);
INSERT INTO `dish_material` (`dish_id`,`name`,`amount`,`sort_no`) VALUES (8,'盐','适量',5);
INSERT INTO `dish_material` (`dish_id`,`name`,`amount`,`sort_no`) VALUES (9,'小圆子','150g',0);
INSERT INTO `dish_material` (`dish_id`,`name`,`amount`,`sort_no`) VALUES (9,'酒酿','3 勺',1);
INSERT INTO `dish_material` (`dish_id`,`name`,`amount`,`sort_no`) VALUES (9,'干桂花','1 小撮',2);
INSERT INTO `dish_material` (`dish_id`,`name`,`amount`,`sort_no`) VALUES (9,'枸杞','少许',3);
INSERT INTO `dish_material` (`dish_id`,`name`,`amount`,`sort_no`) VALUES (9,'冰糖','适量',4);
INSERT INTO `dish_material` (`dish_id`,`name`,`amount`,`sort_no`) VALUES (10,'午餐肉或五花肉','100g',0);
INSERT INTO `dish_material` (`dish_id`,`name`,`amount`,`sort_no`) VALUES (10,'藕片、土豆片','适量',1);
INSERT INTO `dish_material` (`dish_id`,`name`,`amount`,`sort_no`) VALUES (10,'西兰花、金针菇','适量',2);
INSERT INTO `dish_material` (`dish_id`,`name`,`amount`,`sort_no`) VALUES (10,'火锅底料','1 小块',3);
INSERT INTO `dish_material` (`dish_id`,`name`,`amount`,`sort_no`) VALUES (10,'干辣椒、花椒','适量',4);
INSERT INTO `dish_material` (`dish_id`,`name`,`amount`,`sort_no`) VALUES (11,'土豆','2 个',0);
INSERT INTO `dish_material` (`dish_id`,`name`,`amount`,`sort_no`) VALUES (11,'干辣椒','3 个',1);
INSERT INTO `dish_material` (`dish_id`,`name`,`amount`,`sort_no`) VALUES (11,'蒜','2 瓣',2);
INSERT INTO `dish_material` (`dish_id`,`name`,`amount`,`sort_no`) VALUES (11,'白醋','1 勺',3);
INSERT INTO `dish_material` (`dish_id`,`name`,`amount`,`sort_no`) VALUES (11,'盐','适量',4);
INSERT INTO `dish_material` (`dish_id`,`name`,`amount`,`sort_no`) VALUES (12,'黄牛肉','250g',0);
INSERT INTO `dish_material` (`dish_id`,`name`,`amount`,`sort_no`) VALUES (12,'青红椒','各 1 个',1);
INSERT INTO `dish_material` (`dish_id`,`name`,`amount`,`sort_no`) VALUES (12,'香菜','1 小把',2);
INSERT INTO `dish_material` (`dish_id`,`name`,`amount`,`sort_no`) VALUES (12,'蒜','2 瓣',3);
INSERT INTO `dish_material` (`dish_id`,`name`,`amount`,`sort_no`) VALUES (12,'生抽、蚝油、淀粉','适量',4);
INSERT INTO `dish_material` (`dish_id`,`name`,`amount`,`sort_no`) VALUES (13,'嫩豆腐','1 盒',0);
INSERT INTO `dish_material` (`dish_id`,`name`,`amount`,`sort_no`) VALUES (13,'猪肉末','100g',1);
INSERT INTO `dish_material` (`dish_id`,`name`,`amount`,`sort_no`) VALUES (13,'豆瓣酱','1 勺',2);
INSERT INTO `dish_material` (`dish_id`,`name`,`amount`,`sort_no`) VALUES (13,'花椒粉、蒜末、葱花','适量',3);
INSERT INTO `dish_material` (`dish_id`,`name`,`amount`,`sort_no`) VALUES (13,'水淀粉','适量',4);
INSERT INTO `dish_material` (`dish_id`,`name`,`amount`,`sort_no`) VALUES (14,'全脂牛奶','250ml',0);
INSERT INTO `dish_material` (`dish_id`,`name`,`amount`,`sort_no`) VALUES (14,'蛋清','2 个',1);
INSERT INTO `dish_material` (`dish_id`,`name`,`amount`,`sort_no`) VALUES (14,'细砂糖','20g',2);
INSERT INTO `dish_material` (`dish_id`,`name`,`amount`,`sort_no`) VALUES (14,'蜜红豆','适量',3);
INSERT INTO `dish_material` (`dish_id`,`name`,`amount`,`sort_no`) VALUES (15,'鸡蛋','4 个',0);
INSERT INTO `dish_material` (`dish_id`,`name`,`amount`,`sort_no`) VALUES (15,'低筋面粉','60g',1);
INSERT INTO `dish_material` (`dish_id`,`name`,`amount`,`sort_no`) VALUES (15,'抹茶粉','8g',2);
INSERT INTO `dish_material` (`dish_id`,`name`,`amount`,`sort_no`) VALUES (15,'牛奶','50ml',3);
INSERT INTO `dish_material` (`dish_id`,`name`,`amount`,`sort_no`) VALUES (15,'玉米油','40ml',4);
INSERT INTO `dish_material` (`dish_id`,`name`,`amount`,`sort_no`) VALUES (15,'细砂糖','50g',5);
INSERT INTO `dish_material` (`dish_id`,`name`,`amount`,`sort_no`) VALUES (15,'蜜红豆','适量',6);
INSERT INTO `dish_material` (`dish_id`,`name`,`amount`,`sort_no`) VALUES (16,'牛奶','250ml',0);
INSERT INTO `dish_material` (`dish_id`,`name`,`amount`,`sort_no`) VALUES (16,'鸡蛋','2 个',1);
INSERT INTO `dish_material` (`dish_id`,`name`,`amount`,`sort_no`) VALUES (16,'细砂糖','60g',2);
INSERT INTO `dish_material` (`dish_id`,`name`,`amount`,`sort_no`) VALUES (16,'香草精','2 滴',3);
INSERT INTO `dish_material` (`dish_id`,`name`,`amount`,`sort_no`) VALUES (20,'肥牛卷','250g',0);
INSERT INTO `dish_material` (`dish_id`,`name`,`amount`,`sort_no`) VALUES (20,'番茄','2个',1);
INSERT INTO `dish_material` (`dish_id`,`name`,`amount`,`sort_no`) VALUES (20,'金针菇','100g',2);
INSERT INTO `dish_material` (`dish_id`,`name`,`amount`,`sort_no`) VALUES (20,'洋葱','半个',3);
INSERT INTO `dish_material` (`dish_id`,`name`,`amount`,`sort_no`) VALUES (20,'蒜','2瓣',4);
INSERT INTO `dish_material` (`dish_id`,`name`,`amount`,`sort_no`) VALUES (20,'生抽','1勺',5);
INSERT INTO `dish_material` (`dish_id`,`name`,`amount`,`sort_no`) VALUES (20,'番茄酱','1勺',6);
INSERT INTO `dish_material` (`dish_id`,`name`,`amount`,`sort_no`) VALUES (20,'盐、糖','适量',7);
INSERT INTO `dish_material` (`dish_id`,`name`,`amount`,`sort_no`) VALUES (22,'即食燕麦','100g',0);
INSERT INTO `dish_material` (`dish_id`,`name`,`amount`,`sort_no`) VALUES (22,'香蕉','1根',1);
INSERT INTO `dish_material` (`dish_id`,`name`,`amount`,`sort_no`) VALUES (22,'可可粉','10g',2);
INSERT INTO `dish_material` (`dish_id`,`name`,`amount`,`sort_no`) VALUES (22,'鸡蛋','半个',3);
INSERT INTO `dish_material` (`dish_id`,`name`,`amount`,`sort_no`) VALUES (22,'糖','少许',4);
INSERT INTO `dish_step` (`dish_id`,`step_no`,`content`) VALUES (1,1,'鸡胸肉横切成两片，用黑胡椒、生抽和少许橄榄油抓匀，腌 10 分钟。');
INSERT INTO `dish_step` (`dish_id`,`step_no`,`content`) VALUES (1,2,'西兰花掰小朵、玉米粒洗净，焯水 2 分钟后捞出沥干。');
INSERT INTO `dish_step` (`dish_id`,`step_no`,`content`) VALUES (1,3,'平底锅刷薄油，中火把鸡胸肉每面煎 3~4 分钟，至表面金黄、内部全熟。');
INSERT INTO `dish_step` (`dish_id`,`step_no`,`content`) VALUES (1,4,'煎好的鸡胸肉切成条，和杂粮饭、西兰花、玉米粒一起装碗。');
INSERT INTO `dish_step` (`dish_id`,`step_no`,`content`) VALUES (1,5,'按口味撒一点黑胡椒或淋少许生抽，拌匀即可开吃。');
INSERT INTO `dish_step` (`dish_id`,`step_no`,`content`) VALUES (2,1,'番茄顶部划十字，开水烫一下去皮，切小块；鸡蛋打散加少许盐。');
INSERT INTO `dish_step` (`dish_id`,`step_no`,`content`) VALUES (2,2,'热锅下油，倒入蛋液炒至凝固盛出。');
INSERT INTO `dish_step` (`dish_id`,`step_no`,`content`) VALUES (2,3,'用底油炒番茄小块，加少许糖和盐，炒出红汁。');
INSERT INTO `dish_step` (`dish_id`,`step_no`,`content`) VALUES (2,4,'加两碗清水煮开，放入挂面煮至喜欢的软硬。');
INSERT INTO `dish_step` (`dish_id`,`step_no`,`content`) VALUES (2,5,'倒回炒好的鸡蛋，撒葱花，出锅。');
INSERT INTO `dish_step` (`dish_id`,`step_no`,`content`) VALUES (3,1,'冬瓜去皮去瓤，切薄片；虾仁去虾线，用少许盐和料酒抓洗。');
INSERT INTO `dish_step` (`dish_id`,`step_no`,`content`) VALUES (3,2,'锅中加清水和姜片烧开。');
INSERT INTO `dish_step` (`dish_id`,`step_no`,`content`) VALUES (3,3,'下冬瓜片煮 5 分钟至半透明。');
INSERT INTO `dish_step` (`dish_id`,`step_no`,`content`) VALUES (3,4,'放入虾仁再煮 2 分钟，虾仁变红卷曲即可。');
INSERT INTO `dish_step` (`dish_id`,`step_no`,`content`) VALUES (3,5,'加盐和白胡椒粉调味，关火。');
INSERT INTO `dish_step` (`dish_id`,`step_no`,`content`) VALUES (4,1,'紫薯去皮切小丁，上锅蒸 10 分钟或微波高火 3 分钟。');
INSERT INTO `dish_step` (`dish_id`,`step_no`,`content`) VALUES (4,2,'小锅中加清水和燕麦片，中小火煮 3 分钟至浓稠。');
INSERT INTO `dish_step` (`dish_id`,`step_no`,`content`) VALUES (4,3,'倒入牛奶继续煮开 1 分钟，注意搅拌防糊底。');
INSERT INTO `dish_step` (`dish_id`,`step_no`,`content`) VALUES (4,4,'加入蒸好的紫薯丁，再煮 1 分钟即可。');
INSERT INTO `dish_step` (`dish_id`,`step_no`,`content`) VALUES (5,1,'鲈鱼处理干净，两面划两刀，抹少许料酒和盐，鱼身放姜片腌 10 分钟。');
INSERT INTO `dish_step` (`dish_id`,`step_no`,`content`) VALUES (5,2,'盘底垫葱段，放上鲈鱼，水开后上锅大火蒸 8~10 分钟。');
INSERT INTO `dish_step` (`dish_id`,`step_no`,`content`) VALUES (5,3,'倒掉盘里蒸出的腥水，重新铺上葱丝、姜丝。');
INSERT INTO `dish_step` (`dish_id`,`step_no`,`content`) VALUES (5,4,'淋上蒸鱼豉油，另起锅把油烧热，浇在葱丝上激出香味。');
INSERT INTO `dish_step` (`dish_id`,`step_no`,`content`) VALUES (6,1,'排骨冷水下锅，加姜片和料酒焯水，撇去浮沫后捞出洗净。');
INSERT INTO `dish_step` (`dish_id`,`step_no`,`content`) VALUES (6,2,'玉米切段，胡萝卜滚刀切块。');
INSERT INTO `dish_step` (`dish_id`,`step_no`,`content`) VALUES (6,3,'排骨、玉米、胡萝卜和姜片一起放入汤锅，加足量清水。');
INSERT INTO `dish_step` (`dish_id`,`step_no`,`content`) VALUES (6,4,'大火烧开后转小火炖 50~60 分钟。');
INSERT INTO `dish_step` (`dish_id`,`step_no`,`content`) VALUES (6,5,'出锅前加盐调味即可。');
INSERT INTO `dish_step` (`dish_id`,`step_no`,`content`) VALUES (7,1,'西兰花掰小朵，用淡盐水泡 10 分钟后冲洗干净。');
INSERT INTO `dish_step` (`dish_id`,`step_no`,`content`) VALUES (7,2,'烧一锅开水，加少许盐和几滴油，西兰花焯水 1~2 分钟捞出。');
INSERT INTO `dish_step` (`dish_id`,`step_no`,`content`) VALUES (7,3,'蒜切末，热锅冷油小火炒香蒜末。');
INSERT INTO `dish_step` (`dish_id`,`step_no`,`content`) VALUES (7,4,'倒入西兰花大火翻炒 1 分钟，加盐和少许生抽调味。');
INSERT INTO `dish_step` (`dish_id`,`step_no`,`content`) VALUES (8,1,'牛腩切块，冷水下锅加姜片焯水，捞出洗净。');
INSERT INTO `dish_step` (`dish_id`,`step_no`,`content`) VALUES (8,2,'番茄去皮切块，洋葱切块。');
INSERT INTO `dish_step` (`dish_id`,`step_no`,`content`) VALUES (8,3,'热锅少油炒香洋葱，下番茄炒出汁，加一勺番茄酱。');
INSERT INTO `dish_step` (`dish_id`,`step_no`,`content`) VALUES (8,4,'放入牛腩翻炒均匀，加热水没过食材。');
INSERT INTO `dish_step` (`dish_id`,`step_no`,`content`) VALUES (8,5,'大火烧开转小火炖 80 分钟，最后加盐调味。');
INSERT INTO `dish_step` (`dish_id`,`step_no`,`content`) VALUES (9,1,'锅中烧水，水开后下小圆子，轻轻搅动防止粘底。');
INSERT INTO `dish_step` (`dish_id`,`step_no`,`content`) VALUES (9,2,'圆子浮起后再煮 1 分钟至全部漂浮。');
INSERT INTO `dish_step` (`dish_id`,`step_no`,`content`) VALUES (9,3,'加入酒酿和冰糖，小火煮 1 分钟。');
INSERT INTO `dish_step` (`dish_id`,`step_no`,`content`) VALUES (9,4,'放入枸杞，关火后撒上干桂花。');
INSERT INTO `dish_step` (`dish_id`,`step_no`,`content`) VALUES (10,1,'蔬菜洗净切好，肉类切片。');
INSERT INTO `dish_step` (`dish_id`,`step_no`,`content`) VALUES (10,2,'西兰花、藕片、土豆片焯水 2 分钟捞出。');
INSERT INTO `dish_step` (`dish_id`,`step_no`,`content`) VALUES (10,3,'热锅少油，小火炒香火锅底料、干辣椒和花椒。');
INSERT INTO `dish_step` (`dish_id`,`step_no`,`content`) VALUES (10,4,'先下肉片炒变色，再倒入所有蔬菜翻炒均匀。');
INSERT INTO `dish_step` (`dish_id`,`step_no`,`content`) VALUES (10,5,'加少许生抽和糖调味，炒 2 分钟出锅。');
INSERT INTO `dish_step` (`dish_id`,`step_no`,`content`) VALUES (11,1,'土豆去皮切细丝，放清水里洗去表面淀粉，沥干。');
INSERT INTO `dish_step` (`dish_id`,`step_no`,`content`) VALUES (11,2,'热锅冷油，下干辣椒和蒜末小火爆香。');
INSERT INTO `dish_step` (`dish_id`,`step_no`,`content`) VALUES (11,3,'倒入土豆丝大火快速翻炒 1 分钟。');
INSERT INTO `dish_step` (`dish_id`,`step_no`,`content`) VALUES (11,4,'沿锅边淋入白醋，加盐继续炒 30 秒至断生。');
INSERT INTO `dish_step` (`dish_id`,`step_no`,`content`) VALUES (11,5,'喜欢爽脆的可以立刻出锅。');
INSERT INTO `dish_step` (`dish_id`,`step_no`,`content`) VALUES (12,1,'牛肉逆纹切薄片，加生抽、蚝油、淀粉和少许油抓匀腌 10 分钟。');
INSERT INTO `dish_step` (`dish_id`,`step_no`,`content`) VALUES (12,2,'青红椒切丝，蒜切片，香菜切段。');
INSERT INTO `dish_step` (`dish_id`,`step_no`,`content`) VALUES (12,3,'热锅下油，大火把牛肉快速炒至变色盛出。');
INSERT INTO `dish_step` (`dish_id`,`step_no`,`content`) VALUES (12,4,'原锅爆香蒜片和椒丝，倒回牛肉翻炒。');
INSERT INTO `dish_step` (`dish_id`,`step_no`,`content`) VALUES (12,5,'加香菜段，淋少许生抽翻匀出锅。');
INSERT INTO `dish_step` (`dish_id`,`step_no`,`content`) VALUES (13,1,'豆腐切小方块，放淡盐水中焯水 1 分钟，捞出沥干。');
INSERT INTO `dish_step` (`dish_id`,`step_no`,`content`) VALUES (13,2,'热锅下油，炒散肉末至变色。');
INSERT INTO `dish_step` (`dish_id`,`step_no`,`content`) VALUES (13,3,'加入豆瓣酱和蒜末，小火炒出红油。');
INSERT INTO `dish_step` (`dish_id`,`step_no`,`content`) VALUES (13,4,'加一小碗水烧开，放豆腐轻轻推匀，煮 3 分钟。');
INSERT INTO `dish_step` (`dish_id`,`step_no`,`content`) VALUES (13,5,'分两次淋入水淀粉勾芡，撒花椒粉和葱花出锅。');
INSERT INTO `dish_step` (`dish_id`,`step_no`,`content`) VALUES (14,1,'牛奶煮至边缘起小泡，倒入碗中放凉，表面会结一层奶皮。');
INSERT INTO `dish_step` (`dish_id`,`step_no`,`content`) VALUES (14,2,'用筷子把奶皮边缘挑开一个小口，把牛奶慢慢倒出，奶皮留在碗底。');
INSERT INTO `dish_step` (`dish_id`,`step_no`,`content`) VALUES (14,3,'牛奶加蛋清和细砂糖搅匀，过筛两次。');
INSERT INTO `dish_step` (`dish_id`,`step_no`,`content`) VALUES (14,4,'沿碗边把蛋奶液慢慢倒回有奶皮的碗里。');
INSERT INTO `dish_step` (`dish_id`,`step_no`,`content`) VALUES (14,5,'盖上保鲜膜，水开后上锅中火蒸 12 分钟，关火焖 5 分钟。');
INSERT INTO `dish_step` (`dish_id`,`step_no`,`content`) VALUES (14,6,'放凉后加上蜜红豆即可。');
INSERT INTO `dish_step` (`dish_id`,`step_no`,`content`) VALUES (15,1,'蛋清蛋黄分离，蛋黄加牛奶、玉米油拌匀，筛入面粉和抹茶粉拌成面糊。');
INSERT INTO `dish_step` (`dish_id`,`step_no`,`content`) VALUES (15,2,'蛋清分三次加糖打至湿性发泡。');
INSERT INTO `dish_step` (`dish_id`,`step_no`,`content`) VALUES (15,3,'取三分之一蛋白霜与面糊翻拌，再倒回剩余蛋白霜中拌匀。');
INSERT INTO `dish_step` (`dish_id`,`step_no`,`content`) VALUES (15,4,'倒入铺油纸的烤盘，170℃ 烤 18 分钟，取出晾至温热。');
INSERT INTO `dish_step` (`dish_id`,`step_no`,`content`) VALUES (15,5,'抹上淡奶油或少许果酱，铺上蜜红豆，卷起定型。');
INSERT INTO `dish_step` (`dish_id`,`step_no`,`content`) VALUES (15,6,'冷藏 30 分钟后切片。');
INSERT INTO `dish_step` (`dish_id`,`step_no`,`content`) VALUES (16,1,'小锅中放 40g 糖加少许水，小火煮至琥珀色焦糖，倒入模具底部。');
INSERT INTO `dish_step` (`dish_id`,`step_no`,`content`) VALUES (16,2,'牛奶小火加热至微温，加剩余糖搅至融化。');
INSERT INTO `dish_step` (`dish_id`,`step_no`,`content`) VALUES (16,3,'鸡蛋打散，慢慢倒入温牛奶搅匀，过筛。');
INSERT INTO `dish_step` (`dish_id`,`step_no`,`content`) VALUES (16,4,'倒入模具，盖锡纸，水浴法 160℃ 烤 35 分钟。');
INSERT INTO `dish_step` (`dish_id`,`step_no`,`content`) VALUES (16,5,'放凉后冷藏，倒扣脱模。');
INSERT INTO `dish_step` (`dish_id`,`step_no`,`content`) VALUES (20,1,'番茄去皮切块，洋葱切丝，金针菇去根撕散，蒜切末。');
INSERT INTO `dish_step` (`dish_id`,`step_no`,`content`) VALUES (20,2,'烧一锅水，肥牛卷下锅焯水 10 秒，变色后立刻捞出。');
INSERT INTO `dish_step` (`dish_id`,`step_no`,`content`) VALUES (20,3,'热锅少油，炒香蒜末和洋葱，下番茄块炒出汁，加番茄酱和生抽。');
INSERT INTO `dish_step` (`dish_id`,`step_no`,`content`) VALUES (20,4,'加一碗水煮开，放入金针菇煮 2 分钟，再倒入肥牛卷，加盐和糖调味，煮开即可。');
INSERT INTO `dish_step` (`dish_id`,`step_no`,`content`) VALUES (22,1,'香蕉压成泥，和其他材料拌匀。');
INSERT INTO `dish_step` (`dish_id`,`step_no`,`content`) VALUES (22,2,'分成小饼摆在烤盘上。');
INSERT INTO `dish_step` (`dish_id`,`step_no`,`content`) VALUES (22,3,'烤箱 170℃ 烤 15 分钟。');
INSERT INTO `dish_tip` (`dish_id`,`tip_no`,`content`) VALUES (1,0,'鸡胸肉不要煎太久，切开没有粉红色就好，久了会柴。');
INSERT INTO `dish_tip` (`dish_id`,`tip_no`,`content`) VALUES (1,1,'杂粮饭可以提前一次煮好分装冷藏，吃前微波加热。');
INSERT INTO `dish_tip` (`dish_id`,`tip_no`,`content`) VALUES (2,0,'番茄用熟透的更容易炒出沙。');
INSERT INTO `dish_tip` (`dish_id`,`tip_no`,`content`) VALUES (2,1,'想更清淡可以少放油，用不粘锅操作。');
INSERT INTO `dish_tip` (`dish_id`,`tip_no`,`content`) VALUES (3,0,'虾仁久煮会老，最后下锅最嫩。');
INSERT INTO `dish_tip` (`dish_id`,`tip_no`,`content`) VALUES (3,1,'冬瓜切薄一点更易熟。');
INSERT INTO `dish_tip` (`dish_id`,`tip_no`,`content`) VALUES (4,0,'燕麦片吸水性不同，稠度不够就多煮一会儿。');
INSERT INTO `dish_tip` (`dish_id`,`tip_no`,`content`) VALUES (4,1,'紫薯本身有甜味，可以不用额外加糖。');
INSERT INTO `dish_tip` (`dish_id`,`tip_no`,`content`) VALUES (5,0,'蒸的时间按鱼的大小调整，一斤左右的鱼 8~10 分钟刚好。');
INSERT INTO `dish_tip` (`dish_id`,`tip_no`,`content`) VALUES (5,1,'倒掉蒸出的水这一步别省，能明显去腥。');
INSERT INTO `dish_tip` (`dish_id`,`tip_no`,`content`) VALUES (6,0,'焯水一定要用冷水下锅，才能把血水慢慢逼出来。');
INSERT INTO `dish_tip` (`dish_id`,`tip_no`,`content`) VALUES (6,1,'水一次加够，中途加水要加热水。');
INSERT INTO `dish_tip` (`dish_id`,`tip_no`,`content`) VALUES (7,0,'焯水时加油能让西兰花保持翠绿。');
INSERT INTO `dish_tip` (`dish_id`,`tip_no`,`content`) VALUES (7,1,'蒜末用小火炒，火大容易糊发苦。');
INSERT INTO `dish_tip` (`dish_id`,`tip_no`,`content`) VALUES (8,0,'牛腩选带一点筋膜的更香，炖久也不会散。');
INSERT INTO `dish_tip` (`dish_id`,`tip_no`,`content`) VALUES (8,1,'番茄酱能加深汤色和酸甜味，没有可以不放。');
INSERT INTO `dish_tip` (`dish_id`,`tip_no`,`content`) VALUES (9,0,'酒酿不要煮太久，香味会挥发。');
INSERT INTO `dish_tip` (`dish_id`,`tip_no`,`content`) VALUES (9,1,'圆子浮起来就熟了，久煮会烂。');
INSERT INTO `dish_tip` (`dish_id`,`tip_no`,`content`) VALUES (10,0,'蔬菜先焯水，最后大火快炒才不会夹生。');
INSERT INTO `dish_tip` (`dish_id`,`tip_no`,`content`) VALUES (10,1,'火锅底料本身有咸味，盐要少放或不放。');
INSERT INTO `dish_tip` (`dish_id`,`tip_no`,`content`) VALUES (11,0,'土豆丝切好一定要洗淀粉，炒出来才不粘。');
INSERT INTO `dish_tip` (`dish_id`,`tip_no`,`content`) VALUES (11,1,'白醋沿锅边淋，香味更足。');
INSERT INTO `dish_tip` (`dish_id`,`tip_no`,`content`) VALUES (12,0,'牛肉逆着纹理切，口感更嫩。');
INSERT INTO `dish_tip` (`dish_id`,`tip_no`,`content`) VALUES (12,1,'全程大火快炒，牛肉才不老。');
INSERT INTO `dish_tip` (`dish_id`,`tip_no`,`content`) VALUES (13,0,'豆腐用盐水焯过更不易碎。');
INSERT INTO `dish_tip` (`dish_id`,`tip_no`,`content`) VALUES (13,1,'推豆腐用锅铲背面，别用铲尖乱翻。');
INSERT INTO `dish_tip` (`dish_id`,`tip_no`,`content`) VALUES (14,0,'一定要用全脂牛奶，奶皮才明显。');
INSERT INTO `dish_tip` (`dish_id`,`tip_no`,`content`) VALUES (14,1,'过筛能让口感更细腻，不要省。');
INSERT INTO `dish_tip` (`dish_id`,`tip_no`,`content`) VALUES (15,0,'翻拌手法要轻，避免消泡。');
INSERT INTO `dish_tip` (`dish_id`,`tip_no`,`content`) VALUES (15,1,'卷的时候趁温热卷，不容易开裂。');
INSERT INTO `dish_tip` (`dish_id`,`tip_no`,`content`) VALUES (16,0,'焦糖熬到琥珀色就好，太深会发苦。');
INSERT INTO `dish_tip` (`dish_id`,`tip_no`,`content`) VALUES (16,1,'水浴法让布丁受热均匀，口感更嫩。');
INSERT INTO `dish_tip` (`dish_id`,`tip_no`,`content`) VALUES (20,0,'肥牛焯水时间一定要短，久了下锅炖就柴了。');
INSERT INTO `dish_tip` (`dish_id`,`tip_no`,`content`) VALUES (20,1,'番茄去皮后口感更细腻：顶部划十字，开水烫 30 秒就行。');
INSERT INTO `dish_tip` (`dish_id`,`tip_no`,`content`) VALUES (22,0,'为什么会有banana？');
INSERT INTO `user_like` (`user_id`,`dish_id`,`created_at`) VALUES (10,20,'2026-12-18 23:25:55.000');
INSERT INTO `user_favorite` (`user_id`,`dish_id`,`created_at`) VALUES (10,20,'2026-12-18 23:25:56.000');
INSERT INTO `user_browse_history` (`user_id`,`dish_id`,`viewed_at`) VALUES (6,2,'2026-12-31 20:44:23.000');
INSERT INTO `user_browse_history` (`user_id`,`dish_id`,`viewed_at`) VALUES (6,9,'2026-12-31 22:33:46.000');
INSERT INTO `user_browse_history` (`user_id`,`dish_id`,`viewed_at`) VALUES (6,14,'2026-12-31 22:39:32.000');
INSERT INTO `user_browse_history` (`user_id`,`dish_id`,`viewed_at`) VALUES (6,1,'2026-12-31 22:39:37.000');
INSERT INTO `user_browse_history` (`user_id`,`dish_id`,`viewed_at`) VALUES (10,2,'2026-12-18 23:22:27.000');
INSERT INTO `user_browse_history` (`user_id`,`dish_id`,`viewed_at`) VALUES (10,20,'2026-12-18 23:25:47.000');
INSERT INTO `user_browse_history` (`user_id`,`dish_id`,`viewed_at`) VALUES (10,22,'2026-12-30 23:25:07.000');
INSERT INTO `user_browse_history` (`user_id`,`dish_id`,`viewed_at`) VALUES (10,7,'2026-12-30 23:25:09.000');
INSERT INTO `user_browse_history` (`user_id`,`dish_id`,`viewed_at`) VALUES (10,3,'2026-12-30 23:25:11.000');
INSERT INTO `user_browse_history` (`user_id`,`dish_id`,`viewed_at`) VALUES (10,13,'2026-12-30 23:52:46.000');

SET FOREIGN_KEY_CHECKS = 1;
