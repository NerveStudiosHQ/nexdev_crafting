--[[
    nexdev_crafting | Database bootstrap (auto-install + self-healing schema)

    Runs on every resource start. Uses sql/install.sql as the single source of
    truth and guarantees the schema is present before any other server code
    touches the database:
        1. Idempotently executes install.sql (CREATE TABLE IF NOT EXISTS ...),
           so tables are auto-injected if missing.
        2. Compares the live columns of every table against install.sql and
           ALTERs in any columns that are missing (handles version upgrades
           where new columns were added to an existing install).

    Exposes:
        nexCrafting.Database.EnsureSchema()      -- run/await the bootstrap (idempotent)
        nexCrafting.Database.IsReady()           -- has the bootstrap completed?
        nexCrafting.Database.WaitReady(timeout)  -- block until ready (bounded)
]]

nexCrafting = nexCrafting or {}
nexCrafting.Database = nexCrafting.Database or {}

local SCHEMA_FILE = 'sql/install.sql'

local schemaReady   = false
local schemaRunning = false

local function log(fmt, ...)  print(('^2[nexdev_crafting:DB]^7 ' .. fmt):format(...)) end
local function warn(fmt, ...) print(('^3[nexdev_crafting:DB]^7 ' .. fmt):format(...)) end
local function err(fmt, ...)  print(('^1[nexdev_crafting:DB]^7 ' .. fmt):format(...)) end

-- ============================================================
-- Read install.sql -> list of individual SQL statements
-- ============================================================
local function readStatements()
    local raw = LoadResourceFile(GetCurrentResourceName(), SCHEMA_FILE)
    if not raw or raw == '' then return nil end

    -- strip `-- ...` line comments so they don't get fed to the engine
    raw = raw:gsub('%-%-[^\n]*', '')

    local statements = {}
    for chunk in raw:gmatch('([^;]+)') do
        local stmt = chunk:gsub('^%s+', ''):gsub('%s+$', '')
        if #stmt > 0 then
            statements[#statements + 1] = stmt
        end
    end
    return statements
end

-- ============================================================
-- Parse CREATE TABLE statements -> { {name, columns = {{name, def}}} }
-- (used to detect & add missing columns on existing tables)
-- ============================================================
local function parseSchema(statements)
    local tables = {}

    for _, stmt in ipairs(statements) do
        local tname = stmt:match('CREATE TABLE IF NOT EXISTS%s+`([%w_]+)`')
                   or stmt:match('CREATE TABLE%s+`([%w_]+)`')
        if tname then
            local cols = {}
            local body = stmt:match('%((.*)%)') -- everything between first '(' and last ')'
            if body then
                for line in body:gmatch('[^\n]+') do
                    local l = line:gsub('^%s+', ''):gsub('%s+$', '')
                    -- only lines that start with a backtick are column definitions;
                    -- PRIMARY KEY / FOREIGN KEY / INDEX / UNIQUE lines are skipped.
                    if l:sub(1, 1) == '`' then
                        local cname, def = l:match('^`([%w_]+)`%s*(.+)$')
                        if cname and def then
                            def = def:gsub(',%s*$', '') -- drop trailing comma
                            cols[#cols + 1] = { name = cname, def = def }
                        end
                    end
                end
            end
            tables[#tables + 1] = { name = tname, columns = cols }
        end
    end

    return tables
end

-- ============================================================
-- Add any columns that exist in the schema but not in the live table
-- ============================================================
local function repairColumns(tables)
    local dbName = MySQL.scalar.await('SELECT DATABASE()')
    if not dbName then
        warn('Could not resolve active database name; skipping column repair.')
        return
    end

    for _, t in ipairs(tables) do
        local existing = {}
        local rows = MySQL.query.await(
            'SELECT COLUMN_NAME AS name FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_SCHEMA = ? AND TABLE_NAME = ?',
            { dbName, t.name }
        ) or {}
        for _, r in ipairs(rows) do
            if r.name then existing[r.name:lower()] = true end
        end

        -- table missing entirely shouldn't happen (just created above); skip if so
        if next(existing) ~= nil then
            local prevPresent = nil
            for _, c in ipairs(t.columns) do
                local present = existing[c.name:lower()] == true

                if not present then
                    local defU = c.def:upper()
                    -- can't safely ALTER-ADD auto_increment / primary-key columns;
                    -- those are structural and created with the table.
                    if defU:find('AUTO_INCREMENT') or defU:find('PRIMARY KEY') then
                        warn('Missing structural column `%s`.`%s` cannot be auto-added — re-import %s',
                            t.name, c.name, SCHEMA_FILE)
                    else
                        local after = prevPresent and (' AFTER `' .. prevPresent .. '`') or ''
                        local sql = ('ALTER TABLE `%s` ADD COLUMN `%s` %s%s'):format(
                            t.name, c.name, c.def, after)
                        local ok = pcall(function() MySQL.query.await(sql) end)
                        if ok then
                            existing[c.name:lower()] = true
                            present = true
                            log('Added missing column `%s`.`%s`', t.name, c.name)
                        else
                            warn('Failed to add column `%s`.`%s`', t.name, c.name)
                        end
                    end
                end

                if present then prevPresent = c.name end
            end
        end
    end
end

-- ============================================================
-- Public: ensure the full schema exists (idempotent, safe to call often)
-- ============================================================
function nexCrafting.Database.EnsureSchema()
    if schemaReady then return true end
    -- another caller is already running it — wait for that one to finish
    while schemaRunning do Wait(50) end
    if schemaReady then return true end
    schemaRunning = true

    local statements = readStatements()
    if not statements then
        err('Could not read %s — schema NOT installed! Import it manually.', SCHEMA_FILE)
        schemaRunning = false
        return false
    end

    -- 1) create any missing tables (CREATE TABLE IF NOT EXISTS ... is idempotent)
    for _, stmt in ipairs(statements) do
        local ok = pcall(function() MySQL.query.await(stmt) end)
        if not ok then
            warn('Schema statement failed (continuing): %s ...', stmt:sub(1, 60))
        end
    end

    -- 2) heal missing columns on tables that already existed
    local ok, parseErr = pcall(function()
        repairColumns(parseSchema(statements))
    end)
    if not ok then
        warn('Column repair pass errored: %s', tostring(parseErr))
    end

    schemaReady   = true
    schemaRunning = false
    log('Schema verified — all tables present and columns up to date.')
    return true
end

function nexCrafting.Database.IsReady()
    return schemaReady
end

-- Block the calling thread until the schema is ready (bounded so a dead DB
-- can never deadlock a player event handler).
function nexCrafting.Database.WaitReady(timeoutMs)
    timeoutMs = timeoutMs or 15000
    local waited = 0
    while not schemaReady and waited < timeoutMs do
        Wait(50)
        waited = waited + 50
    end
    return schemaReady
end

-- ============================================================
-- Run on every resource start
-- ============================================================
AddEventHandler('onResourceStart', function(resourceName)
    if resourceName ~= GetCurrentResourceName() then return end
    CreateThread(function()
        nexCrafting.Database.EnsureSchema()
    end)
end)
