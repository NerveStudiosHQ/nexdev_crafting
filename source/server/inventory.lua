--[[
    nex-Crafting | Server Inventory (internal helpers)
    Higher-level helpers that build on the atomic operations in editable/sv_inventory.lua.
]]

function nexCrafting.Inventory.HasIngredients(source, ingredients)
    if type(ingredients) ~= 'table' then return false, {} end
    local missing = {}
    for _, ing in ipairs(ingredients) do
        local need = tonumber(ing.amount) or 1
        local have = nexCrafting.Inventory.GetItemCount(source, ing.item) or 0
        if have < need then
            missing[#missing + 1] = { item = ing.item, need = need, have = have }
        end
    end
    return #missing == 0, missing
end

function nexCrafting.Inventory.ConsumeIngredients(source, ingredients)
    for _, ing in ipairs(ingredients or {}) do
        local ok = nexCrafting.Inventory.RemoveItem(source, ing.item, tonumber(ing.amount) or 1)
        if not ok then return false end
    end
    return true
end

function nexCrafting.Inventory.ConsumePartial(source, ingredients, percent)
    percent = math.max(0, math.min(100, percent or 50))
    for _, ing in ipairs(ingredients or {}) do
        local total = tonumber(ing.amount) or 1
        local toLose = math.max(1, math.floor((total * percent) / 100))
        nexCrafting.Inventory.RemoveItem(source, ing.item, toLose)
    end
    return true
end
