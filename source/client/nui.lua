--[[
    nexdev_crafting | Client NUI Bridge
    Translates fetch() calls from the React UI into Lua/server events.
]]

local activeBenchId = nil
nexCrafting.SetActiveBench = function(id) activeBenchId = id end
nexCrafting.GetActiveBench = function() return activeBenchId end

local function cb(setCb, payload)
    if type(setCb) == 'function' then setCb(payload or { ok = true }) end
end

RegisterNUICallback('uiReady', function(_, setCb)
    cb(setCb)
end)

RegisterNUICallback('closeCreator', function(_, setCb)
    SetNuiFocus(false, false)
    TriggerEvent('nexdev_crafting:client:_setCreatorState', false)
    cb(setCb)
end)

RegisterNUICallback('closeBench', function(_, setCb)
    SetNuiFocus(false, false)
    TriggerEvent('nexdev_crafting:client:_setBenchState', false)
    activeBenchId = nil
    cb(setCb)
end)

RegisterNUICallback('saveBench', function(data, setCb)
    TriggerServerEvent('nexdev_crafting:server:saveBench', data)
    cb(setCb)
end)

RegisterNUICallback('deleteBench', function(data, setCb)
    TriggerServerEvent('nexdev_crafting:server:deleteBench', data.id)
    cb(setCb)
end)

RegisterNUICallback('saveRecipeGroups', function(data, setCb)
    TriggerServerEvent('nexdev_crafting:server:saveRecipeGroups', data.groups)
    cb(setCb)
end)

RegisterNUICallback('saveSettings', function(data, setCb)
    TriggerServerEvent('nexdev_crafting:server:saveSettings', data)
    cb(setCb)
end)

RegisterNUICallback('teleportToBench', function(data, setCb)
    TriggerServerEvent('nexdev_crafting:server:teleportToBench', data.id)
    cb(setCb)
end)

RegisterNUICallback('getCurrentCoords', function(_, setCb)
    local ped = PlayerPedId()
    local coords = GetEntityCoords(ped)
    local heading = GetEntityHeading(ped)

    -- GetEntityCoords on a ped returns the pelvis/root position (~1m above
    -- the ground). Probe straight down for the actual ground Z so props
    -- placed via "Use Current Location" sit flush, not floating.
    local found, groundZ = GetGroundZFor_3dCoord(coords.x + 0.0, coords.y + 0.0, coords.z + 1.0, false)
    local finalZ = coords.z
    if found then
        finalZ = groundZ
    else
        -- Fallback: most player peds stand about 1.0 above their model origin.
        finalZ = coords.z - 1.0
    end

    setCb({ x = coords.x + 0.0, y = coords.y + 0.0, z = finalZ + 0.0, heading = heading + 0.0 })
end)

RegisterNUICallback('getPlayerInfo', function(data, setCb)
    TriggerServerEvent('nexdev_crafting:server:getPlayerInfo', data.playerId)
    cb(setCb)
end)

RegisterNUICallback('craftItem', function(data, setCb)
    if not activeBenchId then return cb(setCb) end
    TriggerServerEvent('nexdev_crafting:server:craftRecipe', activeBenchId, data.recipeIndex, data.amount or 1)
    cb(setCb)
end)

RegisterNUICallback('learnRecipe', function(data, setCb)
    if not activeBenchId then return cb(setCb) end
    TriggerServerEvent('nexdev_crafting:server:learnRecipe', activeBenchId, data.recipeIndex)
    cb(setCb)
end)

RegisterNUICallback('selectRecipe', function(_, setCb)
    cb(setCb)
end)

RegisterNUICallback('selectItem', function(_, setCb)
    cb(setCb)
end)

RegisterNUICallback('notify', function(data, setCb)
    nexCrafting.Bridge.Notify(data)
    cb(setCb)
end)

RegisterNUICallback('startPropPlacer', function(data, setCb)
    TriggerEvent('nexdev_crafting:client:startPropPlacer', data)
    cb(setCb)
end)
