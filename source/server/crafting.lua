--[[
    nexdev_crafting | Server Crafting (helpers)
    Crafting flow lives in sv_main.lua's event handlers; this file exposes
    re-usable helpers and a programmatic crafting export for other resources.
]]

local function craftFor(source, benchId, recipeIndex, skillCheckPassed, amount)
    amount = amount or 1
    TriggerEvent('nexdev_crafting:server:craftRecipe', benchId, recipeIndex, amount)
    if skillCheckPassed ~= nil then
        TriggerEvent('nexdev_crafting:server:completeCraft', benchId, recipeIndex, skillCheckPassed, amount)
    end
end

exports('CraftForPlayer', craftFor)
exports('HasBenchAccess', function(source, benchId)
    local bench = nexCrafting.GetBench(benchId)
    return nexCrafting.PlayerHasBenchAccess(source, bench)
end)

-- ============================================================
-- Blueprint exports
-- ============================================================
-- Has this player already unlocked the recipe with the given name (item id)?
exports('HasLearnedRecipe', function(source, recipeName)
    return nexCrafting.PlayerHasLearnedRecipe and nexCrafting.PlayerHasLearnedRecipe(source, recipeName) or false
end)

-- List of recipe names (item ids) this player has learned via blueprints.
exports('GetLearnedRecipes', function(source)
    return nexCrafting.GetLearnedRecipes and nexCrafting.GetLearnedRecipes(source) or {}
end)

-- Unlock every recipe gated behind `blueprintItem` for this player. Returns the
-- number of newly-learned recipes. Wire this to an ox_inventory usable item to
-- let players "use" a blueprint from their inventory:
--   ox_inventory item data → server.export = 'nexdev_crafting.UseBlueprintItem'
-- or call it directly from your own item-use handler.
exports('LearnBlueprintItem', function(source, blueprintItem)
    return nexCrafting.LearnBlueprintItem and nexCrafting.LearnBlueprintItem(source, blueprintItem) or 0
end)

-- Optional: make a blueprint a *usable* ox_inventory item. ox_inventory calls a
-- server-side usable item as (event, item, inventory, slot, data); the item's own
-- name is treated as the blueprint key. Wire it up in ox_inventory/data/items.lua:
--   ['blueprint_lockpick'] = {
--       label = 'Lockpick Blueprint', weight = 50, consume = 1,
--       server = { export = 'nexdev_crafting.UseBlueprintItem' },
--   }
-- Returning false cancels the use so ox keeps the item; otherwise ox consumes it
-- per the item's `consume` value — i.e. the blueprint is spent only when it
-- actually unlocked something new.
exports('UseBlueprintItem', function(event, item, inventory)
    if event ~= 'usingItem' then return end
    local src = inventory and inventory.id
    if not src or not item or not item.name then return end
    local learned = nexCrafting.LearnBlueprintItem and nexCrafting.LearnBlueprintItem(src, item.name) or 0
    if learned == 0 then
        nexCrafting.Bridge.Notify(src, { title = 'Crafting', message = 'There is nothing to learn from this blueprint.', type = 'inform' })
        return false -- nothing new learned → don't consume the blueprint
    end
    -- learned ≥ 1 → return nothing so ox_inventory consumes it per its item def
end)
