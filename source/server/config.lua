--[[
    nex-Crafting | Server Config Manager (Lua-backed)
    Loads nexCrafting.Defaults from settings/general.lua and exposes
    Config.Get(path) / Config.Save(patch). UI saves rewrite the file
    so changes survive restart.
]]

nexCrafting.Config = nexCrafting.Config or {}

local activeConfig = nexCrafting.DeepCopy(nexCrafting.Defaults or {})
local CONFIG_PATH = 'settings/general.lua'

-- ============================================================
-- Lua serializer (table → Lua source code)
-- Keeps stable ordering and indentation so diffs stay sane.
-- ============================================================
local serializeValue

local function isIdentifier(key)
    return type(key) == 'string' and key:match('^[%a_][%w_]*$') ~= nil
end

local function isArrayTable(tbl)
    local count = 0
    for _ in pairs(tbl) do count = count + 1 end
    if count == 0 then return false end
    for i = 1, count do
        if tbl[i] == nil then return false end
    end
    return true
end

local function sortedStringKeys(tbl)
    local keys = {}
    for k in pairs(tbl) do keys[#keys + 1] = k end
    table.sort(keys, function(a, b) return tostring(a) < tostring(b) end)
    return keys
end

serializeValue = function(value, indent)
    indent = indent or 0
    local pad = string.rep('    ', indent)
    local pad2 = string.rep('    ', indent + 1)

    local t = type(value)
    if t == 'string' then
        return ('%q'):format(value)
    elseif t == 'number' then
        if value ~= value then return '0/0' end -- NaN
        if value == math.floor(value) and math.abs(value) < 1e15 then
            return tostring(math.floor(value))
        end
        return tostring(value)
    elseif t == 'boolean' then
        return tostring(value)
    elseif t == 'nil' then
        return 'nil'
    elseif t == 'table' then
        if next(value) == nil then return '{}' end

        if isArrayTable(value) then
            local parts = {}
            for _, v in ipairs(value) do parts[#parts + 1] = serializeValue(v, indent + 1) end
            return '{ ' .. table.concat(parts, ', ') .. ' }'
        end

        local lines = {}
        for _, k in ipairs(sortedStringKeys(value)) do
            local v = value[k]
            local keyStr = isIdentifier(k) and k or ('[' .. ('%q'):format(tostring(k)) .. ']')
            lines[#lines + 1] = pad2 .. keyStr .. ' = ' .. serializeValue(v, indent + 1)
        end
        return '{\n' .. table.concat(lines, ',\n') .. ',\n' .. pad .. '}'
    end
    return 'nil'
end

local function buildFileSource(cfg)
    return ([[--[[
    nex-Crafting | Static Config
    Edited via the creator UI Settings tab or by hand.
    Run /craftpanel (alias /crp) → Settings to update from in-game.
]%s

nexCrafting = nexCrafting or {}

nexCrafting.Defaults = %s
]]):format(']]', serializeValue(cfg, 0))
end

-- ============================================================
-- Deep merge (for layering UI patches over defaults)
-- ============================================================
local function deepMerge(target, source)
    if type(source) ~= 'table' then return target end
    for k, v in pairs(source) do
        if type(v) == 'table' and type(target[k]) == 'table' and not (v[1] ~= nil or next(v) == nil) then
            -- nested object → recurse; arrays/empty tables → replace whole
            local isSourceArray = v[1] ~= nil
            if isSourceArray then
                target[k] = nexCrafting.DeepCopy(v)
            else
                deepMerge(target[k], v)
            end
        else
            target[k] = (type(v) == 'table') and nexCrafting.DeepCopy(v) or v
        end
    end
    return target
end

-- ============================================================
-- Public API
-- ============================================================
function nexCrafting.Config.Reload()
    activeConfig = nexCrafting.DeepCopy(nexCrafting.Defaults or {})
end

function nexCrafting.Config.Get(path)
    if not path then return activeConfig end
    local current = activeConfig
    for key in string.gmatch(path, '[^.]+') do
        if type(current) ~= 'table' then return nil end
        current = current[key]
    end
    return current
end

function nexCrafting.Config.Save(newSettings)
    if type(newSettings) ~= 'table' then return false end

    deepMerge(activeConfig.settings, newSettings)

    local source = buildFileSource(activeConfig)
    return SaveResourceFile(GetCurrentResourceName(), CONFIG_PATH, source, -1) == 1
end

function nexCrafting.Config.SaveAll()
    local source = buildFileSource(activeConfig)
    return SaveResourceFile(GetCurrentResourceName(), CONFIG_PATH, source, -1) == 1
end

-- ============================================================
-- Lifecycle
-- ============================================================
RegisterNetEvent('nex-crafting:server:requestConfig', function()
    local src = source
    TriggerClientEvent('nex-crafting:client:receiveConfig', src, activeConfig)
end)

AddEventHandler('onResourceStart', function(resourceName)
    if resourceName ~= GetCurrentResourceName() then return end
    -- Defaults are already loaded by config/settings.lua via shared_scripts;
    -- this just re-clones into activeConfig in case of hot-reload.
    nexCrafting.Config.Reload()
end)
