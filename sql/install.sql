-- nexdev_crafting | Schema (runtime data only — static config lives in config/settings.lua)
SET FOREIGN_KEY_CHECKS = 0;

-- ============================================================
-- Benches (normalized)
-- ============================================================
CREATE TABLE IF NOT EXISTS `nexdev_crafting_benches` (
    `id`                   VARCHAR(50)  PRIMARY KEY,
    `name`                 VARCHAR(128) NOT NULL,
    `type`                 VARCHAR(64)  NOT NULL DEFAULT 'crafting',
    `prop_model`           VARCHAR(64)  NOT NULL DEFAULT 'workbench',
    `coord_x`              DOUBLE NOT NULL,
    `coord_y`              DOUBLE NOT NULL,
    `coord_z`              DOUBLE NOT NULL,
    `heading`              DOUBLE NOT NULL DEFAULT 0,
    `access_type`          VARCHAR(32)  NOT NULL DEFAULT 'public',
    `owner_license`        VARCHAR(190) DEFAULT NULL,
    `owner_name`           VARCHAR(190) DEFAULT NULL,
    `blip_enabled`         TINYINT(1) NOT NULL DEFAULT 1,
    `skill_check_override` TINYINT(1) NOT NULL DEFAULT 0,
    `xp_override`          TINYINT(1) NOT NULL DEFAULT 0,
    `interaction_type`     VARCHAR(16) DEFAULT NULL,
    `created_at`           TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    `updated_at`           TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    INDEX `idx_owner_license` (`owner_license`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `nexdev_crafting_bench_groups` (
    `bench_id`   VARCHAR(50) NOT NULL,
    `group_name` VARCHAR(128) NOT NULL,
    PRIMARY KEY (`bench_id`, `group_name`),
    FOREIGN KEY (`bench_id`) REFERENCES `nexdev_crafting_benches`(`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `nexdev_crafting_bench_jobs` (
    `bench_id`  VARCHAR(50) NOT NULL,
    `job_name`  VARCHAR(128) NOT NULL,
    `min_grade` INT NOT NULL DEFAULT 0,
    PRIMARY KEY (`bench_id`, `job_name`),
    FOREIGN KEY (`bench_id`) REFERENCES `nexdev_crafting_benches`(`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `nexdev_crafting_bench_gangs` (
    `bench_id`  VARCHAR(50) NOT NULL,
    `gang_name` VARCHAR(128) NOT NULL,
    `min_grade` INT NOT NULL DEFAULT 0,
    PRIMARY KEY (`bench_id`, `gang_name`),
    FOREIGN KEY (`bench_id`) REFERENCES `nexdev_crafting_benches`(`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `nexdev_crafting_bench_discord_roles` (
    `bench_id` VARCHAR(50) NOT NULL,
    `role_id`  VARCHAR(64) NOT NULL,
    PRIMARY KEY (`bench_id`, `role_id`),
    FOREIGN KEY (`bench_id`) REFERENCES `nexdev_crafting_benches`(`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `nexdev_crafting_bench_recipe_groups` (
    `bench_id` VARCHAR(50) NOT NULL,
    `group_id` VARCHAR(50) NOT NULL,
    PRIMARY KEY (`bench_id`, `group_id`),
    FOREIGN KEY (`bench_id`) REFERENCES `nexdev_crafting_benches`(`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================================
-- Recipe groups (normalized)
-- ============================================================
CREATE TABLE IF NOT EXISTS `nexdev_crafting_recipe_groups` (
    `id`         VARCHAR(50) PRIMARY KEY,
    `name`       VARCHAR(128) NOT NULL,
    `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    `updated_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `nexdev_crafting_recipes` (
    `id`             INT AUTO_INCREMENT PRIMARY KEY,
    `group_id`       VARCHAR(50) NOT NULL,
    `name`           VARCHAR(128) NOT NULL,
    `label`          VARCHAR(128),
    `description`    VARCHAR(255) DEFAULT NULL,
    `result_item`    VARCHAR(128) NOT NULL,
    `result_amount`  INT NOT NULL DEFAULT 1,
    `craft_time`     INT NOT NULL DEFAULT 5000,
    `required_level` INT NOT NULL DEFAULT 1,
    `xp_reward`      INT NOT NULL DEFAULT 10,
    `fail_chance`    INT NOT NULL DEFAULT 10,
    `skill_check`    TINYINT(1) NOT NULL DEFAULT 1,
    `requires_blueprint` TINYINT(1) NOT NULL DEFAULT 0,
    `blueprint_item`     VARCHAR(128) DEFAULT NULL,
    `consume_blueprint`  TINYINT(1) NOT NULL DEFAULT 1,
    `position`       INT NOT NULL DEFAULT 0,
    FOREIGN KEY (`group_id`) REFERENCES `nexdev_crafting_recipe_groups`(`id`) ON DELETE CASCADE,
    INDEX `idx_group` (`group_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `nexdev_crafting_recipe_ingredients` (
    `id`        INT AUTO_INCREMENT PRIMARY KEY,
    `recipe_id` INT NOT NULL,
    `item`      VARCHAR(128) NOT NULL,
    `amount`    INT NOT NULL DEFAULT 1,
    `position`  INT NOT NULL DEFAULT 0,
    FOREIGN KEY (`recipe_id`) REFERENCES `nexdev_crafting_recipes`(`id`) ON DELETE CASCADE,
    INDEX `idx_recipe` (`recipe_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================================
-- XP / crafting stats
-- ============================================================
CREATE TABLE IF NOT EXISTS `nexdev_crafting_xp` (
    `identifier`        VARCHAR(100) PRIMARY KEY,
    `xp`                INT DEFAULT 0,
    `total_crafts`      INT DEFAULT 0,
    `successful_crafts` INT DEFAULT 0,
    `failed_crafts`     INT DEFAULT 0,
    `updated_at`        TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================================
-- Learned blueprints (which recipes a player has unlocked)
-- Keyed by recipe `name` (the recipe's stable item identifier) so an admin
-- editing a recipe group — which deletes + reinserts recipe rows, changing
-- their auto-increment ids — never wipes what players have already learned.
-- ============================================================
CREATE TABLE IF NOT EXISTS `nexdev_crafting_player_blueprints` (
    `identifier`  VARCHAR(100) NOT NULL,
    `recipe_key`  VARCHAR(128) NOT NULL,
    `learned_at`  TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (`identifier`, `recipe_key`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

SET FOREIGN_KEY_CHECKS = 1;
