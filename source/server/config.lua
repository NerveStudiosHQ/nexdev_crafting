--[[
    nexdev_crafting | Config Accessor (Lua-backed, hand-edited)

    The config IS a plain Lua table: nexCrafting.ConfigData in settings/general.lua.
    Edit that file by hand and restart the resource to apply changes.

    Nothing here clones "defaults", merges patches, or rewrites files. The Lua
    table is the single source of truth. SQL is used ONLY for benches, recipes
    and XP — never for config.
]]

nexCrafting.Config = nexCrafting.Config or {}

-- Read a dotted path out of the config table, e.g. Config.Get('settings.permissions').
-- Returns the whole config table when called with no path.
function nexCrafting.Config.Get(path)
    local root = nexCrafting.ConfigData or {}
    if not path then return root end

    local current = root
    for key in string.gmatch(path, '[^.]+') do
        if type(current) ~= 'table' then return nil end
        current = current[key]
    end
    return current
end

-- Push the current config down to a requesting client.
RegisterNetEvent('nexdev_crafting:server:requestConfig', function()
    local src = source
    TriggerClientEvent('nexdev_crafting:client:receiveConfig', src, nexCrafting.ConfigData or {})
end)
