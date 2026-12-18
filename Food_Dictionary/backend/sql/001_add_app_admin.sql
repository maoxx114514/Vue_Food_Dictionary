-- 给已经导入过 init.sql 的数据库补一个前台演示账号 admin / 123456
-- 密保问题：你最喜欢的菜是什么？  密保答案：番茄炒蛋
USE `food_dictionary`;

INSERT INTO `app_user`
  (`username`, `password_hash`, `nickname`, `avatar_type`, `avatar_value`, `security_question`, `security_answer_hash`, `status`, `created_at`, `updated_at`)
SELECT
  'admin',
  '$2b$10$E8mmMJWg7/4LbkGhpsT8AO98WqXTkuGiBXR6cZM6GImwdlxjtclzi',
  'admin',
  1,
  '👤',
  '你最喜欢的菜是什么？',
  '$2b$10$8GglqoCi8ye2PimqFB/dkO73ehM7Zeg2Nx4nUG2orBaQyrAZ3ecxO',
  1,
  NOW(),
  NOW()
FROM DUAL
WHERE NOT EXISTS (SELECT 1 FROM `app_user` WHERE `username` = 'admin');
