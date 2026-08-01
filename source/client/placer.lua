--[[
    nexdev_crafting | Client Prop Placer (self-contained — no object_gizmo)

    Aim-to-place: the ghost prop follows where your camera is looking (raycast to
    the world). Rotate with the mouse wheel, fine-tune with the arrow keys, press
    [G] to lock it in place so you can walk around and inspect it, then confirm.

    This deliberately uses ZERO cursor-mode / external-gizmo state — the only NUI
    focus changes are: release on start, restore on finish. Nothing to get stuck.
]]

local placerActive = false
local placerEntity = nil
-- The live bench whose real prop we hid for the duration of an edit, so we can
-- restore it whether the placement is confirmed or cancelled.
local hiddenBenchId = nil

local function loadModel(hash)
    -- pcall: lib.requestModel errors on an invalid model or timeout; we want a
    -- false return so the placer can bail out cleanly instead of breaking.
    local ok = pcall(lib.requestModel, hash, 10000)
    return ok
end

-- A ground-snapped spot a couple metres in front of the player, so a fresh
-- bench spawns standing on the floor next to you instead of clipping inside you.
local function spotInFrontOfPlayer(ped, distance)
    distance = distance or 2.0
    local coords = GetEntityCoords(ped)
    local heading = GetEntityHeading(ped)
    local rad = math.rad(heading)
    local fx = coords.x - math.sin(rad) * distance
    local fy = coords.y + math.cos(rad) * distance
    local found, groundZ = GetGroundZFor_3dCoord(fx + 0.0, fy + 0.0, coords.z + 1.0, false)
    local z = found and groundZ or (coords.z - 1.0)
    return vector3(fx, fy, z), heading
end

local function rotationToDirection(rot)
    local z = math.rad(rot.z)
    local x = math.rad(rot.x)
    local num = math.abs(math.cos(x))
    return vector3(-math.sin(z) * num, math.cos(z) * num, math.sin(x))
end

-- Where the gameplay camera is pointing in the world (ground / props / vehicles).
-- Returns nil when nothing was hit so the caller can fall back gracefully.
local function cameraTargetCoords(ignoreEntity, maxDist)
    local camPos = GetGameplayCamCoord()
    local dir = rotationToDirection(GetGameplayCamRot(2))
    local dest = vector3(camPos.x + dir.x * maxDist, camPos.y + dir.y * maxDist, camPos.z + dir.z * maxDist)
    -- flags 1 (world) + 2 (vehicles) + 16 (objects); peds are excluded so the ray
    -- never lands on the player, and we ignore the ghost prop itself.
    local ray = StartExpensiveSynchronousShapeTestLosProbe(
        camPos.x, camPos.y, camPos.z, dest.x, dest.y, dest.z, 19, ignoreEntity, 4)
    local _, hit, endCoords = GetShapeTestResult(ray)
    if hit == 1 then return endCoords end
    return dest
end

-- Bring the live prop we hid for an edit back into the world. On a confirmed
-- placement the save → benchesUpdated → spawnAll cycle respawns it at the new
-- spot anyway; restoring here covers the cancel path (and the gap before save)
-- so the prop is never left invisible.
local function restoreHiddenBench()
    if hiddenBenchId and nexCrafting.SetBenchPropHidden then
        nexCrafting.SetBenchPropHidden(hiddenBenchId, false)
    end
    hiddenBenchId = nil
end

local function destroyPlacer()
    if placerEntity and DoesEntityExist(placerEntity) then DeleteEntity(placerEntity) end
    placerEntity = nil
    placerActive = false
    restoreHiddenBench()
end

local function completePlacer(success, coords, heading)
    placerActive = false
    -- propPlacerComplete clears placerActive in the UI, which hides our custom
    -- placement overlay — no ox_lib TextUI involved.
    SendNUIMessage({
        action = 'propPlacerComplete',
        success = success,
        coords = coords and {
            x = coords.x + 0.0,
            y = coords.y + 0.0,
            z = coords.z + 0.0,
            heading = (heading or 0.0) + 0.0,
        } or nil,
    })
    Wait(0)
    SetNuiFocus(true, true)
    destroyPlacer()
end

local function spawnGhost(propHash, startCoords, startHeading)
    local ent = CreateObject(propHash, startCoords.x + 0.0, startCoords.y + 0.0, startCoords.z + 0.0, false, false, false)
    SetEntityHeading(ent, startHeading or 0.0)
    SetEntityAlpha(ent, 180, false)
    SetEntityCollision(ent, false, false) -- ghost: never block the placement ray or the player
    FreezeEntityPosition(ent, true)
    placerEntity = ent
    return ent
end

-- ============================================================
-- Placement loop
-- ============================================================
local function startPlacement(propHash, startCoords, startHeading, startLocked)
    -- hidePropPlacer fades the creator panel out AND shows our custom placement
    -- overlay (a persistent part of the nexdev_crafting NUI page, so it never
    -- vanishes mid-placement the way ox_lib's TextUI did).
    SendNUIMessage({ action = 'hidePropPlacer', locked = startLocked == true })
    SetNuiFocus(false, false)
    Wait(0)

    local entity = spawnGhost(propHash, startCoords, startHeading)

    CreateThread(function()
        local heading = startHeading or 0.0
        local base = vector3(startCoords.x + 0.0, startCoords.y + 0.0, startCoords.z + 0.0)
        local zOffset = 0.0
        local locked = startLocked == true
        local shownLocked = nil
        local startedAt = GetGameTimer()

        while placerActive and DoesEntityExist(entity) do
            -- Eat shoot / aim / weapon-wheel so LMB confirms and the wheel rotates.
            DisableControlAction(0, 24, true)   -- attack (LMB)
            DisableControlAction(0, 25, true)   -- aim (RMB)
            DisableControlAction(0, 47, true)   -- detonate (G) — we read it ourselves
            DisableControlAction(0, 257, true)  -- attack2
            DisableControlAction(0, 263, true)  -- melee
            DisableControlAction(0, 14, true)   -- wheel down
            DisableControlAction(0, 15, true)   -- wheel up
            DisableControlAction(0, 16, true)   -- select next weapon
            DisableControlAction(0, 17, true)   -- select prev weapon
            DisableControlAction(0, 23, true)   -- enter vehicle
            DisablePlayerFiring(PlayerId(), true)

            -- Rotate: wheel (coarse) + arrow L/R (fine).
            if IsDisabledControlJustPressed(0, 15) then heading = (heading + 15.0) % 360.0 end -- wheel up
            if IsDisabledControlJustPressed(0, 14) then heading = (heading - 15.0) % 360.0 end -- wheel down
            if IsControlPressed(0, 174) then heading = (heading - 1.5) % 360.0 end -- arrow left
            if IsControlPressed(0, 175) then heading = (heading + 1.5) % 360.0 end -- arrow right

            -- Height fine-tune (applied on top of the base position).
            if IsControlPressed(0, 172) then zOffset = zOffset + 0.02 end -- arrow up
            if IsControlPressed(0, 173) then zOffset = zOffset - 0.02 end -- arrow down

            -- [G] lock/unlock following — the analogue of the old cursor toggle.
            if IsDisabledControlJustPressed(0, 47) then locked = not locked end

            if not locked then
                base = cameraTargetCoords(entity, 40.0)
            end
            SetEntityCoordsNoOffset(entity, base.x, base.y, base.z + zOffset, false, false, false)
            SetEntityHeading(entity, heading)

            if shownLocked ~= locked then
                SendNUIMessage({ action = 'placerState', locked = locked })
                shownLocked = locked
            end

            -- Confirm — ENTER or LMB. Ignore clicks for the first 300ms so the
            -- menu button click that opened this can't instantly confirm.
            local confirmable = (GetGameTimer() - startedAt) > 300
            if confirmable and (IsControlJustPressed(0, 191) or IsDisabledControlJustPressed(0, 24)) then
                local c = GetEntityCoords(entity)
                completePlacer(true, vector3(c.x, c.y, c.z), heading)
                return
            elseif IsControlJustPressed(0, 194) then -- backspace
                completePlacer(false)
                return
            end

            Wait(0)
        end

        if placerActive then completePlacer(false) end
    end)
end

-- ============================================================
-- Entry point
-- ============================================================
RegisterNetEvent('nexdev_crafting:client:startPropPlacer', function(data)
    if placerActive then return end
    data = data or {}

    local propModelKey = data.model or 'workbench'
    local propModels = nexCrafting.PropModels or {}
    local modelData = propModels[propModelKey]
    if not modelData then
        completePlacer(false)
        return
    end

    -- "No prop" benches have no model of their own; show a workbench stand-in
    -- purely so the admin can position the zone visually. Nothing is spawned at
    -- runtime — only the chosen coords/heading are saved.
    local modelName = modelData.model or 'prop_tool_bench02'
    local hash = joaat(modelName)
    if not loadModel(hash) then
        completePlacer(false)
        return
    end

    local ped = PlayerPedId()
    local isNew = data.isNew or not data.coords
    local origin, heading
    if isNew then
        -- New bench: start in front of the player on the ground, not on top of them.
        origin, heading = spotInFrontOfPlayer(ped, 2.0)
    else
        -- Editing: keep the saved heading, but start FOLLOWING the camera so the
        -- ghost can be repositioned straight away — the whole point of "Place
        -- Visually" is to move it. (The admin can press [G] to lock once happy.)
        origin = vector3(data.coords.x + 0.0, data.coords.y + 0.0, data.coords.z + 0.0)
        heading = data.heading or GetEntityHeading(ped)
        -- Hide the live prop so the ghost is the only one visible (and the
        -- placement raycast can't snap onto the real bench).
        if data.benchId ~= nil and nexCrafting.SetBenchPropHidden then
            if nexCrafting.SetBenchPropHidden(data.benchId, true) then
                hiddenBenchId = data.benchId
            end
        end
    end

    placerActive = true
    -- Always start unlocked (following the aim) for both new and edited benches.
    startPlacement(hash, origin, heading, false)
end)

AddEventHandler('onResourceStop', function(resource)
    if resource == GetCurrentResourceName() then
        destroyPlacer()
    end
end)
