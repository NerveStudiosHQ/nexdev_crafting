-- ============================================================
-- nexdev_crafting | Dummy / demo data
-- ============================================================
-- Sample recipe groups, recipes and a public bench that all reference
-- DEFAULT ox_inventory item & weapon names (so crafting actually succeeds —
-- ox_inventory rejects RemoveItem/AddItem for unregistered items).
--
-- Safe to re-run: it deletes its own groups/bench first (CASCADE wipes the
-- child recipes + ingredients), then re-inserts.
--
-- AFTER IMPORTING: restart the resource (`ensure nexdev_crafting` / `restart
-- nexdev_crafting`). Benches and recipes are cached in memory on resource start,
-- so they won't appear until a restart.
-- ============================================================

-- ---- clean previous demo data (CASCADE removes recipes + ingredients) ----
DELETE FROM `nexdev_crafting_recipe_groups` WHERE `id` IN ('grp_food', 'grp_tools', 'grp_weapons');
DELETE FROM `nexdev_crafting_benches`       WHERE `id` = 'bench_dummy_01';

-- ============================================================
-- Recipe groups
-- ============================================================
INSERT INTO `nexdev_crafting_recipe_groups` (`id`, `name`) VALUES
    ('grp_food',    'Food & Drink'),
    ('grp_tools',   'Tools & Utility'),
    ('grp_weapons', 'Weapons & Ammo');

-- ============================================================
-- Recipes
-- (id is AUTO_INCREMENT — ingredients below match back on group_id + name,
--  so this works no matter what the next auto-increment value is.)
-- ============================================================
INSERT INTO `nexdev_crafting_recipes`
    (`group_id`, `name`, `label`, `description`, `result_item`, `result_amount`,
     `craft_time`, `required_level`, `xp_reward`, `fail_chance`, `skill_check`, `position`) VALUES
    -- Food & Drink ------------------------------------------------------------
    ('grp_food', 'tosti',  'Toasted Sandwich', 'A warm cheese toastie. Hits the spot.',          'tosti',  1, 3000, 1, 5,  0,  0, 0),
    ('grp_food', 'burger', 'Burger',           'Classic burger. Restores hunger fast.',           'burger', 1, 4000, 1, 6,  5,  0, 1),
    ('grp_food', 'sprunk', 'Sprunk',           'Fizzy energy drink — yields two cans per craft.', 'sprunk', 2, 3000, 1, 4,  0,  0, 2),

    -- Tools & Utility ---------------------------------------------------------
    ('grp_tools', 'lockpick',  'Lockpick',  'A flimsy lockpick. Might snap under pressure.',  'lockpick',  1, 5000, 1,  10, 15, 1, 0),
    ('grp_tools', 'phone',     'Phone',     'A refurbished smartphone.',                      'phone',     1, 6000, 2,  15, 10, 1, 1),
    ('grp_tools', 'radio',     'Radio',     'Short-range handheld radio.',                    'radio',     1, 6000, 2,  15, 10, 1, 2),
    ('grp_tools', 'parachute', 'Parachute', 'For when the elevator is too slow.',             'parachute', 1, 8000, 3,  25, 20, 1, 3),

    -- Weapons & Ammo ----------------------------------------------------------
    ('grp_weapons', 'ammo-9',          '9mm Ammo',     'A box of 9mm rounds (30 per craft).',                    'ammo-9',          30, 5000, 1,  12, 5,  0, 0),
    ('grp_weapons', 'WEAPON_BAT',      'Baseball Bat', 'Crude but effective.',                                   'WEAPON_BAT',      1,  4000, 1,  10, 0,  1, 1),
    ('grp_weapons', 'WEAPON_KNIFE',    'Knife',        'A sharpened combat knife.',                              'WEAPON_KNIFE',    1,  6000, 2,  20, 15, 1, 2),
    -- 6 ingredients on purpose: showcases the expanded "view all mats" window.
    ('grp_weapons', 'WEAPON_SNSPISTOL','SNS Pistol',   'A compact pistol assembled from scavenged parts. Handle with care.', 'WEAPON_SNSPISTOL', 1, 10000, 5, 50, 25, 1, 3);

-- ============================================================
-- Ingredients (recipe_id resolved via subquery on group_id + name)
-- ============================================================
-- Food & Drink
INSERT INTO `nexdev_crafting_recipe_ingredients` (`recipe_id`, `item`, `amount`, `position`)
SELECT `id`, 'bread',   2, 0 FROM `nexdev_crafting_recipes` WHERE `group_id`='grp_food' AND `name`='tosti'
UNION ALL SELECT `id`, 'mustard', 1, 1 FROM `nexdev_crafting_recipes` WHERE `group_id`='grp_food' AND `name`='tosti'
UNION ALL SELECT `id`, 'bread',   2, 0 FROM `nexdev_crafting_recipes` WHERE `group_id`='grp_food' AND `name`='burger'
UNION ALL SELECT `id`, 'cola',    1, 1 FROM `nexdev_crafting_recipes` WHERE `group_id`='grp_food' AND `name`='burger'
UNION ALL SELECT `id`, 'water',   1, 0 FROM `nexdev_crafting_recipes` WHERE `group_id`='grp_food' AND `name`='sprunk'
UNION ALL SELECT `id`, 'cola',    1, 1 FROM `nexdev_crafting_recipes` WHERE `group_id`='grp_food' AND `name`='sprunk';

-- Tools & Utility
INSERT INTO `nexdev_crafting_recipe_ingredients` (`recipe_id`, `item`, `amount`, `position`)
SELECT `id`, 'garbage',   2, 0 FROM `nexdev_crafting_recipes` WHERE `group_id`='grp_tools' AND `name`='lockpick'
UNION ALL SELECT `id`, 'scrunchie', 1, 1 FROM `nexdev_crafting_recipes` WHERE `group_id`='grp_tools' AND `name`='lockpick'
UNION ALL SELECT `id`, 'garbage',   3, 0 FROM `nexdev_crafting_recipes` WHERE `group_id`='grp_tools' AND `name`='phone'
UNION ALL SELECT `id`, 'lockpick',  1, 1 FROM `nexdev_crafting_recipes` WHERE `group_id`='grp_tools' AND `name`='phone'
UNION ALL SELECT `id`, 'garbage',   2, 0 FROM `nexdev_crafting_recipes` WHERE `group_id`='grp_tools' AND `name`='radio'
UNION ALL SELECT `id`, 'phone',     1, 1 FROM `nexdev_crafting_recipes` WHERE `group_id`='grp_tools' AND `name`='radio'
UNION ALL SELECT `id`, 'panties',   2, 0 FROM `nexdev_crafting_recipes` WHERE `group_id`='grp_tools' AND `name`='parachute'
UNION ALL SELECT `id`, 'scrunchie', 1, 1 FROM `nexdev_crafting_recipes` WHERE `group_id`='grp_tools' AND `name`='parachute';

-- Weapons & Ammo
INSERT INTO `nexdev_crafting_recipe_ingredients` (`recipe_id`, `item`, `amount`, `position`)
SELECT `id`, 'garbage',   2, 0 FROM `nexdev_crafting_recipes` WHERE `group_id`='grp_weapons' AND `name`='ammo-9'
UNION ALL SELECT `id`, 'garbage',   2, 0 FROM `nexdev_crafting_recipes` WHERE `group_id`='grp_weapons' AND `name`='WEAPON_BAT'
UNION ALL SELECT `id`, 'garbage',   3, 0 FROM `nexdev_crafting_recipes` WHERE `group_id`='grp_weapons' AND `name`='WEAPON_KNIFE'
UNION ALL SELECT `id`, 'lockpick',  1, 1 FROM `nexdev_crafting_recipes` WHERE `group_id`='grp_weapons' AND `name`='WEAPON_KNIFE'
-- SNS Pistol: 6 distinct materials
UNION ALL SELECT `id`, 'garbage',   8, 0 FROM `nexdev_crafting_recipes` WHERE `group_id`='grp_weapons' AND `name`='WEAPON_SNSPISTOL'
UNION ALL SELECT `id`, 'lockpick',  3, 1 FROM `nexdev_crafting_recipes` WHERE `group_id`='grp_weapons' AND `name`='WEAPON_SNSPISTOL'
UNION ALL SELECT `id`, 'phone',     1, 2 FROM `nexdev_crafting_recipes` WHERE `group_id`='grp_weapons' AND `name`='WEAPON_SNSPISTOL'
UNION ALL SELECT `id`, 'radio',     1, 3 FROM `nexdev_crafting_recipes` WHERE `group_id`='grp_weapons' AND `name`='WEAPON_SNSPISTOL'
UNION ALL SELECT `id`, 'scrunchie', 2, 4 FROM `nexdev_crafting_recipes` WHERE `group_id`='grp_weapons' AND `name`='WEAPON_SNSPISTOL'
UNION ALL SELECT `id`, 'bandage',   1, 5 FROM `nexdev_crafting_recipes` WHERE `group_id`='grp_weapons' AND `name`='WEAPON_SNSPISTOL';

-- ============================================================
-- Blueprint demo: a recipe locked behind a learnable blueprint.
-- The player must HOLD the blueprint item and click "Learn" at the bench to
-- unlock it permanently. Here a default 'lockpick' stands in as the blueprint
-- so the demo works with stock ox_inventory items; consume_blueprint = 0 keeps
-- the item so you can re-test. In production, create a dedicated item (e.g.
-- 'blueprint_pistol') and set consume_blueprint = 1.
-- ============================================================
INSERT INTO `nexdev_crafting_recipes`
    (`group_id`, `name`, `label`, `description`, `result_item`, `result_amount`,
     `craft_time`, `required_level`, `xp_reward`, `fail_chance`, `skill_check`,
     `requires_blueprint`, `blueprint_item`, `consume_blueprint`, `position`) VALUES
    ('grp_weapons', 'WEAPON_PISTOL', 'Pistol (Blueprint)',
     'DEMO: hold a Lockpick (the stand-in blueprint) and press Learn to unlock, then craft.',
     'WEAPON_PISTOL', 1, 12000, 1, 40, 20, 1,
     1, 'lockpick', 0, 4);

INSERT INTO `nexdev_crafting_recipe_ingredients` (`recipe_id`, `item`, `amount`, `position`)
SELECT `id`, 'garbage',   5, 0 FROM `nexdev_crafting_recipes` WHERE `group_id`='grp_weapons' AND `name`='WEAPON_PISTOL'
UNION ALL SELECT `id`, 'scrunchie', 2, 1 FROM `nexdev_crafting_recipes` WHERE `group_id`='grp_weapons' AND `name`='WEAPON_PISTOL';

-- ============================================================
-- Demo bench (public, Legion Square) + link all three groups
-- ============================================================
INSERT INTO `nexdev_crafting_benches`
    (`id`, `name`, `type`, `prop_model`, `coord_x`, `coord_y`, `coord_z`, `heading`,
     `access_type`, `owner_license`, `owner_name`, `blip_enabled`, `skill_check_override`, `xp_override`) VALUES
    ('bench_dummy_01', 'Demo Workbench', 'crafting', 'workbench',
     215.76, -810.12, 30.73, 340.0,
     'public', NULL, NULL, 1, 0, 0);

INSERT INTO `nexdev_crafting_bench_recipe_groups` (`bench_id`, `group_id`) VALUES
    ('bench_dummy_01', 'grp_food'),
    ('bench_dummy_01', 'grp_tools'),
    ('bench_dummy_01', 'grp_weapons');
