--[[
    nexdev_crafting | Custom Inventory Adapter
    ==================================================
    Standalone adapter for any inventory resource.
    Set settings.inventory.mode = 'custom' in settings/general.lua.

    Setup flow:
      1) Set Adapter.resourceName
      2) Set Adapter.exports.<operation> names
      3) Adjust Adapter.args.<operation> only if your export signature differs
]]

nexCrafting = nexCrafting or {}
nexCrafting.CustomInventory = nexCrafting.CustomInventory or {}

local Adapter = {
    -- Inventory resource to call exports on.
    resourceName = 'REPLACEME',

    -- Map each operation to your inventory export name.
    -- Set to nil to disable that operation.
    exports = {
        getItemCount = nil,
        canCarryItem = nil,
        addItem = nil,
        removeItem = nil,
        getItems = nil,
        getSlot = nil,
        getItemData = nil,
        setMetadata = nil,
        getDamagedItems = nil,
        repairItem = nil,
        getAllItems = nil,
        registerBenchStash = nil,
        openBenchStash = nil,
    },

    -- Adjust argument order/signature to match your exports.
    args = {
        getItemCount = function(source, itemName)
            return source, itemName
        end,
        canCarryItem = function(source, itemName, amount)
            return source, itemName, amount
        end,
        addItem = function(source, itemName, amount, metadata)
            return source, itemName, amount, metadata
        end,
        removeItem = function(source, itemName, amount, metadata, slot)
            return source, itemName, amount, metadata, slot
        end,
        getItems = function(source)
            return source
        end,
        getSlot = function(source, slot)
            return source, slot
        end,
        getItemData = function(itemName)
            return itemName
        end,
        setMetadata = function(source, slot, metadata)
            return source, slot, metadata
        end,
        getDamagedItems = function(source, threshold)
            return source, threshold
        end,
        repairItem = function(source, slot, restoreAmount)
            return source, slot, restoreAmount
        end,
        getAllItems = function()
            return
        end,
        registerBenchStash = function(benchId, benchName)
            return benchId, benchName
        end,
        openBenchStash = function(source, benchId)
            return source, benchId
        end,
    }
}

local function callExport(operation, ...)
    local exportName = Adapter.exports[operation]
    if not exportName or exportName == '' then return nil end
    local resource = Adapter.resourceName
    if not resource or resource == '' then return nil end

    local argBuilder = Adapter.args[operation]
    local a, b, c, d, e, f = ...
    local p1, p2, p3, p4, p5, p6 = a, b, c, d, e, f
    if type(argBuilder) == 'function' then
        p1, p2, p3, p4, p5, p6 = argBuilder(a, b, c, d, e, f)
    end

    local ok, result1, result2 = pcall(function()
        return exports[resource][exportName](p1, p2, p3, p4, p5, p6)
    end)
    if not ok then return nil end
    return result1, result2
end

function nexCrafting.CustomInventory.IsReady()
    local resource = Adapter.resourceName
    return type(resource) == 'string' and resource ~= '' and GetResourceState(resource) == 'started'
end

function nexCrafting.CustomInventory.GetProvider()
    if not nexCrafting.CustomInventory.IsReady() then return nil end
    return exports[Adapter.resourceName]
end

function nexCrafting.CustomInventory.GetItemCount(source, itemName)
    local count = callExport('getItemCount', source, itemName)
    return tonumber(count) or 0
end

function nexCrafting.CustomInventory.CanCarryItem(source, itemName, amount)
    amount = amount or 1
    return callExport('canCarryItem', source, itemName, amount) and true or false
end

function nexCrafting.CustomInventory.AddItem(source, itemName, amount, metadata)
    amount = amount or 1
    return callExport('addItem', source, itemName, amount, metadata) and true or false
end

function nexCrafting.CustomInventory.RemoveItem(source, itemName, amount, metadata, slot)
    amount = amount or 1
    return callExport('removeItem', source, itemName, amount, metadata, slot) and true or false
end

function nexCrafting.CustomInventory.GetItems(source)
    return callExport('getItems', source) or {}
end

function nexCrafting.CustomInventory.GetSlot(source, slot)
    return callExport('getSlot', source, slot)
end

function nexCrafting.CustomInventory.GetItemData(itemName)
    return callExport('getItemData', itemName)
end

function nexCrafting.CustomInventory.SetMetadata(source, slot, metadata)
    return callExport('setMetadata', source, slot, metadata) and true or false
end

function nexCrafting.CustomInventory.GetDamagedItems(source, threshold)
    threshold = threshold or 100
    return callExport('getDamagedItems', source, threshold) or {}
end

function nexCrafting.CustomInventory.RepairItem(source, slot, restoreAmount)
    restoreAmount = restoreAmount or 100
    local success, newDurability = callExport('repairItem', source, slot, restoreAmount)
    return success and true or false, tonumber(newDurability) or 0
end

function nexCrafting.CustomInventory.GetAllItems()
    return callExport('getAllItems') or {}
end

function nexCrafting.CustomInventory.RegisterBenchStash(benchId, benchName)
    callExport('registerBenchStash', benchId, benchName)
end

function nexCrafting.CustomInventory.OpenBenchStash(source, benchId)
    return callExport('openBenchStash', source, benchId) and true or false
end
