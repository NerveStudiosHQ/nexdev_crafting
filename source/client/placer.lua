--[[
    nex-Crafting | Client Prop Placer
    Primary: object_gizmo (https://github.com/Manason/object_gizmo or compatible forks).
    Fallback: keyboard nudge mode if object_gizmo isn't installed/started.
]]

local placerActive = false
local placerEntity = nil

local function loadModel(hash)
    RequestModel(hash)
    local tries = 0
    while not HasModelLoaded(hash) and tries < 50 do Wait(50); tries = tries + 1 end
    return HasModelLoaded(hash)
end

local function destroyPlacer()
    if placerEntity and DoesEntityExist(placerEntity) then DeleteEntity(placerEntity) end
    placerEntity = nil
    placerActive = false
end

local function completePlacer(success, coords, heading)
    SendNUIMessage({
        action = 'propPlacerComplete',
        success = success,
        coords = coords and {
            x = coords.x + 0.0,
            y = coords.y + 0.0,
            z = coords.z + 0.0,
            heading = (heading or 0.0) + 0.0
        } or nil,
    })
    SetNuiFocus(true, true)
    destroyPlacer()
end

local function spawnGhost(propHash, startCoords, startHeading, opts)
    opts = opts or {}
    placerEntity = CreateObject(propHash, startCoords.x + 0.0, startCoords.y + 0.0, startCoords.z + 0.0, false, false, false)
    SetEntityHeading(placerEntity, startHeading or 0.0)
    SetEntityAsMissionEntity(placerEntity, true, true)
    if opts.ghost then
        SetEntityCollision(placerEntity, false, false)
        SetEntityAlpha(placerEntity, 200, false)
    end
    return placerEntity
end

-- ============================================================
-- object_gizmo path (primary)
-- ============================================================
local function startGizmoMode(propHash, startCoords, startHeading)
    if GetResourceState('object_gizmo') ~= 'started' then return false end
    if not exports.object_gizmo then return false end

    SetNuiFocus(false, false)
    SendNUIMessage({ action = 'hidePropPlacer' })

    -- IMPORTANT: gizmo controls the entity directly. Leave collision ON and
    -- alpha at 255 so the gizmo's raycasts hit a real object. Don't freeze.
    local entity = spawnGhost(propHash, startCoords, startHeading, { ghost = false })
    FreezeEntityPosition(entity, false)

    placerActive = true

    local ok, ret = pcall(function() return exports.object_gizmo:useGizmo(entity) end)
    if not ok then
        ok, ret = pcall(function() return exports.object_gizmo:UseGizmo(entity) end)
    end

    -- Whether or not useGizmo returned a value we can interpret as
    -- "accepted", treat ANY successful return as acceptance — the player can
    -- always edit the values manually in the modal afterwards. If the export
    -- truly failed (entity gone, etc.) we treat it as a cancel.
    if not ok or not DoesEntityExist(entity) then
        completePlacer(false)
        return true
    end

    -- Explicit cancel signals
    if ret == false then
        completePlacer(false)
        return true
    end
    if type(ret) == 'table' and (ret.cancelled or ret.canceled or ret.accepted == false or ret.success == false) then
        completePlacer(false)
        return true
    end

    -- Some forks return position/rotation directly; prefer the entity's
    -- live transform if available (the gizmo updates the entity in place).
    local finalCoords = GetEntityCoords(entity)
    local finalHeading = GetEntityHeading(entity)

    if type(ret) == 'table' and ret.position then
        local p = ret.position
        finalCoords = vector3(p.x or p[1] or finalCoords.x, p.y or p[2] or finalCoords.y, p.z or p[3] or finalCoords.z)
    end
    if type(ret) == 'table' and ret.rotation then
        local r = ret.rotation
        finalHeading = r.z or r[3] or finalHeading
    end

    completePlacer(true, vector3(finalCoords.x, finalCoords.y, finalCoords.z), finalHeading)
    return true
end

-- ============================================================
-- Keyboard fallback (if object_gizmo is not available)
-- ============================================================
local function startFallbackMode(propHash, startCoords, startHeading)
    SetNuiFocus(false, false)
    SendNUIMessage({ action = 'hidePropPlacer' })

    local entity = spawnGhost(propHash, startCoords, startHeading, { ghost = true })
    FreezeEntityPosition(entity, true)

    placerActive = true

    CreateThread(function()
        local x, y, z = startCoords.x + 0.0, startCoords.y + 0.0, startCoords.z + 0.0
        local heading = startHeading or 0.0
        while placerActive do
            if IsControlPressed(0, 32) then y = y + 0.05 end -- W
            if IsControlPressed(0, 33) then y = y - 0.05 end -- S
            if IsControlPressed(0, 34) then x = x - 0.05 end -- A
            if IsControlPressed(0, 35) then x = x + 0.05 end -- D
            if IsControlPressed(0, 44) then z = z + 0.05 end -- Q
            if IsControlPressed(0, 38) then z = z - 0.05 end -- E
            if IsControlPressed(0, 174) then heading = (heading - 1.0) % 360.0 end -- Left
            if IsControlPressed(0, 175) then heading = (heading + 1.0) % 360.0 end -- Right

            SetEntityCoords(entity, x, y, z, false, false, false, true)
            SetEntityHeading(entity, heading)

            BeginTextCommandDisplayHelp('STRING')
            AddTextComponentSubstringPlayerName('WASD: Move ~n~ Q/E: Up/Down ~n~ Arrows: Rotate ~n~ ENTER: Confirm ~n~ BACKSPACE: Cancel')
            EndTextCommandDisplayHelp(0, false, true, -1)

            if IsControlJustReleased(0, 191) then
                completePlacer(true, vector3(x, y, z), heading)
                return
            elseif IsControlJustReleased(0, 194) then
                completePlacer(false)
                return
            end

            Wait(0)
        end
    end)
end

RegisterNetEvent('nex-crafting:client:startPropPlacer', function(data)
    if placerActive then return end
    data = data or {}

    local propModelKey = data.model or 'workbench'
    local propModels = nexCrafting.GetConfig('propModels') or {}
    local modelData = propModels[propModelKey]
    if not modelData or not modelData.model then
        completePlacer(false)
        return
    end

    local hash = joaat(modelData.model)
    if not loadModel(hash) then
        completePlacer(false)
        return
    end

    local ped = PlayerPedId()
    local origin = data.coords and vector3(data.coords.x + 0.0, data.coords.y + 0.0, data.coords.z + 0.0)
        or GetEntityCoords(ped)
    local heading = data.heading or GetEntityHeading(ped)

    if not startGizmoMode(hash, origin, heading) then
        startFallbackMode(hash, origin, heading)
    end
end)

AddEventHandler('onResourceStop', function(resource)
    if resource == GetCurrentResourceName() then destroyPlacer() end
end)
