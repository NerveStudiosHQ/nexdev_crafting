--[[
    nexdev_crafting | Client Bridge
    Unified client-side framework access.
]]

local Bridge = nexCrafting.Bridge

function Bridge.GetPlayerData()
    local _, fw = Bridge.GetFramework(), Bridge.GetFramework()
    local core = Bridge.GetCore()
    if not core then return {} end

    if fw == 'qbox' then
        return core:GetPlayerData()
    elseif fw == 'qb' then
        return core.Functions.GetPlayerData()
    elseif fw == 'esx' then
        return core.GetPlayerData and core.GetPlayerData() or {}
    end
    return {}
end

function Bridge.Notify(data)
    if type(data) == 'string' then data = { message = data, type = 'inform' } end
    if lib and lib.notify then
        lib.notify({
            title = data.title or 'Crafting',
            description = data.message or data.description,
            type = data.type or 'inform',
            duration = data.duration or 4000,
        })
    else
        local message = ((data.title and (data.title .. ' - ')) or '') .. (data.message or data.description or '')
        BeginTextCommandThefeedPost('STRING')
        AddTextComponentSubstringPlayerName(message)
        EndTextCommandThefeedPostTicker(false, true)
    end
end

RegisterNetEvent('nexdev_crafting:client:notify', function(data)
    Bridge.Notify(data)
end)
