--[[
    nex-Crafting | Static Config
    Edited via the creator UI Settings tab or by hand.
    Run /craftpanel (alias /crp) → Settings to update from in-game.
]]]

nexCrafting = nexCrafting or {}

nexCrafting.Defaults = {
    accessTypes = {
        discord = {
            description = "Only players with specific Discord roles can use",
            label = "Discord Role",
        },
        gang = {
            description = "Only players in specific gangs can use",
            label = "Gang Required",
        },
        group = {
            description = "Only specific framework groups can use",
            label = "Framework Group",
        },
        job = {
            description = "Only players with specific jobs can use",
            label = "Job Required",
        },
        private = {
            description = "Only the bench owner can use",
            label = "Private Owner",
        },
        public = {
            description = "Anyone can use this bench",
            label = "Public",
        },
    },
    benchTypes = {
        crafting = {
            description = "Create items from materials",
            icon = "hammer",
            label = "Crafting Bench",
        },
    },
    locale = {
        benchCreated = "Bench created successfully!",
        benchDeleted = "Bench deleted successfully!",
        benchUpdated = "Bench updated successfully!",
        cancel = "Cancel",
        close = "Close",
        cmdNoAccess = "You do not have permission to use this command.",
        craftFailed = "Crafting failed! Lost some materials.",
        craftSuccess = "Successfully crafted %s!",
        craftingTitle = "Crafting",
        create = "Create",
        creatorTitle = "Crafting Creator",
        delete = "Delete",
        edit = "Edit",
        levelTooLow = "Your crafting level is too low. Required: %d",
        levelUp = "Congratulations! You reached crafting level %d!",
        loading = "Loading...",
        missingItems = "You are missing required materials.",
        noAccess = "You do not have access to this bench.",
        notOwner = "You are not the owner of this bench.",
        save = "Save",
        xpGained = "+%d XP",
    },
    propModels = {
        bench004 = {
            image = "https://r2.fivemanage.com/miUr8TgT4IzYt5CqVZsub/bench004.png",
            label = "Bench 004",
            model = "ba_dlc_ba_int2_bench004",
            offset = { 0, 0, 0 },
        },
        bench04b = {
            image = "https://r2.fivemanage.com/miUr8TgT4IzYt5CqVZsub/bench04b.png",
            label = "Bench 04B",
            model = "xm3_prop_xm3_bench_04b",
            offset = { 0, 0, 0 },
        },
        medbench2 = {
            image = "https://r2.fivemanage.com/miUr8TgT4IzYt5CqVZsub/medbench2.png",
            label = "Medical Bench",
            model = "v_med_bench2",
            offset = { 0, 0, 0 },
        },
        table = {
            image = "https://r2.fivemanage.com/miUr8TgT4IzYt5CqVZsub/table.png",
            label = "Table",
            model = "prop_table_03",
            offset = { 0, 0, 0 },
        },
        wheelbench = {
            image = "https://r2.fivemanage.com/miUr8TgT4IzYt5CqVZsub/wheelbench.png",
            label = "Wheel Bench",
            model = "v_med_cor_wheelbench",
            offset = { 0, 0, 0 },
        },
        workbench = {
            image = "https://r2.fivemanage.com/miUr8TgT4IzYt5CqVZsub/workbench.png",
            label = "Workbench",
            model = "prop_tool_bench02",
            offset = { 0, 0, 0 },
        },
    },
    settings = {
        blips = {
            crafting = {
                color = 2,
                display = 4,
                scale = 0.7,
                sprite = 566,
            },
            enabled = false,
        },
        commands = {
            creator = "craftpanel",
            creatorAlias = "crp",
        },
        crafting = {
            animations = {
                crafting = {
                    anim = "fixing_a_player",
                    dict = "mini@repair",
                    duration = 5000,
                },
            },
            failureSystem = {
                baseFailChance = 10,
                enabled = false,
                failChanceReduction = 0.5,
                loseItemsOnFail = true,
                losePercentOnFail = 50,
            },
            skillCheck = {
                difficulty = "easy",
                enabled = true,
                inputs = { "w", "a", "s", "d" },
            },
            sounds = {
                craftFail = {
                    set = "HUD_FRONTEND_DEFAULT_SOUNDSET",
                    sound = "ERROR",
                },
                craftStart = {
                    set = "ATM_SOUNDS",
                    sound = "PIN_BUTTON",
                },
                craftSuccess = {
                    set = "HUD_FRONTEND_DEFAULT_SOUNDSET",
                    sound = "PICK_UP",
                },
            },
            xpSystem = {
                enabled = false,
                maxLevel = 100,
                xpBonusOnLevelUp = 50,
                xpPerCraft = 10,
                xpPerLevel = 100,
            },
        },
        debug = true,
        interaction = {
            drawDistance = 10,
            interactionDistance = 2,
            interactionKey = 38,
            markerColor = { 255, 255, 255, 100 },
            markerSize = { 1, 1, 0.5 },
            markerType = 27,
            useMarker = true,
            useTarget = true,
        },
        oxInventory = {
            benchStash = {
                enabled = false,
                slots = 10,
                weight = 50000,
            },
            imagePath = "nui://ox_inventory/web/images/",
        },
        permissions = {
            creatorAccess = {
                acePermission = "nex.crafting.creator",
                frameworkGroups = { "admin", "superadmin", "god" },
                useAcePermission = true,
                useFrameworkGroup = true,
            },
        },
    },
}
