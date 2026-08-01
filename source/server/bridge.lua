--[[
    nexdev_crafting | Server Bridge
    Unified player/identifier/group/permission helpers across ESX/QBox/QBCore.
]]

local Bridge = nexCrafting.Bridge

local function getFrameworkCore()
    return Bridge.GetCore(), Bridge.GetFramework()
end

-- Returns: { source, name, identifier (license), job = {name, grade}, group = string }
function Bridge.GetPlayer(source)
    local core, fw = getFrameworkCore()
    if not core then
        return {
            source = source,
            name = GetPlayerName(source) or 'Unknown',
            identifier = Bridge.GetIdentifier(source),
            job = { name = 'unemployed', grade = 0 },
            group = 'user'
        }
    end

    if fw == 'qbox' then
        local player = core:GetPlayer(source)
        if not player then return nil end
        return {
            source = source,
            name = ('%s %s'):format(player.PlayerData.charinfo.firstname or '', player.PlayerData.charinfo.lastname or ''),
            identifier = player.PlayerData.license or player.PlayerData.citizenid,
            citizenid = player.PlayerData.citizenid,
            job = {
                name = player.PlayerData.job and player.PlayerData.job.name or 'unemployed',
                grade = player.PlayerData.job and player.PlayerData.job.grade and player.PlayerData.job.grade.level or 0
            },
            gang = {
                name = player.PlayerData.gang and player.PlayerData.gang.name or nil,
                grade = player.PlayerData.gang and player.PlayerData.gang.grade and player.PlayerData.gang.grade.level or 0
            },
            group = player.PlayerData.group or 'user',
            _raw = player
        }
    elseif fw == 'qb' then
        local player = core.Functions.GetPlayer(source)
        if not player then return nil end
        return {
            source = source,
            name = ('%s %s'):format(player.PlayerData.charinfo.firstname or '', player.PlayerData.charinfo.lastname or ''),
            identifier = player.PlayerData.license or player.PlayerData.citizenid,
            citizenid = player.PlayerData.citizenid,
            job = {
                name = player.PlayerData.job and player.PlayerData.job.name or 'unemployed',
                grade = player.PlayerData.job and player.PlayerData.job.grade and player.PlayerData.job.grade.level or 0
            },
            gang = {
                name = player.PlayerData.gang and player.PlayerData.gang.name or nil,
                grade = player.PlayerData.gang and player.PlayerData.gang.grade and player.PlayerData.gang.grade.level or 0
            },
            group = (player.PlayerData.permission or 'user'),
            _raw = player
        }
    elseif fw == 'esx' then
        local player = core.GetPlayerFromId(source)
        if not player then return nil end
        return {
            source = source,
            name = player.getName and player:getName() or GetPlayerName(source),
            identifier = player.identifier,
            citizenid = player.identifier,
            job = {
                name = player.job and player.job.name or 'unemployed',
                grade = player.job and player.job.grade or 0
            },
            gang = { name = nil, grade = 0 },
            group = player.getGroup and player:getGroup() or 'user',
            _raw = player
        }
    end

    return nil
end

function Bridge.GetIdentifier(source)
    local idents = GetPlayerIdentifiers(source) or {}
    for _, id in ipairs(idents) do
        if id:sub(1, 8) == 'license:' then return id end
    end
    return idents[1] or ('source_' .. tostring(source))
end

function Bridge.GetGroup(source)
    local _, fw = getFrameworkCore()

    if IsPlayerAceAllowed(source, 'group.admin') then return 'admin' end
    if IsPlayerAceAllowed(source, 'group.superadmin') then return 'superadmin' end
    if IsPlayerAceAllowed(source, 'command') then return 'admin' end

    local player = Bridge.GetPlayer(source)
    return player and player.group or 'user'
end

function Bridge.HasGroup(source, allowed)
    if type(allowed) == 'string' then allowed = { allowed } end
    if not allowed or #allowed == 0 then return false end

    local grp = Bridge.GetGroup(source)
    for _, g in ipairs(allowed) do
        if grp == g then return true end
        if IsPlayerAceAllowed(source, 'group.' .. g) then return true end
    end
    return false
end

function Bridge.HasPermission(source, settings)
    settings = settings or {}
    local creator = settings.creatorAccess or {}

    if creator.useAcePermission and creator.acePermission then
        if IsPlayerAceAllowed(source, creator.acePermission) then return true end
    end

    if creator.useFrameworkGroup and creator.frameworkGroups then
        if Bridge.HasGroup(source, creator.frameworkGroups) then return true end
    end

    return false
end

function Bridge.GetDiscordRoles(source)
    local roles = {}
    local discordSettings = (Config and Config.GetDiscordSettings and Config.GetDiscordSettings()) or {}
    if not discordSettings.botToken or discordSettings.botToken == '' then return roles end

    local discordId = nil
    for _, id in ipairs(GetPlayerIdentifiers(source) or {}) do
        if id:sub(1, 8) == 'discord:' then
            discordId = id:sub(9)
            break
        end
    end
    if not discordId then return roles end

    local p = promise.new()
    PerformHttpRequest(
        ('https://discord.com/api/v10/guilds/%s/members/%s'):format(discordSettings.serverId, discordId),
        function(status, response)
            if status == 200 then
                local data = json.decode(response) or {}
                p:resolve(data.roles or {})
            else
                p:resolve({})
            end
        end,
        'GET',
        '',
        { ['Authorization'] = 'Bot ' .. discordSettings.botToken, ['Content-Type'] = 'application/json' }
    )
    return Citizen.Await(p)
end

function Bridge.TeleportPlayer(source, coords)
    local ped = GetPlayerPed(source)
    if ped and ped ~= 0 then
        SetEntityCoords(ped, coords.x + 0.0, coords.y + 0.0, coords.z + 0.0, false, false, false, true)
    end
end

function Bridge.Notify(source, data)
    data = data or {}
    TriggerClientEvent('nexdev_crafting:client:notify', source, data)
end
