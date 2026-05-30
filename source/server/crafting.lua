--[[
    nex-Crafting | Server Crafting (helpers)
    Crafting flow lives in sv_main.lua's event handlers; this file exposes
    re-usable helpers and a programmatic crafting export for other resources.
]]

local function craftFor(source, benchId, recipeIndex, skillCheckPassed, amount)
    amount = amount or 1
    TriggerEvent('nex-crafting:server:craftRecipe', benchId, recipeIndex, amount)
    if skillCheckPassed ~= nil then
        TriggerEvent('nex-crafting:server:completeCraft', benchId, recipeIndex, skillCheckPassed, amount)
    end
end

exports('CraftForPlayer', craftFor)
exports('HasBenchAccess', function(source, benchId)
    local bench = nexCrafting.GetBench(benchId)
    return nexCrafting.PlayerHasBenchAccess(source, bench)
end)
