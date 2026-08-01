--[[
    nexdev_crafting | Backend Definitions (reference data — NOT user config)

    Internal data the script needs to function. This is NOT "config you tweak
    per server" — the changeable knobs live in settings/general.lua
    (nexCrafting.ConfigData.settings), and all text lives in locales/.

    Extend nexCrafting.PropModels here if you want more bench props.
]]

nexCrafting = nexCrafting or {}

-- Access modes a bench can use. Keys are wired into the access logic
-- (see playerHasBenchAccess); labels are only what the creator UI shows.
nexCrafting.AccessTypes = {
    public  = { label = 'Public' },
    private = { label = 'Private Owner' },
    job     = { label = 'Job Required' },
    gang    = { label = 'Gang Required' },
    group   = { label = 'Framework Group' },
    discord = { label = 'Discord Role' },
}

-- Bench categories. Only 'crafting' is implemented in the backend.
nexCrafting.BenchTypes = {
    crafting = { label = 'Crafting Bench', icon = 'hammer' },
}

-- Catalog of props shown in the bench prop picker.
-- `none` spawns NO object — the interaction (ox_target sphere zone, or marker /
-- ox_lib TextUI when target is off) is attached straight to the coordinates, so
-- the bench can sit on top of a prop that already exists in the map.
nexCrafting.PropModels = {
    none       = { label = 'No Prop (Zone)', model = false,                    image = nil,                                                              offset = { 0, 0, 0 } },
    workbench  = { label = 'Workbench',     model = 'prop_tool_bench02',       image = 'https://r2.fivemanage.com/miUr8TgT4IzYt5CqVZsub/workbench.png',  offset = { 0, 0, 0 } },
    bench004   = { label = 'Bench 004',     model = 'ba_dlc_ba_int2_bench004', image = 'https://r2.fivemanage.com/miUr8TgT4IzYt5CqVZsub/bench004.png',   offset = { 0, 0, 0 } },
    bench04b   = { label = 'Bench 04B',     model = 'xm3_prop_xm3_bench_04b',  image = 'https://r2.fivemanage.com/miUr8TgT4IzYt5CqVZsub/bench04b.png',   offset = { 0, 0, 0 } },
    medbench2  = { label = 'Medical Bench', model = 'v_med_bench2',            image = 'https://r2.fivemanage.com/miUr8TgT4IzYt5CqVZsub/medbench2.png',  offset = { 0, 0, 0 } },
    table      = { label = 'Table',         model = 'prop_table_03',           image = 'https://r2.fivemanage.com/miUr8TgT4IzYt5CqVZsub/table.png',      offset = { 0, 0, 0 } },
    wheelbench = { label = 'Wheel Bench',   model = 'v_med_cor_wheelbench',    image = 'https://r2.fivemanage.com/miUr8TgT4IzYt5CqVZsub/wheelbench.png', offset = { 0, 0, 0 } },
}
