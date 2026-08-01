--[[
    nexdev_crafting | Client Benches
    Spawns bench props, registers ox_target interactions, draws blips/markers.
]]

local spawnedProps = {}
local benchBlips = {}
local targetZones = {}
local cachedBenches = {}

nexCrafting.GetCachedBenches = function() return cachedBenches end

-- Hide (or restore) the real placed prop for a bench while it's being
-- re-positioned in the visual placer. Without this you'd see two overlapping
-- props — the live bench and the ghost — and the placement raycast could even
-- snap the ghost onto the live prop. Collision is toggled too so the shape test
-- ignores the hidden prop. Returns true if a prop was actually toggled.
nexCrafting.SetBenchPropHidden = function(id, hidden)
    local ent = spawnedProps[id]
    if ent and DoesEntityExist(ent) then
        SetEntityVisible(ent, not hidden, false)
        SetEntityCollision(ent, not hidden, not hidden)
        return true
    end
    return false
end

local function clearAll()
    for _, ent in pairs(spawnedProps) do
        if DoesEntityExist(ent) then DeleteEntity(ent) end
    end
    for _, blip in pairs(benchBlips) do
        if DoesBlipExist(blip) then RemoveBlip(blip) end
    end
    for _, zoneId in pairs(targetZones) do
        if exports.ox_target then
            exports.ox_target:removeZone(zoneId)
        end
    end
    spawnedProps = {}
    benchBlips = {}
    targetZones = {}
end

local function getPropHash(propModel, propModels)
    local data = propModels and propModels[propModel] or nil
    return data and data.model and joaat(data.model) or nil
end

-- Resolve how a single bench should be interacted with. A bench can force its
-- own mode ('target' / 'textui'); anything else inherits the global interaction
-- settings. This lets one bench use ox_target while another uses a TextUI zone.
local function benchInteractionType(bench, interaction)
    local t = bench and bench.interactionType
    if t == 'target' or t == 'textui' then return t end
    if interaction.useTarget then return 'target' end
    if interaction.useMarker then return 'textui' end
    return 'target'
end

local function spawnBench(bench, settings, propModels)
    if not bench or not bench.coords then return end

    local interaction = (settings and settings.interaction) or {}
    local coords = vector3(bench.coords.x + 0.0, bench.coords.y + 0.0, bench.coords.z + 0.0)

    -- Optionally spawn a prop. A bench whose propModel is 'none' (model = false)
    -- spawns nothing — it's a "zone bench" whose interaction lives at the
    -- coordinates, so it can be dropped onto a prop that's already in the map.
    local hash = getPropHash(bench.propModel or 'workbench', propModels)
    local obj = nil
    if hash and hash ~= 0 then
        -- pcall: lib.requestModel errors on an invalid model or timeout; a bad
        -- propModel should just skip the prop, not kill the bench spawner.
        if pcall(lib.requestModel, hash, 10000) then
            -- Spawn at the EXACT coords the admin chose (visual placement, manual
            -- entry, or "use current location"). No auto ground-snapping — we
            -- trust the input.
            obj = CreateObject(hash, coords.x, coords.y, coords.z, false, false, false)
            SetEntityHeading(obj, bench.heading or 0.0)
            FreezeEntityPosition(obj, true)
            SetEntityAsMissionEntity(obj, true, true)
            SetModelAsNoLongerNeeded(hash)
            spawnedProps[bench.id] = obj
        end
    end

    -- ox_target interaction — bound to the prop if we spawned one, otherwise a
    -- sphere zone at the coordinates (sits on top of an existing world prop).
    -- 'textui' benches are handled by the marker/TextUI thread instead.
    if benchInteractionType(bench, interaction) == 'target' and exports.ox_target then
        local options = {
            {
                name = 'nexdev_crafting_open_' .. bench.id,
                icon = 'fa-solid fa-hammer',
                label = nexCrafting.L('useBench', bench.name or 'Crafting Bench'),
                distance = (interaction.interactionDistance or 2.0) + 0.5,
                onSelect = function()
                    TriggerServerEvent('nexdev_crafting:server:requestBenchOpen', bench.id)
                end,
            }
        }
        if obj then
            targetZones[bench.id] = exports.ox_target:addLocalEntity(obj, options)
        else
            targetZones[bench.id] = exports.ox_target:addSphereZone({
                coords = coords,
                radius = (interaction.interactionDistance or 2.0),
                debug = false,
                options = options,
            })
        end
    end

    -- Map blip
    local blipsCfg = settings and settings.blips or {}
    if blipsCfg.enabled and bench.blipEnabled ~= false then
        local sprite = (blipsCfg.crafting and blipsCfg.crafting.sprite) or 566
        local color  = (blipsCfg.crafting and blipsCfg.crafting.color) or 2
        local scale  = (blipsCfg.crafting and blipsCfg.crafting.scale) or 0.7
        local display = (blipsCfg.crafting and blipsCfg.crafting.display) or 4

        local blip = AddBlipForCoord(bench.coords.x, bench.coords.y, bench.coords.z)
        SetBlipSprite(blip, sprite)
        SetBlipColour(blip, color)
        SetBlipScale(blip, scale)
        SetBlipDisplay(blip, display)
        SetBlipAsShortRange(blip, true)
        BeginTextCommandSetBlipName('STRING')
        AddTextComponentString(bench.name or 'Crafting Bench')
        EndTextCommandSetBlipName(blip)
        benchBlips[bench.id] = blip
    end
end

local function spawnAll()
    clearAll()
    local settings = nexCrafting.GetConfig('settings') or {}
    local propModels = nexCrafting.PropModels or {}
    for _, bench in ipairs(cachedBenches) do spawnBench(bench, settings, propModels) end
end

-- Open the bench NUI from server
RegisterNetEvent('nexdev_crafting:client:openBench', function(data)
    if not data or not data.bench then return end
    nexCrafting.SetActiveBench(data.bench.id)
    data.action = 'openBench'
    SetNuiFocus(true, true)
    TriggerEvent('nexdev_crafting:client:_setBenchState', true)
    SendNUIMessage(data)
end)

-- Marker + ox_lib TextUI prompt for any bench resolving to the 'textui' mode
-- (per-bench override, or the global default). Coordinate-based, so it works
-- for both spawned-prop benches and "no prop" zone benches alike.
local textUIBenchId = nil
local function hideBenchTextUI()
    if textUIBenchId then
        lib.hideTextUI()
        textUIBenchId = nil
    end
end
nexCrafting.HideBenchTextUI = hideBenchTextUI

CreateThread(function()
    while true do
        local sleep = 1000
        local settings = nexCrafting.GetConfig('settings') or {}
        local interaction = settings.interaction or {}
        do
            local playerCoords = GetEntityCoords(PlayerPedId())
            local benches = cachedBenches
            local drawDist = interaction.drawDistance or 10.0
            local interactDist = interaction.interactionDistance or 2.0
            local nearest, nearestDist = nil, interactDist
            for _, bench in ipairs(benches) do
                if bench.coords and benchInteractionType(bench, interaction) == 'textui' then
                    local dist = #(playerCoords - vector3(bench.coords.x, bench.coords.y, bench.coords.z))
                    if dist < drawDist then
                        sleep = 0
                        local mc = interaction.markerColor or { 255, 255, 255, 100 }
                        local ms = interaction.markerSize or { 1.0, 1.0, 0.5 }
                        DrawMarker(interaction.markerType or 27,
                            bench.coords.x, bench.coords.y, bench.coords.z - 0.95,
                            0, 0, 0, 0, 0, 0,
                            ms[1] + 0.0, ms[2] + 0.0, ms[3] + 0.0,
                            mc[1] or 255, mc[2] or 255, mc[3] or 255, mc[4] or 100,
                            false, false, 2, false, nil, nil, false)
                        if dist < nearestDist then
                            nearest, nearestDist = bench, dist
                        end
                    end
                end
            end

            -- Show the TextUI for the closest in-range bench; press the key to open.
            if nearest then
                if textUIBenchId ~= nearest.id then
                    lib.showTextUI(nexCrafting.L('useBench', nearest.name or 'Bench'), { icon = 'hammer' })
                    textUIBenchId = nearest.id
                end
                if IsControlJustReleased(0, interaction.interactionKey or 38) then
                    TriggerServerEvent('nexdev_crafting:server:requestBenchOpen', nearest.id)
                end
            else
                hideBenchTextUI()
            end
        end
        Wait(sleep)
    end
end)

-- When server pushes new bench list (after admin add/edit/delete)
RegisterNetEvent('nexdev_crafting:client:benchesUpdated', function(benches)
    cachedBenches = benches or {}
    Wait(250)
    spawnAll()
end)

RegisterNetEvent('nexdev_crafting:client:receiveConfig', function()
    Wait(250)
    spawnAll()
end)

AddEventHandler('onResourceStop', function(resource)
    if resource == GetCurrentResourceName() then
        clearAll()
        if nexCrafting.HideBenchTextUI then nexCrafting.HideBenchTextUI() end
    end
end)

CreateThread(function()
    -- Config is pushed by the server shortly after join; benches can't spawn
    -- without it, so wait indefinitely rather than polling on a timer.
    lib.waitFor(nexCrafting.GetConfig, nil, false)
    TriggerServerEvent('nexdev_crafting:server:requestBenches')
end)
