--[[
    nex-Crafting | Client Benches
    Spawns bench props, registers ox_target interactions, draws blips/markers.
]]

local spawnedProps = {}
local benchBlips = {}
local targetZones = {}
local cachedBenches = {}

nexCrafting.GetCachedBenches = function() return cachedBenches end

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

local function spawnBench(bench, settings, propModels)
    if not bench or not bench.coords then return end
    local hash = getPropHash(bench.propModel or 'workbench', propModels)
    if not hash or hash == 0 then return end

    RequestModel(hash)
    local tries = 0
    while not HasModelLoaded(hash) and tries < 50 do Wait(50); tries = tries + 1 end
    if not HasModelLoaded(hash) then return end

    -- Spawn at the EXACT coords the admin chose (gizmo placement, manual entry,
    -- or "use current location"). No auto ground-snapping — we trust the input.
    local obj = CreateObject(hash, bench.coords.x + 0.0, bench.coords.y + 0.0, bench.coords.z + 0.0, false, false, false)
    SetEntityHeading(obj, bench.heading or 0.0)
    FreezeEntityPosition(obj, true)
    SetEntityAsMissionEntity(obj, true, true)
    SetModelAsNoLongerNeeded(hash)
    spawnedProps[bench.id] = obj

    -- ox_target interaction
    if settings and settings.interaction and settings.interaction.useTarget and exports.ox_target then
        local zoneId = exports.ox_target:addLocalEntity(obj, {
            {
                name = 'nex_crafting_open_' .. bench.id,
                icon = 'fa-solid fa-hammer',
                label = ('Use %s'):format(bench.name or 'Crafting Bench'),
                distance = (settings.interaction.interactionDistance or 2.0) + 0.5,
                onSelect = function()
                    TriggerServerEvent('nex-crafting:server:requestBenchOpen', bench.id)
                end,
            }
        })
        targetZones[bench.id] = zoneId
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
    local propModels = nexCrafting.GetConfig('propModels') or {}
    for _, bench in ipairs(cachedBenches) do spawnBench(bench, settings, propModels) end
end

-- Open the bench NUI from server
RegisterNetEvent('nex-crafting:client:openBench', function(data)
    if not data or not data.bench then return end
    nexCrafting.SetActiveBench(data.bench.id)
    data.action = 'openBench'
    SetNuiFocus(true, true)
    TriggerEvent('nex-crafting:client:_setBenchState', true)
    SendNUIMessage(data)
end)

-- Marker fallback when target is disabled
CreateThread(function()
    while true do
        local sleep = 1000
        local settings = nexCrafting.GetConfig('settings') or {}
        local interaction = settings.interaction or {}
        if interaction.useMarker and not interaction.useTarget then
            local playerCoords = GetEntityCoords(PlayerPedId())
            local benches = cachedBenches
            local drawDist = interaction.drawDistance or 10.0
            local interactDist = interaction.interactionDistance or 2.0
            for _, bench in ipairs(benches) do
                if bench.coords then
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
                        if dist < interactDist then
                            local key = interaction.interactionKey or 38
                            BeginTextCommandDisplayHelp('STRING')
                            AddTextComponentSubstringPlayerName(('Press ~INPUT_PICKUP~ to use %s'):format(bench.name or 'Bench'))
                            EndTextCommandDisplayHelp(0, false, true, -1)
                            if IsControlJustReleased(0, key) then
                                TriggerServerEvent('nex-crafting:server:requestBenchOpen', bench.id)
                            end
                        end
                    end
                end
            end
        end
        Wait(sleep)
    end
end)

-- When server pushes new bench list (after admin add/edit/delete)
RegisterNetEvent('nex-crafting:client:benchesUpdated', function(benches)
    cachedBenches = benches or {}
    Wait(250)
    spawnAll()
end)

RegisterNetEvent('nex-crafting:client:receiveConfig', function()
    Wait(250)
    spawnAll()
end)

AddEventHandler('onResourceStop', function(resource)
    if resource == GetCurrentResourceName() then clearAll() end
end)

CreateThread(function()
    while not nexCrafting.GetConfig() do Wait(250) end
    TriggerServerEvent('nex-crafting:server:requestBenches')
end)
