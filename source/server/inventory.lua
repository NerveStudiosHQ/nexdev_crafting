--[[
    nexdev_crafting | Server Inventory (internal helpers)
    Higher-level helpers that build on the atomic operations in editable/sv_inventory.lua.
]]

-- `multiplier` lets one call cover a whole batch craft (craft x N at once).
-- It defaults to 1 so every existing caller behaves exactly as before.
function nexCrafting.Inventory.HasIngredients(source, ingredients, multiplier)
    if type(ingredients) ~= 'table' then return false, {} end
    multiplier = math.max(1, math.floor(tonumber(multiplier) or 1))
    local missing = {}
    for _, ing in ipairs(ingredients) do
        local need = (tonumber(ing.amount) or 1) * multiplier
        local have = nexCrafting.Inventory.GetItemCount(source, ing.item) or 0
        if have < need then
            missing[#missing + 1] = { item = ing.item, need = need, have = have }
        end
    end
    return #missing == 0, missing
end

function nexCrafting.Inventory.ConsumeIngredients(source, ingredients, multiplier)
    multiplier = math.max(1, math.floor(tonumber(multiplier) or 1))
    for _, ing in ipairs(ingredients or {}) do
        local ok = nexCrafting.Inventory.RemoveItem(source, ing.item, (tonumber(ing.amount) or 1) * multiplier)
        if not ok then return false end
    end
    return true
end

function nexCrafting.Inventory.ConsumePartial(source, ingredients, percent, multiplier)
    percent = math.max(0, math.min(100, percent or 50))
    multiplier = math.max(1, math.floor(tonumber(multiplier) or 1))
    for _, ing in ipairs(ingredients or {}) do
        local total = (tonumber(ing.amount) or 1) * multiplier
        local toLose = math.max(1, math.floor((total * percent) / 100))
        nexCrafting.Inventory.RemoveItem(source, ing.item, toLose)
    end
    return true
end

-- Build a { [itemName] = count } map of how many of every ingredient used by
-- the given recipes the player currently holds. The bench UI uses this to show
-- have/need per material and to cap the "craft x N" selector. Blueprint items
-- are included too, so the UI knows whether the player can learn a locked recipe.
function nexCrafting.Inventory.BuildIngredientCounts(source, recipes)
    local counts = {}
    local function add(item)
        if type(item) == 'string' and item ~= '' and counts[item] == nil then
            counts[item] = nexCrafting.Inventory.GetItemCount(source, item) or 0
        end
    end
    for _, recipe in ipairs(recipes or {}) do
        for _, ing in ipairs(recipe.ingredients or {}) do add(ing.item) end
        if recipe.requiresBlueprint then add(recipe.blueprintItem) end
    end
    return counts
end
