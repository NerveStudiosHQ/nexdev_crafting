--[[
    nexdev_crafting | Server Main (SQL-normalized)
    Bench + recipe persistence using normalized tables, crafting flow,
    XP, access checks, NUI event handlers.
]]

local Bridge = nexCrafting.Bridge
local benches = {}
local recipeGroups = {}
local allItemsCache = nil
local allItemsCacheTime = 0

local function genId(prefix)
    return ('%s_%d_%d'):format(prefix or 'id', os.time(), math.random(10000, 99999))
end

local function tobool(x) return x == 1 or x == true or x == '1' end

-- ============================================================
-- Recipe loaders (assemble nested objects from joined rows)
-- ============================================================
local function loadIngredientsFor(recipeIds)
    if #recipeIds == 0 then return {} end
    local placeholders = string.rep('?,', #recipeIds):sub(1, -2)
    local rows = MySQL.query.await(
        ('SELECT recipe_id, item, amount, position FROM nexdev_crafting_recipe_ingredients WHERE recipe_id IN (%s) ORDER BY position ASC, id ASC'):format(placeholders),
        recipeIds
    ) or {}

    local byRecipe = {}
    for _, row in ipairs(rows) do
        byRecipe[row.recipe_id] = byRecipe[row.recipe_id] or {}
        table.insert(byRecipe[row.recipe_id], { item = row.item, amount = row.amount })
    end
    return byRecipe
end

local function loadRecipeGroups()
    recipeGroups = {}

    local groups = MySQL.query.await('SELECT id, name FROM nexdev_crafting_recipe_groups') or {}
    for _, g in ipairs(groups) do
        recipeGroups[g.id] = { id = g.id, name = g.name, recipes = {} }
    end

    local recipes = MySQL.query.await([[
        SELECT id, group_id, name, label, description, result_item, result_amount, craft_time,
               required_level, xp_reward, fail_chance, skill_check,
               requires_blueprint, blueprint_item, consume_blueprint, position
        FROM nexdev_crafting_recipes ORDER BY group_id, position ASC, id ASC
    ]]) or {}

    local recipeIds, recipeRowById = {}, {}
    for _, r in ipairs(recipes) do
        recipeIds[#recipeIds + 1] = r.id
        recipeRowById[r.id] = r
    end

    local ingredientsByRecipe = loadIngredientsFor(recipeIds)

    for _, r in ipairs(recipes) do
        local group = recipeGroups[r.group_id]
        if group then
            table.insert(group.recipes, {
                name = r.name,
                label = r.label,
                description = r.description,
                ingredients = ingredientsByRecipe[r.id] or {},
                result = { item = r.result_item, amount = r.result_amount },
                craftTime = r.craft_time,
                requiredLevel = r.required_level,
                xpReward = r.xp_reward,
                failChance = r.fail_chance,
                skillCheck = tobool(r.skill_check),
                requiresBlueprint = tobool(r.requires_blueprint),
                blueprintItem = r.blueprint_item,
                consumeBlueprint = tobool(r.consume_blueprint),
            })
        end
    end
end

-- ============================================================
-- Bench loaders
-- ============================================================
local function loadBenches()
    benches = {}

    local rows = MySQL.query.await([[
        SELECT id, name, type, prop_model, coord_x, coord_y, coord_z, heading,
               access_type, owner_license, owner_name, blip_enabled,
               skill_check_override, xp_override, interaction_type
        FROM nexdev_crafting_benches
    ]]) or {}

    for _, b in ipairs(rows) do
        benches[b.id] = {
            id = b.id,
            name = b.name,
            type = b.type,
            propModel = b.prop_model,
            coords = { x = b.coord_x, y = b.coord_y, z = b.coord_z },
            heading = b.heading,
            accessType = b.access_type,
            ownerLicense = b.owner_license,
            ownerName = b.owner_name,
            blipEnabled = tobool(b.blip_enabled),
            interactionType = b.interaction_type or 'default',
            settings = {
                skillCheckOverride = tobool(b.skill_check_override),
                xpOverride = tobool(b.xp_override),
            },
            accessData = { groups = {}, jobs = {}, gangs = {}, roles = {} },
            recipeGroupIds = {},
            recipes = {},
        }
    end

    -- access sub-tables
    for _, row in ipairs(MySQL.query.await('SELECT bench_id, group_name FROM nexdev_crafting_bench_groups') or {}) do
        if benches[row.bench_id] then
            table.insert(benches[row.bench_id].accessData.groups, row.group_name)
        end
    end
    for _, row in ipairs(MySQL.query.await('SELECT bench_id, job_name, min_grade FROM nexdev_crafting_bench_jobs') or {}) do
        if benches[row.bench_id] then
            table.insert(benches[row.bench_id].accessData.jobs, { name = row.job_name, minGrade = row.min_grade })
        end
    end
    for _, row in ipairs(MySQL.query.await('SELECT bench_id, gang_name, min_grade FROM nexdev_crafting_bench_gangs') or {}) do
        if benches[row.bench_id] then
            table.insert(benches[row.bench_id].accessData.gangs, { name = row.gang_name, minGrade = row.min_grade })
        end
    end
    for _, row in ipairs(MySQL.query.await('SELECT bench_id, role_id FROM nexdev_crafting_bench_discord_roles') or {}) do
        if benches[row.bench_id] then
            table.insert(benches[row.bench_id].accessData.roles, row.role_id)
        end
    end

    -- recipe group links + flattened recipes
    for _, row in ipairs(MySQL.query.await('SELECT bench_id, group_id FROM nexdev_crafting_bench_recipe_groups') or {}) do
        local bench = benches[row.bench_id]
        if bench then
            table.insert(bench.recipeGroupIds, row.group_id)
            local group = recipeGroups[row.group_id]
            if group then
                for _, recipe in ipairs(group.recipes) do
                    table.insert(bench.recipes, recipe)
                end
            end
        end
    end
end

-- ============================================================
-- Bench writer (delete + reinsert sub-tables, simpler than diffing)
-- ============================================================
local function writeBench(data)
    local id = data.id and data.id ~= '' and data.id or genId('bench')
    data.id = id

    local coords = data.coords or { x = 0, y = 0, z = 0 }
    local accessData = data.accessData or {}
    local settings = data.settings or {}

    local interactionType = data.interactionType
    if interactionType ~= 'target' and interactionType ~= 'textui' then interactionType = nil end

    MySQL.query.await([[
        INSERT INTO nexdev_crafting_benches
            (id, name, type, prop_model, coord_x, coord_y, coord_z, heading,
             access_type, owner_license, owner_name, blip_enabled,
             skill_check_override, xp_override, interaction_type)
        VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)
        ON DUPLICATE KEY UPDATE
            name = VALUES(name), type = VALUES(type), prop_model = VALUES(prop_model),
            coord_x = VALUES(coord_x), coord_y = VALUES(coord_y), coord_z = VALUES(coord_z),
            heading = VALUES(heading), access_type = VALUES(access_type),
            owner_license = VALUES(owner_license), owner_name = VALUES(owner_name),
            blip_enabled = VALUES(blip_enabled),
            skill_check_override = VALUES(skill_check_override),
            xp_override = VALUES(xp_override),
            interaction_type = VALUES(interaction_type)
    ]], {
        id, data.name or 'Unnamed Bench', data.type or 'crafting', data.propModel or 'workbench',
        coords.x + 0.0, coords.y + 0.0, coords.z + 0.0, (data.heading or 0) + 0.0,
        data.accessType or 'public', data.ownerLicense, data.ownerName,
        data.blipEnabled and 1 or 0,
        settings.skillCheckOverride and 1 or 0,
        settings.xpOverride and 1 or 0,
        interactionType,
    })

    MySQL.query.await('DELETE FROM nexdev_crafting_bench_groups WHERE bench_id = ?', { id })
    for _, g in ipairs(accessData.groups or {}) do
        MySQL.query.await('INSERT INTO nexdev_crafting_bench_groups (bench_id, group_name) VALUES (?, ?)', { id, g })
    end

    MySQL.query.await('DELETE FROM nexdev_crafting_bench_jobs WHERE bench_id = ?', { id })
    for _, j in ipairs(accessData.jobs or {}) do
        if j.name and j.name ~= '' then
            MySQL.query.await('INSERT INTO nexdev_crafting_bench_jobs (bench_id, job_name, min_grade) VALUES (?, ?, ?)',
                { id, j.name, tonumber(j.minGrade) or 0 })
        end
    end

    MySQL.query.await('DELETE FROM nexdev_crafting_bench_gangs WHERE bench_id = ?', { id })
    for _, gg in ipairs(accessData.gangs or {}) do
        if gg.name and gg.name ~= '' then
            MySQL.query.await('INSERT INTO nexdev_crafting_bench_gangs (bench_id, gang_name, min_grade) VALUES (?, ?, ?)',
                { id, gg.name, tonumber(gg.minGrade) or 0 })
        end
    end

    MySQL.query.await('DELETE FROM nexdev_crafting_bench_discord_roles WHERE bench_id = ?', { id })
    for _, r in ipairs(accessData.roles or {}) do
        MySQL.query.await('INSERT INTO nexdev_crafting_bench_discord_roles (bench_id, role_id) VALUES (?, ?)', { id, tostring(r) })
    end

    MySQL.query.await('DELETE FROM nexdev_crafting_bench_recipe_groups WHERE bench_id = ?', { id })
    for _, gid in ipairs(data.recipeGroupIds or {}) do
        MySQL.query.await('INSERT INTO nexdev_crafting_bench_recipe_groups (bench_id, group_id) VALUES (?, ?)', { id, gid })
    end

    return id
end

-- ============================================================
-- Recipe group writer
-- ============================================================
local function writeRecipeGroup(group)
    if not group.id or group.id == '' then group.id = genId('group') end

    MySQL.query.await([[
        INSERT INTO nexdev_crafting_recipe_groups (id, name) VALUES (?, ?)
        ON DUPLICATE KEY UPDATE name = VALUES(name)
    ]], { group.id, group.name or 'Unnamed Group' })

    -- delete + reinsert recipes (cascade removes ingredients)
    MySQL.query.await('DELETE FROM nexdev_crafting_recipes WHERE group_id = ?', { group.id })

    for position, recipe in ipairs(group.recipes or {}) do
        local result = recipe.result or {}
        local blueprintItem = recipe.blueprintItem
        if type(blueprintItem) ~= 'string' or blueprintItem == '' then blueprintItem = nil end
        -- A recipe only counts as blueprint-gated if it actually names an item.
        local requiresBlueprint = (recipe.requiresBlueprint and blueprintItem) and 1 or 0

        local insertId = MySQL.insert.await([[
            INSERT INTO nexdev_crafting_recipes
                (group_id, name, label, description, result_item, result_amount, craft_time,
                 required_level, xp_reward, fail_chance, skill_check,
                 requires_blueprint, blueprint_item, consume_blueprint, position)
            VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)
        ]], {
            group.id, recipe.name or '', recipe.label or recipe.name or '',
            recipe.description or nil,
            result.item or recipe.name or '', tonumber(result.amount) or 1,
            tonumber(recipe.craftTime) or 5000,
            tonumber(recipe.requiredLevel) or 1,
            tonumber(recipe.xpReward) or 10,
            tonumber(recipe.failChance) or 10,
            recipe.skillCheck ~= false and 1 or 0,
            requiresBlueprint, requiresBlueprint == 1 and blueprintItem or nil,
            recipe.consumeBlueprint == false and 0 or 1,
            position,
        })

        if insertId then
            for ipos, ing in ipairs(recipe.ingredients or {}) do
                if ing.item and ing.item ~= '' then
                    MySQL.query.await([[
                        INSERT INTO nexdev_crafting_recipe_ingredients (recipe_id, item, amount, position)
                        VALUES (?, ?, ?, ?)
                    ]], { insertId, ing.item, tonumber(ing.amount) or 1, ipos })
                end
            end
        end
    end

    return group.id
end

-- ============================================================
-- Public arrays for callers
-- ============================================================
local function getBenchesArray()
    local list = {}
    for _, b in pairs(benches) do list[#list + 1] = b end
    table.sort(list, function(a, b) return (a.name or '') < (b.name or '') end)
    return list
end

local function getRecipeGroupsArray()
    local list = {}
    for _, g in pairs(recipeGroups) do list[#list + 1] = g end
    table.sort(list, function(a, b) return (a.name or '') < (b.name or '') end)
    return list
end

nexCrafting.GetBench = function(id) return benches[id] end
nexCrafting.GetAllBenches = getBenchesArray
nexCrafting.GetAllRecipeGroups = getRecipeGroupsArray

-- ============================================================
-- XP
-- ============================================================
local function getPlayerXP(source)
    if nexCrafting.Database and not nexCrafting.Database.IsReady() then
        nexCrafting.Database.WaitReady()
    end
    local ident = Bridge.GetIdentifier(source)
    local row = MySQL.single.await(
        'SELECT xp, total_crafts, successful_crafts, failed_crafts FROM nexdev_crafting_xp WHERE identifier = ?',
        { ident }
    )
    return row or { xp = 0, total_crafts = 0, successful_crafts = 0, failed_crafts = 0 }
end

local function calcLevel(xp)
    local cfg = nexCrafting.Config.Get('settings.crafting.xpSystem') or {}
    local perLevel = cfg.xpPerLevel or 100
    local maxLevel = cfg.maxLevel or 100
    local lvl = math.floor((xp or 0) / perLevel) + 1
    if lvl > maxLevel then lvl = maxLevel end
    return lvl
end

local function addXP(source, amount, crafts)
    if nexCrafting.Database and not nexCrafting.Database.IsReady() then
        nexCrafting.Database.WaitReady()
    end
    -- A batch craft counts as `crafts` successful crafts for the stats columns.
    crafts = math.max(1, math.floor(tonumber(crafts) or 1))
    local ident = Bridge.GetIdentifier(source)
    MySQL.query.await([[
        INSERT INTO nexdev_crafting_xp (identifier, xp, total_crafts, successful_crafts)
        VALUES (?, ?, ?, ?)
        ON DUPLICATE KEY UPDATE
            xp = xp + VALUES(xp),
            total_crafts = total_crafts + VALUES(total_crafts),
            successful_crafts = successful_crafts + VALUES(successful_crafts)
    ]], { ident, amount, crafts, crafts })

    local data = getPlayerXP(source)
    TriggerClientEvent('nexdev_crafting:client:xpUpdate', source, data.xp, calcLevel(data.xp))
end

local function recordFail(source)
    if nexCrafting.Database and not nexCrafting.Database.IsReady() then
        nexCrafting.Database.WaitReady()
    end
    local ident = Bridge.GetIdentifier(source)
    MySQL.query.await([[
        INSERT INTO nexdev_crafting_xp (identifier, total_crafts, failed_crafts)
        VALUES (?, 1, 1)
        ON DUPLICATE KEY UPDATE
            total_crafts = total_crafts + 1,
            failed_crafts = failed_crafts + 1
    ]], { ident })
end

nexCrafting.GetPlayerXP = getPlayerXP
nexCrafting.GetPlayerLevel = function(source) return calcLevel(getPlayerXP(source).xp) end

-- ============================================================
-- Access checks
-- ============================================================
local function playerHasBenchAccess(source, bench)
    if not bench then return false end
    local accessType = bench.accessType or 'public'
    if accessType == 'public' then return true end

    local player = Bridge.GetPlayer(source)
    if not player then return false end

    if accessType == 'private' then
        return bench.ownerLicense and bench.ownerLicense == player.identifier
    elseif accessType == 'job' then
        for _, j in ipairs(bench.accessData and bench.accessData.jobs or {}) do
            if player.job and player.job.name == j.name and (player.job.grade or 0) >= (j.minGrade or 0) then
                return true
            end
        end
        return false
    elseif accessType == 'gang' then
        for _, g in ipairs(bench.accessData and bench.accessData.gangs or {}) do
            if player.gang and player.gang.name == g.name and (player.gang.grade or 0) >= (g.minGrade or 0) then
                return true
            end
        end
        return false
    elseif accessType == 'group' then
        return Bridge.HasGroup(source, bench.accessData and bench.accessData.groups or {})
    elseif accessType == 'discord' then
        local userRoles = Bridge.GetDiscordRoles(source)
        for _, role in ipairs(bench.accessData and bench.accessData.roles or {}) do
            if nexCrafting.TableContains(userRoles, tostring(role)) then return true end
        end
        return false
    end

    return false
end

nexCrafting.PlayerHasBenchAccess = playerHasBenchAccess

-- ============================================================
-- Batch crafting helpers
-- ============================================================
-- Server-authoritative ceiling on how many of a recipe can be crafted in one
-- batch. The UI also caps its quantity selector to this, but we re-clamp here
-- so a tampered NUI payload can never craft more than allowed.
local function getMaxCraftAmount()
    local n = tonumber(nexCrafting.Config.Get('settings.crafting.maxCraftAmount')) or 10
    return math.max(1, math.floor(n))
end

local function clampCraftAmount(amount)
    amount = math.floor(tonumber(amount) or 1)
    if amount < 1 then amount = 1 end
    local maxAmount = getMaxCraftAmount()
    if amount > maxAmount then amount = maxAmount end
    return amount
end

-- Re-read how many of each ingredient the player holds and push it to the UI,
-- so the expanded recipe view stays accurate after a craft consumes materials.
local function pushBenchInventory(src, bench)
    if not bench then return end
    TriggerClientEvent('nexdev_crafting:client:benchInventory', src,
        nexCrafting.Inventory.BuildIngredientCounts(src, bench.recipes or {}))
end

-- ============================================================
-- All items (cached)
-- ============================================================
local function getAllItemsCached()
    if allItemsCache and (os.time() - allItemsCacheTime) < 60 then
        return allItemsCache
    end
    allItemsCache = nexCrafting.Inventory.GetAllItems() or {}
    allItemsCacheTime = os.time()
    return allItemsCache
end

-- Build a { [itemName] = label } map for every item a bench's recipes touch
-- (results, ingredients and blueprint items), resolved from the active
-- inventory's registered labels. The bench UI uses it to show ox_inventory
-- labels instead of raw item names. Falls back to the raw name when an item
-- isn't registered, so nothing ever renders blank.
local function buildItemLabels(recipes)
    local all = getAllItemsCached()
    local labels = {}
    local function add(item)
        if type(item) == 'string' and item ~= '' and labels[item] == nil then
            local data = all[item]
            labels[item] = (data and data.label) or item
        end
    end
    for _, recipe in ipairs(recipes or {}) do
        add(recipe.name)
        add(recipe.result and recipe.result.item)
        add(recipe.blueprintItem)
        for _, ing in ipairs(recipe.ingredients or {}) do add(ing.item) end
    end
    return labels
end

-- ============================================================
-- Blueprints (learnable recipe unlocks)
-- ============================================================
-- Recipes are keyed by their `name` (stable item identifier) — see the
-- nexdev_crafting_player_blueprints table comment for why we don't use recipe ids.
local function getLearnedRecipes(source)
    local ident = Bridge.GetIdentifier(source)
    local rows = MySQL.query.await(
        'SELECT recipe_key FROM nexdev_crafting_player_blueprints WHERE identifier = ?', { ident }
    ) or {}
    local list = {}
    for _, r in ipairs(rows) do list[#list + 1] = r.recipe_key end
    return list
end

local function playerHasLearned(source, recipeName)
    if not recipeName then return false end
    local ident = Bridge.GetIdentifier(source)
    local row = MySQL.scalar.await(
        'SELECT 1 FROM nexdev_crafting_player_blueprints WHERE identifier = ? AND recipe_key = ? LIMIT 1',
        { ident, recipeName }
    )
    return row ~= nil
end

-- A recipe is craftable only once any blueprint requirement is satisfied.
local function blueprintSatisfied(source, recipe)
    if not recipe or not recipe.requiresBlueprint or not recipe.blueprintItem then return true end
    return playerHasLearned(source, recipe.name)
end

nexCrafting.GetLearnedRecipes = getLearnedRecipes
nexCrafting.PlayerHasLearnedRecipe = playerHasLearned

-- ============================================================
-- Event handlers
-- ============================================================
RegisterNetEvent('nexdev_crafting:server:saveBench', function(benchData)
    local src = source
    if not Bridge.HasPermission(src, nexCrafting.Config.Get('settings.permissions')) then return end
    if type(benchData) ~= 'table' or not benchData.name or benchData.name == '' then return end

    local id = writeBench(benchData)
    loadBenches() -- refresh in-memory (handles new IDs + cascaded recipe flattening)

    if nexCrafting.Inventory.RegisterBenchStash and benches[id] then
        nexCrafting.Inventory.RegisterBenchStash(id, benches[id].name)
    end

    Bridge.Notify(src, { title = 'Crafting', message = 'Bench saved successfully!', type = 'success' })
    TriggerClientEvent('nexdev_crafting:client:benchesUpdated', -1, getBenchesArray())
end)

RegisterNetEvent('nexdev_crafting:server:deleteBench', function(id)
    local src = source
    if not Bridge.HasPermission(src, nexCrafting.Config.Get('settings.permissions')) then return end
    if not id or not benches[id] then return end

    -- CASCADE drops all sub-tables automatically
    MySQL.query.await('DELETE FROM nexdev_crafting_benches WHERE id = ?', { id })
    benches[id] = nil

    Bridge.Notify(src, { title = 'Crafting', message = 'Bench deleted successfully!', type = 'success' })
    TriggerClientEvent('nexdev_crafting:client:benchesUpdated', -1, getBenchesArray())
end)

RegisterNetEvent('nexdev_crafting:server:saveRecipeGroups', function(groups)
    local src = source
    if not Bridge.HasPermission(src, nexCrafting.Config.Get('settings.permissions')) then return end
    if type(groups) ~= 'table' then return end

    local seen = {}
    for _, group in ipairs(groups) do
        if group.name and group.name ~= '' then
            writeRecipeGroup(group)
            seen[group.id] = true
        end
    end

    -- Remove dropped groups
    for id in pairs(recipeGroups) do
        if not seen[id] then
            MySQL.query.await('DELETE FROM nexdev_crafting_recipe_groups WHERE id = ?', { id })
        end
    end

    loadRecipeGroups()
    loadBenches() -- recipes flattened into benches changed
    TriggerClientEvent('nexdev_crafting:client:benchesUpdated', -1, getBenchesArray())
end)

RegisterNetEvent('nexdev_crafting:server:saveSettings', function()
    local src = source
    if not Bridge.HasPermission(src, nexCrafting.Config.Get('settings.permissions')) then return end
    -- Config is hand-edited Lua now (settings/general.lua); nothing is written to disk.
    Bridge.Notify(src, {
        title = 'Settings',
        message = 'Settings live in settings/general.lua — edit that file and restart the resource.',
        type = 'inform'
    })
end)

RegisterNetEvent('nexdev_crafting:server:teleportToBench', function(id)
    local src = source
    if not Bridge.HasPermission(src, nexCrafting.Config.Get('settings.permissions')) then return end
    local bench = benches[id]
    if not bench or not bench.coords then return end
    Bridge.TeleportPlayer(src, bench.coords)
end)

RegisterNetEvent('nexdev_crafting:server:getPlayerInfo', function(playerId)
    local src = source
    if not Bridge.HasPermission(src, nexCrafting.Config.Get('settings.permissions')) then return end
    local target = tonumber(playerId)
    if not target or not GetPlayerName(target) then
        TriggerClientEvent('nexdev_crafting:client:receivePlayerInfo', src, nil)
        return
    end
    local player = Bridge.GetPlayer(target)
    TriggerClientEvent('nexdev_crafting:client:receivePlayerInfo', src, {
        name = player and player.name or GetPlayerName(target),
        license = player and player.identifier or Bridge.GetIdentifier(target),
    })
end)

local function sendCreatorData(src)
    if not src or src == 0 then return end
    if not Bridge.HasPermission(src, nexCrafting.Config.Get('settings.permissions')) then
        Bridge.Notify(src, { title = 'Crafting', message = 'You do not have permission.', type = 'error' })
        return
    end

    TriggerClientEvent('nexdev_crafting:client:openCreator', src, {
        benches = getBenchesArray(),
        benchTypes = nexCrafting.BenchTypes,
        accessTypes = nexCrafting.AccessTypes,
        propModels = nexCrafting.PropModels,
        recipeGroups = getRecipeGroupsArray(),
        locale = Locales[nexCrafting.Language] or {},
        settings = nexCrafting.Config.Get('settings'),
        itemImagePath = nexCrafting.Config.Get('settings.oxInventory.imagePath'),
        itemImageExtension = nexCrafting.Config.Get('settings.oxInventory.imageExtension'),
        allItems = getAllItemsCached(),
    })
end

nexCrafting.SendCreatorData = sendCreatorData

RegisterNetEvent('nexdev_crafting:server:requestCreatorData', function()
    sendCreatorData(source)
end)

RegisterNetEvent('nexdev_crafting:server:requestBenchOpen', function(benchId)
    local src = source
    local bench = benches[benchId]
    if not bench then return end

    if not playerHasBenchAccess(src, bench) then
        Bridge.Notify(src, { title = 'Crafting', message = 'You do not have access to this bench.', type = 'error' })
        return
    end

    local xp = getPlayerXP(src)
    TriggerClientEvent('nexdev_crafting:client:openBench', src, {
        bench = bench,
        playerXP = { xp = xp.xp or 0 },
        playerLevel = calcLevel(xp.xp or 0),
        -- How many of each ingredient the player holds right now, so the UI can
        -- show have/need per material and offer "craft x N up to what you have".
        inventory = nexCrafting.Inventory.BuildIngredientCounts(src, bench.recipes or {}),
        -- Which blueprint-gated recipes this player has already unlocked, and the
        -- ox_inventory display labels for every item this bench references.
        learnedRecipes = getLearnedRecipes(src),
        itemLabels = buildItemLabels(bench.recipes or {}),
        config = {
            oxInventory = nexCrafting.Config.Get('settings.oxInventory'),
            itemImagePath = nexCrafting.Config.Get('settings.oxInventory.imagePath'),
            itemImageExtension = nexCrafting.Config.Get('settings.oxInventory.imageExtension'),
            accentColor = nexCrafting.Config.Get('settings.theme.accentColor'),
            maxCraftAmount = getMaxCraftAmount(),
        },
        locale = Locales[nexCrafting.Language] or {},
    })
end)

RegisterNetEvent('nexdev_crafting:server:craftRecipe', function(benchId, recipeIndex, amount)
    local src = source
    local bench = benches[benchId]
    if not bench then return end
    if not playerHasBenchAccess(src, bench) then return end

    local recipe = bench.recipes and bench.recipes[recipeIndex]
    if not recipe then return end

    amount = clampCraftAmount(amount)

    -- Blueprint gate: a recipe locked behind a blueprint can't be crafted until
    -- the player has learned it (server-authoritative — the UI hides it too).
    if not blueprintSatisfied(src, recipe) then
        Bridge.Notify(src, { title = 'Crafting', message = nexCrafting.L('mustLearnFirst'), type = 'error' })
        return
    end

    local playerLevel = calcLevel(getPlayerXP(src).xp or 0)
    if (recipe.requiredLevel or 1) > playerLevel then
        Bridge.Notify(src, { title = 'Crafting', message = 'Your crafting level is too low.', type = 'error' })
        return
    end

    local hasAll = nexCrafting.Inventory.HasIngredients(src, recipe.ingredients or {}, amount)
    if not hasAll then
        Bridge.Notify(src, { title = 'Crafting', message = 'You are missing required materials.', type = 'error' })
        pushBenchInventory(src, bench)
        return
    end

    if not nexCrafting.Inventory.CanCarryItem(src, recipe.result.item, (recipe.result.amount or 1) * amount) then
        Bridge.Notify(src, { title = 'Crafting', message = 'Not enough space in inventory.', type = 'error' })
        return
    end

    TriggerClientEvent('nexdev_crafting:client:beginCraft', src, {
        benchId = benchId, recipeIndex = recipeIndex, recipe = recipe, amount = amount
    })
end)

RegisterNetEvent('nexdev_crafting:server:completeCraft', function(benchId, recipeIndex, skillCheckPassed, amount)
    local src = source
    local bench = benches[benchId]
    if not bench then return end
    if not playerHasBenchAccess(src, bench) then return end

    local recipe = bench.recipes and bench.recipes[recipeIndex]
    if not recipe then return end

    -- `amount` is appended LAST so the legacy CraftForPlayer export (which calls
    -- this with 3 args) keeps working — amount is nil there and clamps to 1.
    amount = clampCraftAmount(amount)

    -- Re-check the blueprint gate here too: completeCraft is the step that
    -- actually consumes materials and grants the item, so it must never trust
    -- that craftRecipe already ran.
    if not blueprintSatisfied(src, recipe) then return end

    local hasAll = nexCrafting.Inventory.HasIngredients(src, recipe.ingredients or {}, amount)
    if not hasAll then
        pushBenchInventory(src, bench)
        return
    end

    local failureCfg = nexCrafting.Config.Get('settings.crafting.failureSystem') or {}
    local playerLevel = calcLevel(getPlayerXP(src).xp or 0)
    local failChance = recipe.failChance or failureCfg.baseFailChance or 0
    failChance = math.max(0, failChance - (playerLevel - 1) * (failureCfg.failChanceReduction or 0))

    local failed = (failureCfg.enabled and math.random(0, 100) < failChance)
                or (recipe.skillCheck ~= false and skillCheckPassed == false)

    if failed then
        if failureCfg.enabled and failureCfg.loseItemsOnFail then
            nexCrafting.Inventory.ConsumePartial(src, recipe.ingredients, failureCfg.losePercentOnFail or 50, amount)
        end
        recordFail(src)
        TriggerClientEvent('nexdev_crafting:client:craftFinished', src, { success = false, recipe = recipe })
        Bridge.Notify(src, { title = 'Crafting', message = 'Crafting failed!', type = 'error' })
        pushBenchInventory(src, bench)
        return
    end

    nexCrafting.Inventory.ConsumeIngredients(src, recipe.ingredients, amount)
    nexCrafting.Inventory.CreateCraftedItem(src, recipe.result.item, (recipe.result.amount or 1) * amount, recipe)

    local xpCfg = nexCrafting.Config.Get('settings.crafting.xpSystem') or {}
    if xpCfg.enabled then
        addXP(src, (recipe.xpReward or xpCfg.xpPerCraft or 10) * amount, amount)
    end

    TriggerClientEvent('nexdev_crafting:client:craftFinished', src, { success = true, recipe = recipe, amount = amount })
    Bridge.Notify(src, {
        title = 'Crafting',
        message = amount > 1
            and ('Successfully crafted %dx %s!'):format(amount * (recipe.result.amount or 1), recipe.label or recipe.result.item)
            or  ('Successfully crafted %s!'):format(recipe.label or recipe.result.item),
        type = 'success'
    })
    pushBenchInventory(src, bench)
end)

-- Learn a blueprint-gated recipe. The player must be holding the blueprint
-- item; it's consumed (unless the recipe opts out) and the unlock is persisted
-- per-identifier so it survives relog and recipe edits.
local function learnRecipeFor(src, bench, recipe)
    if not recipe or not recipe.requiresBlueprint then return false end
    local blueprintItem = recipe.blueprintItem
    if type(blueprintItem) ~= 'string' or blueprintItem == '' then return false end

    -- Already known — just re-sync the client so the UI unlocks.
    if playerHasLearned(src, recipe.name) then
        TriggerClientEvent('nexdev_crafting:client:recipeLearned', src, { recipeName = recipe.name })
        return true
    end

    if (nexCrafting.Inventory.GetItemCount(src, blueprintItem) or 0) < 1 then
        Bridge.Notify(src, { title = 'Crafting', message = nexCrafting.L('needBlueprintToLearn'), type = 'error' })
        return false
    end

    if recipe.consumeBlueprint ~= false then
        if not nexCrafting.Inventory.RemoveItem(src, blueprintItem, 1) then
            Bridge.Notify(src, { title = 'Crafting', message = nexCrafting.L('needBlueprintToLearn'), type = 'error' })
            return false
        end
    end

    local ident = Bridge.GetIdentifier(src)
    MySQL.query.await(
        'INSERT IGNORE INTO nexdev_crafting_player_blueprints (identifier, recipe_key) VALUES (?, ?)',
        { ident, recipe.name }
    )

    Bridge.Notify(src, {
        title = 'Crafting',
        message = ('%s — %s'):format(nexCrafting.L('recipeLearned'), recipe.label or recipe.name),
        type = 'success',
    })
    TriggerClientEvent('nexdev_crafting:client:recipeLearned', src, { recipeName = recipe.name })
    if bench then pushBenchInventory(src, bench) end
    return true
end

RegisterNetEvent('nexdev_crafting:server:learnRecipe', function(benchId, recipeIndex)
    local src = source
    local bench = benches[benchId]
    if not bench then return end
    if not playerHasBenchAccess(src, bench) then return end

    local recipe = bench.recipes and bench.recipes[recipeIndex]
    if not recipe then return end
    learnRecipeFor(src, bench, recipe)
end)

-- Exposed so a blueprint item (e.g. an ox_inventory usable item) can unlock
-- every recipe it gates without the player standing at a bench.
nexCrafting.LearnBlueprintItem = function(src, blueprintItem)
    if type(blueprintItem) ~= 'string' or blueprintItem == '' then return 0 end
    local learned = 0
    local seen = {}
    for _, group in pairs(recipeGroups) do
        for _, recipe in ipairs(group.recipes or {}) do
            if recipe.requiresBlueprint and recipe.blueprintItem == blueprintItem and not seen[recipe.name] then
                seen[recipe.name] = true
                if not playerHasLearned(src, recipe.name) then
                    local ident = Bridge.GetIdentifier(src)
                    MySQL.query.await(
                        'INSERT IGNORE INTO nexdev_crafting_player_blueprints (identifier, recipe_key) VALUES (?, ?)',
                        { ident, recipe.name }
                    )
                    TriggerClientEvent('nexdev_crafting:client:recipeLearned', src, { recipeName = recipe.name })
                    learned = learned + 1
                end
            end
        end
    end
    return learned
end

RegisterNetEvent('nexdev_crafting:server:requestPlayerXP', function()
    local src = source
    local xp = getPlayerXP(src)
    TriggerClientEvent('nexdev_crafting:client:xpUpdate', src, xp.xp or 0, calcLevel(xp.xp or 0))
end)

RegisterNetEvent('nexdev_crafting:server:requestBenches', function()
    local src = source
    TriggerClientEvent('nexdev_crafting:client:benchesUpdated', src, getBenchesArray())
end)

-- ============================================================
-- Lifecycle
-- ============================================================
AddEventHandler('onResourceStart', function(resourceName)
    if resourceName ~= GetCurrentResourceName() then return end
    -- make sure tables exist / columns are healed before we query them
    if nexCrafting.Database and nexCrafting.Database.EnsureSchema then
        nexCrafting.Database.EnsureSchema()
    end
    Wait(900)
    loadRecipeGroups()
    loadBenches()

    if nexCrafting.Inventory.RegisterBenchStash then
        for id, bench in pairs(benches) do
            nexCrafting.Inventory.RegisterBenchStash(id, bench.name or 'Bench')
        end
    end

    Wait(200)
    TriggerClientEvent('nexdev_crafting:client:benchesUpdated', -1, getBenchesArray())
end)

exports('GetBenches', getBenchesArray)
exports('GetRecipeGroups', getRecipeGroupsArray)
exports('GetBench', function(id) return benches[id] end)
