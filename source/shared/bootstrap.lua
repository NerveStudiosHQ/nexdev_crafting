--[[
    nex-Crafting | Shared Main
    Framework auto-detection bridge + shared helpers.
    Supports: qbx_core (QBox), qb-core (QBCore), es_extended (ESX).
]]

nexCrafting = nexCrafting or {}
nexCrafting.Functions = nexCrafting.Functions or {}
nexCrafting.Inventory = nexCrafting.Inventory or {}
nexCrafting.Bridge = nexCrafting.Bridge or {}

function nexCrafting.TableLength(tbl)
    if type(tbl) ~= 'table' then return 0 end
    local count = 0
    for _ in pairs(tbl) do count = count + 1 end
    return count
end

function nexCrafting.TableContains(tbl, value)
    if type(tbl) ~= 'table' then return false end
    for _, v in pairs(tbl) do
        if v == value then return true end
    end
    return false
end

function nexCrafting.DeepCopy(orig)
    if type(orig) ~= 'table' then return orig end
    local copy = {}
    for k, v in pairs(orig) do copy[k] = nexCrafting.DeepCopy(v) end
    return copy
end

-- Translate a locale key against the active language (nexCrafting.Language),
-- falling back to English and finally the raw key. Trailing args are passed
-- through string.format, so callers can do nexCrafting.L('useBench', name).
-- Works on client and server — the Locales table is loaded as a shared_script.
function nexCrafting.L(key, ...)
    local lang = nexCrafting.Language or 'en'
    local tbl = (Locales and (Locales[lang] or Locales['en'])) or {}
    local str = tbl[key]
    if str == nil and Locales and Locales['en'] then str = Locales['en'][key] end
    if str == nil then str = key end
    if select('#', ...) > 0 then
        local ok, formatted = pcall(string.format, str, ...)
        if ok then return formatted end
    end
    return str
end

local detectedFramework = nil

function nexCrafting.Bridge.GetFramework()
    if detectedFramework then return detectedFramework end

    if GetResourceState('qbx_core') == 'started' then
        detectedFramework = 'qbox'
    elseif GetResourceState('qb-core') == 'started' then
        detectedFramework = 'qb'
    elseif GetResourceState('es_extended') == 'started' then
        detectedFramework = 'esx'
    else
        detectedFramework = 'standalone'
    end

    return detectedFramework
end

function nexCrafting.Bridge.GetCore()
    local fw = nexCrafting.Bridge.GetFramework()
    if fw == 'qbox' then
        return exports.qbx_core
    elseif fw == 'qb' then
        return exports['qb-core']:GetCoreObject()
    elseif fw == 'esx' then
        return exports.es_extended:getSharedObject()
    end
    return nil
end

CreateThread(function()
    Wait(100)
    local fw = nexCrafting.Bridge.GetFramework()
    print(('^2[nex-Crafting]^7 Framework detected: ^3%s^7'):format(fw))
end)
