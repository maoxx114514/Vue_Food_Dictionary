-- 002：精简系统设置（只保留 4 项真实生效的设置）
-- 适用：MySQL 5.7+，在已经导入 init.sql 后执行
-- 幂等：可重复执行

USE `food_dictionary`;

-- 删除不再使用的设置项（版本号 / 后台主题 / 每页条数 / 每日推荐 / 自动保存草稿 / 水印文字）
DELETE FROM `sys_setting`
WHERE `setting_key` NOT IN ('siteName', 'slogan', 'showKcal', 'uploadLimit');

-- 图片大小上限由 5MB 调整为 10MB，与后端默认保持一致
UPDATE `sys_setting` SET `setting_value` = '10', `sort` = 4 WHERE `setting_key` = 'uploadLimit';
UPDATE `sys_setting` SET `sort` = 1 WHERE `setting_key` = 'siteName';
UPDATE `sys_setting` SET `sort` = 2 WHERE `setting_key` = 'slogan';
UPDATE `sys_setting` SET `sort` = 3 WHERE `setting_key` = 'showKcal';
