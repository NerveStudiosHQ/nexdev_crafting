--[[
    nexdev_crafting | Client Main
    Player coords streaming, creator trigger, craft animation/result handling.
]]

local Bridge = nexCrafting.Bridge

local isCreatorOpen = false
local isBenchOpen = false
local isCrafting = false
local activeCraft = nil

-- Track open state from cl_ui hooks (so we know when to push coord updates)
RegisterNetEvent('nexdev_crafting:client:_setCreatorState', function(open) isCreatorOpen = open end)
RegisterNetEvent('nexdev_crafting:client:_setBenchState', function(open) isBenchOpen = open end)

-- Push player coords to UI while creator is open
CreateThread(function()
    while true do
        if isCreatorOpen then
            local ped = PlayerPedId()
            local coords = GetEntityCoords(ped)
            local heading = GetEntityHeading(ped)
            SendNUIMessage({
                action = 'updateCoords',
                coords = { x = coords.x, y = coords.y, z = coords.z, heading = heading }
            })
        end
        Wait(750)
    end
end)

RegisterNetEvent('nexdev_crafting:client:openCreator', function(data)
    if isCreatorOpen then return end
    local ped = PlayerPedId()
    local coords = GetEntityCoords(ped)
    data = data or {}
    data.coords = { x = coords.x, y = coords.y, z = coords.z }
    data.action = 'openCreator'

    isCreatorOpen = true
    SetNuiFocus(true, true)
    SendNUIMessage(data)
end)

-- ============================================================
-- Crafting flow
-- ============================================================
local function playAnim(dict, anim, duration)
    local ped = PlayerPedId()
    -- pcall: lib.requestAnimDict errors on an invalid dict or timeout; a bad
    -- anim config should just skip the animation, not break the craft flow.
    if pcall(lib.requestAnimDict, dict, 10000) then
        TaskPlayAnim(ped, dict, anim, 8.0, -8.0, duration, 49, 0, false, false, false)
    end
end

local function playSound(snd)
    if not snd then return end
    PlaySoundFrontend(-1, snd.sound or '', snd.set or '', true)
end

RegisterNetEvent('nexdev_crafting:client:beginCraft', function(data)
    if isCrafting then return end
    isCrafting = true
    activeCraft = data

    local cfg = nexCrafting.GetConfig('settings.crafting') or {}
    local animCfg = (cfg.animations and cfg.animations.crafting) or { dict = 'mini@repair', anim = 'fixing_a_player', duration = 5000 }
    local sounds = cfg.sounds or {}
    local amount = math.max(1, math.floor(tonumber(data.amount) or 1))
    -- One batch craft takes proportionally longer (unless disabled in config),
    -- so crafting 5 at once still feels like 5 crafts, not an instant payout.
    local baseTime = (data.recipe and data.recipe.craftTime) or animCfg.duration or 5000
    local craftTime = cfg.scaleCraftTimeWithAmount ~= false and (baseTime * amount) or baseTime

    playSound(sounds.craftStart)
    playAnim(animCfg.dict, animCfg.anim, craftTime)

    -- Tell the UI to fade the bench panel out and show its own progress overlay,
    -- then release NUI focus so the player sees the world during crafting.
    SendNUIMessage({ action = 'startCrafting', craftTime = craftTime, recipe = data.recipe, amount = amount })
    SetNuiFocus(false, false)

    -- Manual timed wait with control lockdown — replaces lib.progressBar's
    -- visual so we only show our own React CraftingOverlay (no double-bar).
    local startTime = GetGameTimer()
    local cancelled = false
    while GetGameTimer() - startTime < craftTime and not cancelled do
        -- Lock the player in place (mirrors disable={car,move,combat} in lib.progressBar)
        DisableControlAction(0, 21, true)  -- Sprint
        DisableControlAction(0, 22, true)  -- Jump
        DisableControlAction(0, 23, true)  -- Enter vehicle
        DisableControlAction(0, 24, true)  -- Attack
        DisableControlAction(0, 25, true)  -- Aim
        DisableControlAction(0, 32, true)  -- W
        DisableControlAction(0, 33, true)  -- S
        DisableControlAction(0, 34, true)  -- A
        DisableControlAction(0, 35, true)  -- D
        DisableControlAction(0, 75, true)  -- Exit vehicle
        DisableControlAction(0, 257, true) -- Attack 2
        DisableControlAction(0, 263, true) -- Melee Attack

        -- X or ESC to cancel
        if IsControlJustReleased(0, 73) or IsControlJustReleased(0, 322) then
            cancelled = true
        end
        Wait(0)
    end

    ClearPedTasks(PlayerPedId())
    SetNuiFocus(true, true)

    if cancelled then
        isCrafting = false
        activeCraft = nil
        SendNUIMessage({ action = 'craftCancelled' })
        return
    end

    -- Optional skill check (uses ox_lib's dedicated UI, not the progress bar)
    local skillPassed = true
    local skillCheckCfg = cfg.skillCheck or {}
    if data.recipe.skillCheck ~= false and skillCheckCfg.enabled then
        local difficulty = skillCheckCfg.difficulty or 'easy'
        local inputs = skillCheckCfg.inputs or { 'w', 'a', 's', 'd' }
        skillPassed = lib.skillCheck(difficulty, inputs)
    end

    TriggerServerEvent('nexdev_crafting:server:completeCraft', data.benchId, data.recipeIndex, skillPassed, amount)
end)

RegisterNetEvent('nexdev_crafting:client:craftFinished', function(data)
    isCrafting = false
    activeCraft = nil
    local cfg = nexCrafting.GetConfig('settings.crafting') or {}
    local sounds = cfg.sounds or {}
    if data and data.success then
        playSound(sounds.craftSuccess)
        SendNUIMessage({ action = 'craftSuccess', recipe = data.recipe })
    else
        playSound(sounds.craftFail)
        SendNUIMessage({ action = 'craftFailed', recipe = data and data.recipe })
    end
end)

RegisterNetEvent('nexdev_crafting:client:xpUpdate', function(xp, level)
    SendNUIMessage({ action = 'updateXP', xp = xp or 0, level = level or 1 })
end)

-- Refreshed ingredient counts after a craft so the expanded recipe view shows
-- accurate have/need totals and an up-to-date "craft up to N" ceiling.
RegisterNetEvent('nexdev_crafting:client:benchInventory', function(inventory)
    SendNUIMessage({ action = 'updateInventory', inventory = inventory or {} })
end)

-- A blueprint-gated recipe was just unlocked for this player.
RegisterNetEvent('nexdev_crafting:client:recipeLearned', function(data)
    SendNUIMessage({ action = 'recipeLearned', recipeName = data and data.recipeName })
end)

RegisterNetEvent('nexdev_crafting:client:receivePlayerInfo', function(data)
    SendNUIMessage({ action = 'receivePlayerInfo', name = data and data.name, license = data and data.license })
end)

-- Refresh creator list when other admins edit benches
RegisterNetEvent('nexdev_crafting:client:benchesUpdated', function(benches)
    if not isCreatorOpen then return end
    SendNUIMessage({ action = 'benchesUpdated', benches = benches })
end)

CreateThread(function()
    Wait(2500)
    TriggerServerEvent('nexdev_crafting:server:requestPlayerXP')
end)
