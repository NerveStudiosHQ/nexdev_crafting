--[[
    nexdev_crafting | Server Commands
    Registers the creator command + alias (configurable via settings.commands).
]]

CreateThread(function()
    Wait(800)
    local cfg = nexCrafting.Config.Get('settings.commands') or {}
    local creatorCmd = cfg.creator or 'craftpanel'
    local aliasCmd = cfg.creatorAlias or 'crp'

    local function openCreator(src)
        if not src or src == 0 then
            print('^1[nexdev_crafting]^7 This command can only be used by players.')
            return
        end

        -- Permission check happens inside SendCreatorData; the function will
        -- notify the player itself if they're not allowed.
        if nexCrafting.SendCreatorData then
            nexCrafting.SendCreatorData(src)
        else
            print('^1[nexdev_crafting]^7 SendCreatorData not loaded yet — startup race.')
        end
    end

    RegisterCommand(creatorCmd, function(src) openCreator(src) end, false)

    if aliasCmd and aliasCmd ~= '' and aliasCmd ~= creatorCmd then
        RegisterCommand(aliasCmd, function(src) openCreator(src) end, false)
    end

    print(('^2[nexdev_crafting]^7 Commands registered: /%s, /%s'):format(creatorCmd, aliasCmd))
end)
