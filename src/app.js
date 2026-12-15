/* v1.0.1 compatibility fallbacks for older smart-TV browsers. */
(function () {
  if (!Object.fromEntries) {
    Object.fromEntries = function (entries) {
      var obj = {};
      for (var i = 0; i < entries.length; i++) obj[entries[i][0]] = entries[i][1];
      return obj;
    };
  }
  if (!Element.prototype.replaceChildren) {
    Element.prototype.replaceChildren = function () {
      while (this.firstChild) this.removeChild(this.firstChild);
      for (var i = 0; i < arguments.length; i++) {
        var child = arguments[i];
        this.appendChild(child && child.nodeType ? child : document.createTextNode(String(child)));
      }
    };
  }
  if (!Element.prototype.remove) {
    Element.prototype.remove = function () {
      if (this.parentNode) this.parentNode.removeChild(this);
    };
  }
  if (window.NodeList && !NodeList.prototype.forEach) {
    NodeList.prototype.forEach = Array.prototype.forEach;
  }
  if (!Array.prototype.includes) {
    Array.prototype.includes = function (value) { return this.indexOf(value) !== -1; };
  }
  if (!String.prototype.includes) {
    String.prototype.includes = function (value, start) { return this.indexOf(value, start || 0) !== -1; };
  }
  if (!window.fetch && window.XMLHttpRequest && window.Promise) {
    window.fetch = function (url) {
      return new Promise(function (resolve, reject) {
        var xhr = new XMLHttpRequest();
        xhr.open('GET', url, true);
        xhr.responseType = 'arraybuffer';
        xhr.onload = function () {
          var bytes = xhr.response;
          var response = {
            ok: xhr.status >= 200 && xhr.status < 300,
            status: xhr.status,
            arrayBuffer: function () { return Promise.resolve(bytes); },
            text: function () {
              var view = new Uint8Array(bytes || new ArrayBuffer(0));
              var text = '';
              for (var i = 0; i < view.length; i++) text += String.fromCharCode(view[i]);
              try { text = decodeURIComponent(escape(text)); } catch (e) {}
              return Promise.resolve(text);
            }
          };
          resolve(response);
        };
        xhr.onerror = reject;
        xhr.send();
      });
    };
  }
})();

(() => {
    "use strict";
    const WORLD_WIDTH = 1672;
    const WORLD_HEIGHT = 941;
    // 2026/27 club season Round 1 week. Keep the selector anchored to the season
    // rather than advancing forever with the calendar when no result data exists.
    const CLUB_SEASON_FIRST_WEEK_START = "2026-09-24";
    const sceneFrame = document.getElementById("sceneFrame");
    const scene = document.getElementById("scene");
    const snakeEvent = document.getElementById("snakeEvent");
    const snakeSprite = document.getElementById("snakeSprite");
    const worldStage = document.getElementById("worldStage");
    const world = document.getElementById("world");
    const duckLayer = document.getElementById("duckLayer");
    const splashLayer = document.getElementById("splashLayer");
    const destinationMarker = document.getElementById("destinationMarker");
    const gangnamStage = document.getElementById("gangnamStage");
    const gangnamDoorCavity = document.getElementById("gangnamDoorCavity");
    const gangnamPerformer = document.getElementById("gangnamPerformer");
    const gangnamDoorHotspot = document.getElementById("gangnamDoorHotspot");
    const mobilePondToggle = document.getElementById("mobilePondToggle");
    const mobileZoomReset = document.getElementById("mobileZoomReset");
    const cricketGameButton = document.getElementById("cricketGameButton");
    const cricketLandscapeNotice = document.getElementById("cricketLandscapeNotice");
    const closeCricketLandscapeNotice = document.getElementById("closeCricketLandscapeNotice");
    const cricketGameLayer = document.getElementById("cricketGameLayer");
    const cricketBallLayer = document.getElementById("cricketBallLayer");
    const cricketPitch = document.getElementById("cricketPitch");
    const cricketStumps = document.getElementById("cricketStumps");
    const cricketBall = document.getElementById("cricketBall");
    const landscapeScrollHintLeft = document.getElementById("landscapeScrollHintLeft");
    const landscapeScrollHintRight = document.getElementById("landscapeScrollHintRight");
    const facebookBrowserNotice = document.getElementById("facebookBrowserNotice");
    const closeFacebookBrowserNotice = document.getElementById("closeFacebookBrowserNotice");
    const weekSelect = document.getElementById("weekSelect");
    const tvChangeWeek = document.getElementById("tvChangeWeek");
    const weekSummary = document.getElementById("weekSummary");
    const scoreboardLabel = document.getElementById("scoreboardLabel");
    const scoreboardPrimary = document.getElementById("scoreboardPrimary");
    const scoreboardSecondary = document.getElementById("scoreboardSecondary");
    const scoreboardMinis = [1, 2, 3].map(index => document.getElementById(`scoreboardMini${index}`));
    const panelDuckCount = document.getElementById("panelDuckCount");
    const panelWeekLabel = document.getElementById("panelWeekLabel");
    const panelLeaderboard = document.getElementById("panelLeaderboard");
    const liveScoreboard = document.getElementById("liveScoreboard");
    const scoreboardPanel = document.getElementById("scoreboardPanel");
    const closeScoreboard = document.getElementById("closeScoreboard");
    const playerStatsCard = document.getElementById("playerStatsCard");
    const playerStatsName = document.getElementById("playerStatsName");
    const playerStatsMeta = document.getElementById("playerStatsMeta");
    const playerStatsSummary = document.getElementById("playerStatsSummary");
    const playerStatsTypes = document.getElementById("playerStatsTypes");
    const playerStatsLatest = document.getElementById("playerStatsLatest");
    const closePlayerStats = document.getElementById("closePlayerStats");
    let playerStatsDuck = null;
    let playerStatsFollowFrame = null;
    let playerStatsHideTimer = null;
    const PLAYER_STATS_TIMEOUT_MS = 5000;
    const status = document.getElementById("status");
    function tvBrowserDetected() {
        const ua = navigator.userAgent || "";
        return /web0S|webOS|NetCast|Tizen|SmartTV|SMART-TV|HbbTV|Viera|BRAVIA|TV Safari/i.test(ua);
    }
    function tvDisplayBrowserDetected() {
        const ua = navigator.userAgent || "";
        return tvBrowserDetected() || /Hisense|VIDAA|Odin/i.test(ua);
    }
    function tvDisplayQueryOverride() {
        const query = (window.location && window.location.search) || "";
        if (/(?:^|[?&])tv=1(?:&|$)/i.test(query))
            return true;
        if (/(?:^|[?&])tv=0(?:&|$)/i.test(query))
            return false;
        return null;
    }
    const TV_BROWSER = tvBrowserDetected();
    const TV_DISPLAY_QUERY = tvDisplayQueryOverride();
    // Forced TV mode belongs to the URL that requested it. Do not remember it
    // across later normal visits, otherwise ?tv=1 can make the ordinary pond
    // silently stay in TV mode and hide interactive features such as cricket.
    const TV_DISPLAY_BROWSER = TV_DISPLAY_QUERY === false
        ? false
        : (TV_DISPLAY_QUERY === true || tvDisplayBrowserDetected());
    if (TV_BROWSER)
        document.body.classList.add("tv-browser");
    function enterTvDisplayMode() {
        if (!TV_DISPLAY_BROWSER)
            return;
        document.body.classList.add("tv-display-mode");
        if (tvChangeWeek)
            tvChangeWeek.hidden = true;
        applyWorldScale();
    }
    const loadingOverlay = document.getElementById("loadingOverlay");
    const loadingTitle = document.getElementById("loadingTitle");
    const loadingProgress = document.getElementById("loadingProgress");
    const WALK_LAYER_ROOT = "assets/duck/walk-layered";
    const HAIR_ROOT = "assets/duck/hair";
    const LEADER_HAIR_ROOT = `${HAIR_ROOT}/leader`;
    const HEADWEAR_ASSETS = {
        normal: {
            walk: "assets/duck/headwear/normal/walk.png",
            swim: {
                left: "assets/duck/headwear/normal/swim-left.png",
                right: "assets/duck/headwear/normal/swim-right.png"
            }
        },
        leader: {
            walk: "assets/duck/headwear/leader/walk.png",
            swim: {
                left: "assets/duck/headwear/leader/swim-left.png",
                right: "assets/duck/headwear/leader/swim-right.png"
            }
        },
        crown: {
            walk: "assets/duck/headwear/crown/walk.png",
            swim: {
                left: "assets/duck/headwear/crown/swim-left.png",
                right: "assets/duck/headwear/crown/swim-right.png"
            }
        }
    };
    const ROLE_ASSETS = {
        coach: {
            walk: "assets/duck/roles/coach/walk.png",
            swim: {
                left: "assets/duck/roles/coach/swim-left.png",
                right: "assets/duck/roles/coach/swim-right.png"
            }
        }
    };
    const FEMALE_ASSETS = {
        swimBodyRoot: "assets/duck/female/swim/body"
    };
    let PLAYER_PROFILES = [];
    let DUCK_EVENTS = [];
    let PLAYER_BY_ID = new Map();
    let DATA_WARNINGS = [];
    let dateRangeLoadToken = 0;
    let selectedWeekContext = null;
    let scoreboardMode = "leaderboard";
    let leaderboardRotationTimer = null;
    let leaderboardRotationIndex = 0;
    let leaderboardDisplayKey = "";
    let leaderboardDisplayEntries = [];
    const LEADERBOARD_ROTATION_MS = 4000;
    let currentLeaderPlayerIds = new Set();
    function playerById(playerId) {
        return PLAYER_BY_ID.get(playerId) || null;
    }
    function displayPlayerName(player) {
        if (!player)
            return "Unknown player";
        const nickname = String(player.nickname || "").trim();
        return nickname || player.name || "Unknown player";
    }
    function parseCsv(text) {
        const rows = [];
        let row = [];
        let field = "";
        let quoted = false;
        for (let i = 0; i < text.length; i++) {
            const char = text[i];
            if (quoted) {
                if (char === '"') {
                    if (text[i + 1] === '"') {
                        field += '"';
                        i += 1;
                    }
                    else {
                        quoted = false;
                    }
                }
                else {
                    field += char;
                }
                continue;
            }
            if (char === '"') {
                quoted = true;
            }
            else if (char === ",") {
                row.push(field);
                field = "";
            }
            else if (char === "\n") {
                row.push(field.replace(/\r$/, ""));
                rows.push(row);
                row = [];
                field = "";
            }
            else {
                field += char;
            }
        }
        if (field.length || row.length) {
            row.push(field.replace(/\r$/, ""));
            rows.push(row);
        }
        const nonEmpty = rows.filter(values => values.some(value => String(value).trim() !== ""));
        if (!nonEmpty.length)
            return [];
        const headers = nonEmpty[0].map(value => String(value).trim());
        return nonEmpty.slice(1).map(values => {
            const record = {};
            headers.forEach((header, index) => {
                var _a;
                record[header] = String((_a = values[index]) !== null && _a !== void 0 ? _a : "").trim();
            });
            return record;
        });
    }
    function csvBoolean(value) {
        return ["1", "true", "yes", "y"].includes(String(value || "").trim().toLowerCase());
    }
    async function fetchCsv(path) {
        const separator = path.includes("?") ? "&" : "?";
        const response = await fetch(`${path}${separator}v=${Date.now()}`, { cache: "no-store" });
        if (!response.ok)
            throw new Error(`Could not load ${path} (${response.status})`);
        return parseCsv(await response.text());
    }
    function normalisePlayerRow(row, index) {
        const id = String(row.playerId || row.id || "").trim();
        const name = String(row.name || "").trim();
        if (!id || !name) {
            DATA_WARNINGS.push(`players.csv row ${index + 2}: playerId and name are required.`);
            return null;
        }
        const presentation = row.presentation === "female" ? "female" : "male";
        const featherTone = FEATHER_TONES[row.featherTone] ? row.featherTone : "white";
        const build = BUILD_VARIANTS[row.build] ? row.build : "standard";
        const roles = [];
        if (csvBoolean(row.president))
            roles.push("president");
        if (csvBoolean(row.captain))
            roles.push("captain");
        if (csvBoolean(row.coach))
            roles.push("coach");
        const rawHair = String(row.hair || row.hairStyle || row.hairstyle || "").trim();
        const hair = canonicalHairKey(rawHair);
        if (rawHair && !hair) {
            DATA_WARNINGS.push(`players.csv row ${index + 2}: unknown hair ${rawHair}; using none.`);
        }
        const rawHeadwear = String(row.headwear || row.hat || "").trim();
        const playerHeadwear = canonicalPlayerHeadwear(rawHeadwear);
        if (rawHeadwear && !playerHeadwear) {
            DATA_WARNINGS.push(`players.csv row ${index + 2}: unknown headwear ${rawHeadwear}; using none.`);
        }
        const rawSwimAccessory = String(row.swimAccessory || "").trim();
        const swimAccessory = canonicalSwimAccessory(rawSwimAccessory);
        if (rawSwimAccessory && !swimAccessory) {
            DATA_WARNINGS.push(`players.csv row ${index + 2}: unknown swimAccessory ${rawSwimAccessory}; using none.`);
        }
        if (presentation === "female" && swimAccessory === "flamingo") {
            DATA_WARNINGS.push(`players.csv row ${index + 2}: flamingo currently fits the male model only; accessory ignored for this player.`);
        }
        return {
            id,
            name,
            nickname: String(row.nickname || "").trim(),
            presentation,
            featherTone: roles.includes("president") ? "white" : featherTone,
            build,
            roles,
            hair: hair || "none",
            playerHeadwear: playerHeadwear || "none",
            swimAccessory: swimAccessory || "none",
            eyewear: canonicalEyewear(row.eyewear)
        };
    }
    function canonicalEyewear(value) {
        return String(value || "").trim().toLowerCase() === "glasses" ? "glasses" : "none";
    }
    const EYEWEAR_ASSETS = {
        walk: "assets/duck/eyewear/GlassesWalking.png",
        left: "assets/duck/eyewear/GlassesSwimmingLeft.png",
        right: "assets/duck/eyewear/GlassesSwimmingRight.png"
    };
    function eyewearSrc(duck, phase, facing = "left") {
        if (canonicalEyewear(duck.dataset.eyewear) !== "glasses") return "";
        return phase === "walk" ? EYEWEAR_ASSETS.walk : EYEWEAR_ASSETS[facing === "right" ? "right" : "left"];
    }
    function canonicalSwimAccessory(value) {
        const raw = String(value || "").trim().toLowerCase();
        if (!raw || ["none", "no", "off"].includes(raw))
            return "none";
        if (["flamingo", "floatie", "flamingo-floatie"].includes(raw))
            return "flamingo";
        return "";
    }
    function normaliseCsvDate(value) {
        const raw = String(value || "").trim();
        if (!raw)
            return "";
        // Accept the production spreadsheet format used by the club (D/M/YYYY or
        // DD/MM/YYYY) as well as ISO YYYY-MM-DD, then normalise everything to ISO.
        let year;
        let month;
        let day;
        let match = raw.match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/);
        if (match) {
            year = Number(match[1]);
            month = Number(match[2]);
            day = Number(match[3]);
        }
        else {
            match = raw.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);
            if (!match)
                return "";
            day = Number(match[1]);
            month = Number(match[2]);
            year = Number(match[3]);
        }
        const candidate = new Date(year, month - 1, day, 12, 0, 0, 0);
        if (candidate.getFullYear() !== year ||
            candidate.getMonth() !== month - 1 ||
            candidate.getDate() !== day)
            return "";
        return `${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
    }
    function normaliseEventRow(row, index) {
        const playerId = String(row.playerId || "").trim();
        const rawDate = String(row.date || "").trim();
        const date = normaliseCsvDate(rawDate);
        if (!playerId || !date) {
            DATA_WARNINGS.push(`ducks.csv row ${index + 2}: valid date (D/M/YYYY, DD/MM/YYYY or YYYY-MM-DD) and playerId are required.`);
            return null;
        }
        if (!PLAYER_BY_ID.has(playerId)) {
            DATA_WARNINGS.push(`ducks.csv row ${index + 2}: unknown playerId ${playerId}.`);
            return null;
        }
        const requestedType = String(row.duckType || "standard").trim().toLowerCase();
        const duckType = DUCK_TYPES.includes(requestedType) ? requestedType : "standard";
        if (requestedType && requestedType !== duckType) {
            DATA_WARNINGS.push(`ducks.csv row ${index + 2}: unknown duckType ${requestedType}; using standard.`);
        }
        return {
            id: String(row.eventId || row.id || `${date}-${playerId}-${index + 1}`).trim(),
            playerId,
            date,
            team: String(row.team || "—").trim() || "—",
            duckType
        };
    }
    async function loadProductionData() {
        DATA_WARNINGS = [];
        if (status)
            status.textContent = "Loading player roster and duck events…";
        const playerRows = await fetchCsv("data/players.csv");
        const players = playerRows.map(normalisePlayerRow).filter(Boolean);
        const seenPlayers = new Set();
        PLAYER_PROFILES = players.filter(player => {
            if (seenPlayers.has(player.id)) {
                DATA_WARNINGS.push(`players.csv: duplicate playerId ${player.id}; later duplicate ignored.`);
                return false;
            }
            seenPlayers.add(player.id);
            return true;
        });
        PLAYER_BY_ID = new Map(PLAYER_PROFILES.map(player => [player.id, player]));
        const eventRows = await fetchCsv("data/ducks.csv");
        DUCK_EVENTS = eventRows.map(normaliseEventRow).filter(Boolean)
            .sort((a, b) => a.date.localeCompare(b.date) || a.id.localeCompare(b.id));
        if (!PLAYER_PROFILES.length)
            throw new Error("players.csv did not contain any valid player records.");
        const diagnostic = `${PLAYER_PROFILES.length} players • ${DUCK_EVENTS.length} duck events loaded${DATA_WARNINGS.length ? ` • ${DATA_WARNINGS.length} warning${DATA_WARNINGS.length === 1 ? "" : "s"}` : " • no rejected rows"}`;
        console.info(`Duck Pond data: ${diagnostic}`);
        if (DATA_WARNINGS.length)
            console.warn("Duck Pond data warnings", DATA_WARNINGS);
    }
    function playerEventsThrough(playerId, endIso = (selectedWeekContext === null || selectedWeekContext === void 0 ? void 0 : selectedWeekContext.end) || "9999-12-31") {
        return DUCK_EVENTS
            .filter(event => event.playerId === playerId && event.date <= endIso)
            .sort((a, b) => a.date.localeCompare(b.date) || a.id.localeCompare(b.id));
    }
    function formatClubDate(isoDate) {
        if (!isoDate)
            return "—";
        const [year, month, day] = isoDate.split("-").map(Number);
        return new Intl.DateTimeFormat("en-AU", { day: "numeric", month: "short", year: "numeric" })
            .format(new Date(year, month - 1, day));
    }
    function formatClubWeekRange(startIso, endIso) {
        if (!startIso || !endIso)
            return "—";
        const start = localDateFromIso(startIso);
        const end = localDateFromIso(endIso);
        const sameMonth = start.getMonth() === end.getMonth() && start.getFullYear() === end.getFullYear();
        const startText = new Intl.DateTimeFormat("en-AU", sameMonth
            ? { day: "numeric" }
            : { day: "numeric", month: "short" }).format(start);
        const endText = new Intl.DateTimeFormat("en-AU", { day: "numeric", month: "short", year: "numeric" }).format(end);
        return `${startText}–${endText}`;
    }
    function isoFromLocalDate(date) {
        const year = date.getFullYear();
        const month = String(date.getMonth() + 1).padStart(2, "0");
        const day = String(date.getDate()).padStart(2, "0");
        return `${year}-${month}-${day}`;
    }
    function localDateFromIso(isoDate) {
        const [year, month, day] = isoDate.split("-").map(Number);
        return new Date(year, month - 1, day, 12, 0, 0, 0);
    }
    function addLocalDays(isoDate, days) {
        const date = localDateFromIso(isoDate);
        date.setDate(date.getDate() + days);
        return isoFromLocalDate(date);
    }
    function mostRecentThursday(reference = new Date()) {
        const date = new Date(reference.getFullYear(), reference.getMonth(), reference.getDate(), 12, 0, 0, 0);
        const day = date.getDay();
        const daysSinceThursday = (day + 3) % 7;
        date.setDate(date.getDate() - daysSinceThursday);
        return isoFromLocalDate(date);
    }
    function weekContextForThursday(thursdayIso) {
        // The dropdown Thursday is the "as at" marker. Its playback window is the
        // complete club week immediately before it: Thursday through Wednesday.
        return {
            thursday: thursdayIso,
            start: addLocalDays(thursdayIso, -7),
            end: addLocalDays(thursdayIso, -1)
        };
    }
    function eventsThrough(endIso) {
        return [...DUCK_EVENTS]
            .filter(event => event.date <= endIso)
            .sort((a, b) => a.date.localeCompare(b.date) || a.id.localeCompare(b.id));
    }
    function leaderboardForEvents(events) {
        const totals = new Map();
        for (const event of events) {
            const player = playerById(event.playerId);
            if (!player)
                continue;
            const current = totals.get(player.id) || {
                player,
                count: 0,
                diamondCount: 0,
                goldenCount: 0,
                standardCount: 0,
                latestDate: ""
            };
            current.count += 1;
            if (event.duckType === "diamond")
                current.diamondCount += 1;
            else if (event.duckType === "golden")
                current.goldenCount += 1;
            else
                current.standardCount += 1;
            if (event.date > current.latestDate)
                current.latestDate = event.date;
            totals.set(player.id, current);
        }
        // Pond hierarchy: total ducks remains the primary measure. When players
        // have the same total, Diamond outranks Golden, which outranks Standard.
        // The comparison is lexicographic so ties remain genuine ties.
        const compareScore = (a, b) => b.count - a.count ||
            b.diamondCount - a.diamondCount ||
            b.goldenCount - a.goldenCount ||
            b.standardCount - a.standardCount;
        const sameScore = (a, b) => Boolean(a && b) &&
            a.count === b.count &&
            a.diamondCount === b.diamondCount &&
            a.goldenCount === b.goldenCount &&
            a.standardCount === b.standardCount;
        const leaders = [...totals.values()].sort((a, b) => compareScore(a, b) || displayPlayerName(a.player).localeCompare(displayPlayerName(b.player)));
        let previous = null;
        let previousRank = 0;
        leaders.forEach((leader, index) => {
            if (sameScore(leader, previous)) {
                leader.rank = previousRank;
            }
            else {
                leader.rank = index + 1;
                previousRank = leader.rank;
            }
            previous = leader;
        });
        return leaders;
    }
    function leaderboardHasActiveLeader(leaderboard) {
        const top = leaderboard === null || leaderboard === void 0 ? void 0 : leaderboard[0];
        if (!top)
            return false;
        // A pond made up solely of one Standard duck per player has no leader cap.
        // A player becomes a visible leader as soon as the top score has 2+ ducks,
        // or a Golden/Diamond duck breaks an otherwise one-duck tie.
        return top.count > 1 || top.diamondCount > 0 || top.goldenCount > 0;
    }
    function shortScoreName(name) {
        if (!name)
            return "—";
        const parts = name.trim().split(/\s+/);
        return parts.length > 1 ? parts[parts.length - 1].toUpperCase() : name.toUpperCase();
    }
    function currentLeaderboard() {
        if (!selectedWeekContext)
            return [];
        return leaderboardForEvents(eventsThrough(selectedWeekContext.end));
    }
    function renderScoreMini(element, label, text) {
        if (!element)
            return;
        element.replaceChildren();
        const rankNode = document.createElement("b");
        rankNode.textContent = String(label);
        const textNode = document.createElement("span");
        textNode.textContent = text;
        element.append(rankNode, textNode);
    }
    function scoreboardDuckType(type) {
        return String(type || "standard").replace(/^./, char => char.toUpperCase());
    }
    function fitScoreboardPrimary() {
        if (!liveScoreboard || !scoreboardPrimary)
            return;
        const entrant = scoreboardMode === "entrant";
        const maxSize = entrant ? 20 : scoreboardMode === "cricket" ? 32 : 27;
        const minSize = entrant ? 10 : scoreboardMode === "cricket" ? 15 : 20;
        scoreboardPrimary.style.fontSize = `${maxSize}px`;
        scoreboardPrimary.style.lineHeight = entrant ? "1.02" : "1.05";
        // Measure in the unscaled world DOM and progressively reduce only when
        // a long entrant name or large count would otherwise clip the board.
        let size = maxSize;
        while (size > minSize && (scoreboardPrimary.scrollWidth > scoreboardPrimary.clientWidth + 1 ||
            scoreboardPrimary.scrollHeight > scoreboardPrimary.clientHeight + 1)) {
            size -= 1;
            scoreboardPrimary.style.fontSize = `${size}px`;
        }
    }
    // Keep the artwork's three-row scoreboard intact. Only genuine first-place
    // ties exceeding its capacity rotate; the full standings live in the panel.
    function stopLeaderboardRotation() {
        if (leaderboardRotationTimer !== null) {
            clearInterval(leaderboardRotationTimer);
            leaderboardRotationTimer = null;
        }
        leaderboardRotationIndex = 0;
        leaderboardDisplayKey = "";
        leaderboardDisplayEntries = [];
        if (liveScoreboard)
            liveScoreboard.removeAttribute("data-rotating");
    }
    function renderLeaderboardRows() {
        const entries = leaderboardDisplayEntries;
        const rotating = entries.length > scoreboardMinis.length;
        scoreboardMinis.forEach((element, index) => {
            const leader = entries[rotating ? (leaderboardRotationIndex + index) % entries.length : index];
            renderScoreMini(element, leader ? leader.rank : index + 1,
                leader ? `${shortScoreName(displayPlayerName(leader.player))} • ${leader.count}` : "—");
        });
    }
    function showLeaderboardScoreboard() {
        const previousMode = scoreboardMode;
        scoreboardMode = "leaderboard";
        if (liveScoreboard)
            liveScoreboard.setAttribute("data-mode", "leaderboard");
        const leaders = currentLeaderboard();
        const jointLeaders = leaders.filter(leader => leader.rank === 1);
        const rotating = jointLeaders.length > scoreboardMinis.length;
        const displayed = rotating ? jointLeaders : leaders.slice(0, scoreboardMinis.length);
        // Count updates must not reset the rotation or reconstruct unchanged rows.
        const displayKey = JSON.stringify([selectedWeekContext && selectedWeekContext.end,
            displayed.map(leader => [leader.player.id, displayPlayerName(leader.player), leader.rank, leader.count]), rotating]);
        if (scoreboardLabel)
            scoreboardLabel.textContent = "POND LEADERS";
        if (scoreboardPrimary)
            scoreboardPrimary.textContent = `${ducks.size} DUCK${ducks.size === 1 ? "" : "S"}`;
        if (scoreboardSecondary)
            scoreboardSecondary.textContent = rotating ? `${jointLeaders.length} JOINT LEADERS` : "";
        fitScoreboardPrimary();
        if (previousMode !== "leaderboard" || displayKey !== leaderboardDisplayKey) {
            stopLeaderboardRotation();
            leaderboardDisplayKey = displayKey;
            leaderboardDisplayEntries = displayed;
            if (liveScoreboard && rotating)
                liveScoreboard.setAttribute("data-rotating", "true");
            renderLeaderboardRows();
            if (rotating) {
                leaderboardRotationTimer = setInterval(() => {
                    if (scoreboardMode !== "leaderboard" || document.hidden)
                        return;
                    // Advance one place per tick: every leader has equal exposure,
                    // all three rows stay filled and every name appears each cycle.
                    leaderboardRotationIndex = (leaderboardRotationIndex + 1) % leaderboardDisplayEntries.length;
                    renderLeaderboardRows();
                }, LEADERBOARD_ROTATION_MS);
            }
        }
        if (scoreboardPanel && !scoreboardPanel.hidden)
            renderScoreboardPanel(leaders);
    }
    function showEntrantScoreboard(player, event, position, total) {
        stopLeaderboardRotation();
        scoreboardMode = "entrant";
        liveScoreboard === null || liveScoreboard === void 0 ? void 0 : liveScoreboard.setAttribute("data-mode", "entrant");
        if (scoreboardLabel)
            scoreboardLabel.textContent = "NOW ENTERING";
        if (scoreboardPrimary)
            scoreboardPrimary.textContent = player ? displayPlayerName(player) : "Unknown duck";
        if (scoreboardSecondary)
            scoreboardSecondary.textContent = `WEEK ENTRANT ${position}/${total}`;
        fitScoreboardPrimary();
        renderScoreMini(scoreboardMinis[0], "TEAM", (event === null || event === void 0 ? void 0 : event.team) || "—");
        renderScoreMini(scoreboardMinis[1], "DATE", formatClubDate(event === null || event === void 0 ? void 0 : event.date));
        renderScoreMini(scoreboardMinis[2], "TYPE", scoreboardDuckType(event === null || event === void 0 ? void 0 : event.duckType));
    }
    function renderScoreboardPanel(leaders = currentLeaderboard()) {
        if (panelDuckCount)
            panelDuckCount.textContent = String(ducks.size);
        if (panelWeekLabel && selectedWeekContext) {
            panelWeekLabel.textContent = `${formatClubDate(selectedWeekContext.start)}–${formatClubDate(selectedWeekContext.end)}`;
        }
        if (!panelLeaderboard)
            return;
        const scrollTop = panelLeaderboard.scrollTop;
        const rows = document.createDocumentFragment();
        leaders.forEach(leader => {
            const li = document.createElement("li");
            const medal = document.createElement("span");
            const medalClass = { 1: "gold", 2: "silver", 3: "bronze" }[leader.rank] || "unplaced";
            medal.className = `medal ${medalClass}`;
            medal.textContent = String(leader.rank);
            medal.setAttribute("aria-label", `Rank ${leader.rank}`);
            const player = document.createElement("div");
            player.className = "leaderboard-player";
            const name = document.createElement("strong");
            name.textContent = displayPlayerName(leader.player);
            const breakdown = document.createElement("span");
            breakdown.className = "leaderboard-breakdown";
            [["diamond", leader.diamondCount], ["golden", leader.goldenCount], ["standard", leader.standardCount]].forEach(([type, count]) => {
                if (!count)
                    return;
                const item = document.createElement("span");
                item.className = `leaderboard-type ${type}`;
                item.setAttribute("aria-label", `${count} ${type} duck${count === 1 ? "" : "s"}`);
                item.title = `${count} ${type} duck${count === 1 ? "" : "s"}`;
                const icon = document.createElement("span");
                icon.className = "leaderboard-type-icon";
                icon.setAttribute("aria-hidden", "true");
                const image = document.createElement("img");
                image.src = swimBodySrc(type, "white");
                image.alt = "";
                icon.appendChild(image);
                const amount = document.createElement("span");
                amount.className = "leaderboard-type-count";
                amount.textContent = String(count);
                item.append(icon, amount);
                breakdown.appendChild(item);
            });
            player.append(name, breakdown);
            const count = document.createElement("span");
            count.className = "leaderboard-total";
            count.textContent = `${leader.count} duck${leader.count === 1 ? "" : "s"}`;
            li.append(medal, player, count);
            rows.appendChild(li);
        });
        if (!leaders.length) {
            const empty = document.createElement("li");
            empty.className = "leaderboard-empty";
            empty.textContent = "No ducks recorded through this club week.";
            rows.appendChild(empty);
        }
        panelLeaderboard.replaceChildren(rows);
        panelLeaderboard.scrollTop = scrollTop;
    }
    function closeLeaderboardPanel(restoreFocus = true) {
        if (!scoreboardPanel || scoreboardPanel.hidden)
            return;
        scoreboardPanel.hidden = true;
        if (liveScoreboard) {
            liveScoreboard.setAttribute("aria-expanded", "false");
            if (restoreFocus)
                liveScoreboard.focus();
        }
    }
    function normalizedRoles(roles = [], clubRole = "player") {
        const values = Array.isArray(roles) ? roles : [roles];
        const safe = new Set(values.filter(role => ["president", "captain", "coach"].includes(role)));
        if (clubRole === "president")
            safe.add("president");
        return [...safe];
    }
    function duckHasRole(duck, role) {
        if (!duck || !role)
            return false;
        return (duck.dataset.roles || "")
            .split(",")
            .filter(Boolean)
            .includes(role);
    }
    function coachWhistleSrc(phase, facing = "left") {
        if (phase === "walk")
            return ROLE_ASSETS.coach.walk;
        return facing === "right" ? ROLE_ASSETS.coach.swim.right : ROLE_ASSETS.coach.swim.left;
    }
    function walkBodySrc(featherTone, presentation = "male") {
        const safeTone = FEATHER_TONES[featherTone] ? featherTone : "white";
        const safePresentation = presentation === "female" ? "female" : "male";
        return `${WALK_LAYER_ROOT}/${safePresentation}/body-${safeTone}.png`;
    }
    function walkShirtSrc(duckType, presentation = "male") {
        const safeType = DUCK_TYPES.includes(duckType) ? duckType : "standard";
        const safePresentation = presentation === "female" ? "female" : "male";
        return `${WALK_LAYER_ROOT}/${safePresentation}/shirt-${safeType}.png`;
    }
    function walkWingSrc(which, featherTone, presentation = "male") {
        const safeTone = FEATHER_TONES[featherTone] ? featherTone : "white";
        const safePresentation = presentation === "female" ? "female" : "male";
        return `${WALK_LAYER_ROOT}/${safePresentation}/wing-${which}-${safeTone}.png`;
    }
    function walkLegSrc(which, featherTone) {
        const safeTone = FEATHER_TONES[featherTone] ? featherTone : "white";
        if (which === "rear")
            return `${WALK_LAYER_ROOT}/shared/leg-rear.png`;
        return `${WALK_LAYER_ROOT}/shared/leg-front-${safeTone}.png`;
    }
    function walkFaceSrc(faceName, featherTone = "white") {
        const safeFace = ["neutral", "sad", "angry", "surprised", "nervous", "neutral-blink", "sad-blink"].includes(faceName)
            ? faceName
            : "neutral";
        const safeTone = FEATHER_TONES[featherTone] ? featherTone : "white";
        if (safeFace === "sad" || safeFace === "nervous") {
            return `${WALK_LAYER_ROOT}/faces/${safeFace}-${safeTone}.png`;
        }
        // v0.97: use the corrected shared blink artwork exactly as supplied.
        // Neutral and sad blink PNGs are not feather-tone variants and are not recoloured.
        return `${WALK_LAYER_ROOT}/faces/${safeFace}.png`;
    }
    const FLAMINGO_ASSETS = {
        walk: "assets/duck/accessories/flamingo/MaleFlamingoWalk.png",
        swim: "assets/duck/accessories/flamingo/MaleFlamingoSwim.png",
        wakes: {
            standard: "assets/duck/accessories/flamingo/RippleStandardFlamingo.png",
            golden: "assets/duck/accessories/flamingo/RippleGoldenFlamingo.png",
            diamond: "assets/duck/accessories/flamingo/RippleDiamondFlamingo.png"
        }
    };
    const SNAKE_ASSETS = {
        closed: "assets/events/snake/snake-peek-closed.png",
        open: "assets/events/snake/snake-peek-open.png",
        strike: "assets/events/snake/snake-strike.png"
    };
    const FIGHT_ASSETS = {
        bat: "assets/events/fight/bat.png",
        maniacal: "assets/duck/swim/face/face-maniacal.png"
    };
    let fightBusy = false;
    let armedFightDuck = null;
    let armedFightTimer = null;
    let randomFightTimer = null;
    let randomFightNextEligibleAt = Infinity;
    const FIGHT_CHALLENGE_WINDOW_MS = 2500;
    const FIGHT_DOUBLE_TAP_MS = 300;
    const NORMAL_TAP_SCOOT_DELAY_MS = 280;
    const FIGHT_TAP_MAX_DISTANCE = 15.5;
    const RANDOM_FIGHT_MIN_DUCKS = 6;
    const RANDOM_FIGHT_COOLDOWN_MS = 75000;
    // v0.133: the bat image is cropped to its visible bounds. Every ready/clash
    // transform is now expressed relative to the bat's own grip point, never in
    // rendered-screen pixels. The grip stays locked to the fight arm's canonical
    // wing-tip anchor while the existing swim-stack mirror supplies the opposite
    // fighter automatically.
    const FIGHT_BAT_POSE = {
        hidden: "translate(-50%, 140%) rotate(90deg) scale(.90)",
        drawMid: "translate(-50%, 42%) rotate(112deg) scale(.96)",
        ready: "translate(-50%, -29.2%) rotate(136deg)",
        attackHigh: "translate(-50%, -29.2%) rotate(112deg)",
        attackRecover: "translate(-50%, -29.2%) rotate(134deg)",
        defendHigh: "translate(-50%, -29.2%) rotate(154deg)",
        defendRecover: "translate(-50%, -29.2%) rotate(136deg)",
        loserDrop: "translate(-50%, 78%) rotate(112deg) scale(.92)",
        victory: "translate(-50%, -29.2%) rotate(136deg)",
        victoryDrop: "translate(-50%, 78%) rotate(118deg) scale(.92)"
    };
    // v0.122: the snake attacks along the bank, so use an elongated leftward
    // corridor rather than a small circular target. A slightly broader panic
    // zone catches ducks that visually sit in the strike line, including those
    // close to the reeds. Coordinates use the pond percentage motion system.
    const SNAKE_THREAT_POINT = { x: 75.5, y: 69.0 };
    const SNAKE_ENGAGE_RADIUS_X = 11.5;
    const SNAKE_ENGAGE_RADIUS_Y = 7.5;
    const SNAKE_PANIC_POINT = { x: 74.0, y: 69.0 };
    const SNAKE_PANIC_RADIUS_X = 14.5;
    const SNAKE_PANIC_RADIUS_Y = 9.0;
    function duckHasFlamingo(duck) {
        var _a, _b;
        return ((_a = duck === null || duck === void 0 ? void 0 : duck.dataset) === null || _a === void 0 ? void 0 : _a.presentation) === "male" && ((_b = duck === null || duck === void 0 ? void 0 : duck.dataset) === null || _b === void 0 ? void 0 : _b.swimAccessory) === "flamingo";
    }
    const SWIM_ASSETS = {
        bodyRoot: "assets/duck/swim/body",
        wingRoot: "assets/duck/swim/wing",
        sadFaceRoot: "assets/duck/swim/face",
        faces: {
            neutral: "assets/duck/swim/face/face-neutral.png",
            sad: "assets/duck/swim/face/face-sad-white.png",
            surprised: "assets/duck/swim/face/face-surprised.png",
            angry: "assets/duck/swim/face/face-angry.png",
            maniacal: FIGHT_ASSETS.maniacal
        },
        blinks: {
            neutral: "assets/duck/swim/face/face-neutral-blink.png",
            sadRoot: "assets/duck/swim/face"
        },
        wakes: {
            standard: "assets/effects/wake/wake-standard.png",
            golden: "assets/effects/wake/wake-golden.png",
            diamond: "assets/effects/wake/wake-diamond.png"
        }
    };
    function swimBodySrc(duckType, featherTone, presentation = "male") {
        const safeType = DUCK_TYPES.includes(duckType) ? duckType : "standard";
        const safeTone = FEATHER_TONES[featherTone] ? featherTone : "white";
        if (presentation === "female") {
            return `${FEMALE_ASSETS.swimBodyRoot}/body-${safeType}-${safeTone}.png`;
        }
        return `${SWIM_ASSETS.bodyRoot}/body-${safeType}-${safeTone}.png`;
    }
    function swimWakeSrc(duck) {
        var _a;
        const type = DUCK_TYPES.includes((_a = duck === null || duck === void 0 ? void 0 : duck.dataset) === null || _a === void 0 ? void 0 : _a.duckType) ? duck.dataset.duckType : "standard";
        if (duckHasFlamingo(duck))
            return FLAMINGO_ASSETS.wakes[type] || FLAMINGO_ASSETS.wakes.standard;
        return SWIM_ASSETS.wakes[type] || SWIM_ASSETS.wakes.standard;
    }
    function swimWingSrc(which, featherTone, presentation = "male") {
        const safeTone = FEATHER_TONES[featherTone] ? featherTone : "white";
        if (presentation === "female") {
            return `assets/duck/swim/wing-female/wing-${which}-${safeTone}.png`;
        }
        return `${SWIM_ASSETS.wingRoot}/wing-${which}-${safeTone}.png`;
    }
    function resolvedHeadwear(duck) {
        // Role priority is deliberate: the president's crown always wins, even
        // if that player also happens to be the current duck leader. The leader
        // cap overrides any normal player-selected cap.
        if (duckHasRole(duck, "president"))
            return "crown";
        if (duck.dataset.isLeader === "true")
            return "leader";
        return duck.dataset.playerHeadwear === "cap" ? "normal" : "none";
    }
    function headwearSrc(duck, phase, facing = "left") {
        const headwear = resolvedHeadwear(duck);
        duck.dataset.headwear = headwear;
        if (headwear === "none")
            return "";
        const assets = HEADWEAR_ASSETS[headwear] || HEADWEAR_ASSETS.normal;
        if (phase === "walk")
            return assets.walk;
        return facing === "right" ? assets.swim.right : assets.swim.left;
    }
    const DUCK_TYPES = ["standard", "golden", "diamond"];
    const FEATHER_TONES = {
        white: { label: "White" },
        yellow: { label: "Yellow" },
        lightBrown: { label: "Light Brown" },
        darkBrown: { label: "Dark Brown" }
    };
    const FEATHER_TONE_KEYS = ["white", "yellow", "lightBrown", "darkBrown"];
    const BUILD_VARIANTS = {
        standard: { label: "Standard", scaleX: 1.00, scaleY: 1.00 },
        short: { label: "Short", scaleX: .95, scaleY: .90 },
        beanpole: { label: "Tall & Skinny", scaleX: .82, scaleY: 1.25 },
        stocky: { label: "Stocky", scaleX: 1.12, scaleY: .97 },
        big: { label: "Big", scaleX: 1.16, scaleY: 1.08 }
    };
    const HAIR_STYLE_LABELS = {
        buzz: "Buzz Cut",
        short: "Short",
        part: "Part",
        mullet: "Mullet",
        ponytail: "Ponytail",
        unkept: "Unkept"
    };
    const HAIR_COLOR_LABELS = {
        black: "Black",
        blonde: "Blonde",
        brown: "Brown",
        red: "Red",
        gray: "Gray"
    };
    const HAIR_STYLES_WITH_COLOUR = ["short", "part", "mullet", "ponytail", "unkept"];
    const HAIR_KEYS = [
        "none",
        "buzz",
        ...HAIR_STYLES_WITH_COLOUR.flatMap(style => Object.keys(HAIR_COLOR_LABELS).map(colour => `${style}-${colour}`))
    ];
    function canonicalHairKey(value) {
        const raw = String(value || "").trim();
        if (!raw)
            return "none";
        const withBoundaries = raw
            .replace(/([a-z])([A-Z])/g, "$1-$2")
            .replace(/&/g, " and ")
            .toLowerCase();
        const normalized = withBoundaries
            .replace(/[^a-z0-9]+/g, "-")
            .replace(/^-+|-+$/g, "");
        if (!normalized || ["none", "no-hair", "bald"].includes(normalized))
            return "none";
        const compact = normalized.replace(/-/g, "");
        if (normalized === "buzz" || compact === "buzz")
            return "buzz";
        for (const style of HAIR_STYLES_WITH_COLOUR) {
            for (const colour of Object.keys(HAIR_COLOR_LABELS)) {
                const key = `${style}-${colour}`;
                if (normalized === key || compact === `${style}${colour}`)
                    return key;
            }
        }
        return "";
    }
    function hairLabel(hairKey) {
        const key = canonicalHairKey(hairKey);
        if (!key || key === "none")
            return "No hair";
        if (key === "buzz")
            return HAIR_STYLE_LABELS.buzz;
        const [style, colour] = key.split("-");
        return `${HAIR_STYLE_LABELS[style] || style} ${HAIR_COLOR_LABELS[colour] || colour}`;
    }
    function hairStem(hairKey) {
        const key = canonicalHairKey(hairKey);
        if (!key || key === "none")
            return "";
        if (key === "buzz")
            return "Buzz";
        const [style, colour] = key.split("-");
        const stylePart = style.charAt(0).toUpperCase() + style.slice(1);
        const colourPart = colour.charAt(0).toUpperCase() + colour.slice(1);
        return `${stylePart}${colourPart}`;
    }
    function walkHairSrc(hairKey) {
        const stem = hairStem(hairKey);
        return stem ? `${HAIR_ROOT}/walk/${stem}.png` : "";
    }
    function swimHairSrc(hairKey) {
        const stem = hairStem(hairKey);
        return stem ? `${HAIR_ROOT}/swim/${stem}Swim.png` : "";
    }
    function leaderHairSrc(hairKey, phase) {
        const key = canonicalHairKey(hairKey);
        if (!key || key === "none" || key === "buzz")
            return "";
        const [style] = key.split("-");
        if (!["part", "mullet", "ponytail"].includes(style))
            return "";
        const stem = hairStem(key);
        if (!stem)
            return "";
        return phase === "walk"
            ? `${LEADER_HAIR_ROOT}/walk/${stem}Hat.png`
            : `${LEADER_HAIR_ROOT}/swim/${stem}HatSwim.png`;
    }
    function visualHairSrc(duck, phase) {
        const headwear = resolvedHeadwear(duck);
        // Only the three deliberately redrawn styles remain visible beneath the
        // mandatory yellow leader cap. All other leader hair is suppressed.
        if (headwear === "leader")
            return leaderHairSrc(duck.dataset.hair, phase);
        return phase === "walk" ? walkHairSrc(duck.dataset.hair) : swimHairSrc(duck.dataset.hair);
    }
    function canonicalPlayerHeadwear(value) {
        const normalized = String(value || "").trim().toLowerCase();
        if (!normalized || normalized === "none" || normalized === "no" || normalized === "off")
            return "none";
        if (["cap", "hat", "normal", "clubcap", "club-cap", "tcc-cap"].includes(normalized))
            return "cap";
        return "";
    }
    function swimFaceSrc(faceName, featherTone) {
        const safeTone = FEATHER_TONES[featherTone] ? featherTone : "white";
        if (faceName === "sad") {
            return `${SWIM_ASSETS.sadFaceRoot}/face-sad-${safeTone}.png`;
        }
        return SWIM_ASSETS.faces[faceName] || SWIM_ASSETS.faces.neutral;
    }
    function swimBlinkSrc(faceName, featherTone) {
        const safeTone = FEATHER_TONES[featherTone] ? featherTone : "white";
        if (faceName === "sad") {
            return `${SWIM_ASSETS.blinks.sadRoot}/face-sad-blink-${safeTone}.png`;
        }
        return SWIM_ASSETS.blinks.neutral;
    }
    function splashFrameSrc(duckType, frameNumber) {
        const safeType = DUCK_TYPES.includes(duckType) ? duckType : "standard";
        return `assets/effects/splash/${safeType}/splash-${String(frameNumber).padStart(2, "0")}.png`;
    }
    // Keep strong references to decoded production sprites for the lifetime of
    // the page. GitHub Pages can otherwise expose a one-frame cold-load gap
    // the first time a walk/swim/splash/accessory variant is requested.
    const PRELOADED_IMAGES = new Map();
    function addHeadwearAssets(urls, headwear) {
        if (!headwear || headwear === "none")
            return;
        const assets = HEADWEAR_ASSETS[headwear];
        if (!assets)
            return;
        urls.add(assets.walk);
        urls.add(assets.swim.left);
        urls.add(assets.swim.right);
    }
    function playerHeadwearKind(player, isLeader = false) {
        if (((player === null || player === void 0 ? void 0 : player.roles) || []).includes("president"))
            return "crown";
        if (isLeader)
            return "leader";
        return (player === null || player === void 0 ? void 0 : player.playerHeadwear) === "cap" ? "normal" : "none";
    }
    function addCommonSceneAssets(urls) {
        [
            "assets/scene/background.png",
            "assets/scene/foreground-near-bank.png",
            "assets/scene/foreground-reeds.png",
            "assets/scene/pier-foreground.png",
            "assets/events/cricket/NewBall100x100.png",
            "assets/events/cricket/ScuffedBall100x100.png",
            "assets/gangnam/DoorCavity.png",
            "assets/gangnam/Verandah.png",
            "assets/gangnam/FrontWingGangnam.png",
            "assets/gangnam/RearWingGangnam.png",
            "assets/gangnam/FrontLegGangnam.png",
            "assets/gangnam/RearLegGangnam.png",
            "assets/gangnam/GlassesWalkingAviators.png",
            "assets/gangnam/HipWingGangnam.png",
            SWIM_ASSETS.faces.neutral,
            SWIM_ASSETS.faces.surprised,
            SWIM_ASSETS.faces.angry,
            SWIM_ASSETS.faces.maniacal,
            SWIM_ASSETS.blinks.neutral,
            walkFaceSrc("neutral"),
            walkFaceSrc("angry"),
            walkFaceSrc("surprised"),
            walkFaceSrc("neutral-blink"),
            walkFaceSrc("sad-blink")
        ].forEach(url => urls.add(url));
    }
    function addSwimAssetsForEvent(urls, event, player, leaderIds) {
        if (!event || !player)
            return;
        const tone = FEATHER_TONES[player.featherTone] ? player.featherTone : "white";
        const presentation = player.presentation === "female" ? "female" : "male";
        const type = DUCK_TYPES.includes(event.duckType) ? event.duckType : "standard";
        const isLeader = leaderIds.has(player.id);
        const headwear = playerHeadwearKind(player, isLeader);
        urls.add(swimBodySrc(type, tone, presentation));
        urls.add(swimWingSrc("front", tone, presentation));
        urls.add(swimWingSrc("back", tone, presentation));
        if (presentation === "male" && player.swimAccessory === "flamingo") {
            urls.add(FLAMINGO_ASSETS.swim);
            urls.add(FLAMINGO_ASSETS.wakes[type]);
        }
        else {
            urls.add(SWIM_ASSETS.wakes[type]);
        }
        if (player.eyewear === "glasses") {
            urls.add(EYEWEAR_ASSETS.left);
            urls.add(EYEWEAR_ASSETS.right);
        }
        urls.add(swimFaceSrc("sad", tone));
        urls.add(swimBlinkSrc("sad", tone));
        if (headwear === "leader") {
            const specialLeaderHair = leaderHairSrc(player.hair, "swim");
            if (specialLeaderHair)
                urls.add(specialLeaderHair);
        }
        else {
            const hair = swimHairSrc(player.hair);
            if (hair)
                urls.add(hair);
        }
        addHeadwearAssets(urls, headwear);
        if ((player.roles || []).includes("coach")) {
            urls.add(ROLE_ASSETS.coach.swim.left);
            urls.add(ROLE_ASSETS.coach.swim.right);
        }
    }
    function addWalkAssetsForEvent(urls, event, player, leaderIds) {
        if (!event || !player)
            return;
        const tone = FEATHER_TONES[player.featherTone] ? player.featherTone : "white";
        const presentation = player.presentation === "female" ? "female" : "male";
        const type = DUCK_TYPES.includes(event.duckType) ? event.duckType : "standard";
        const isLeader = leaderIds.has(player.id);
        const headwear = playerHeadwearKind(player, isLeader);
        urls.add(walkBodySrc(tone, presentation));
        urls.add(walkShirtSrc(type, presentation));
        urls.add(walkWingSrc("front", tone, presentation));
        urls.add(walkWingSrc("rear", tone, presentation));
        urls.add(walkLegSrc("front", tone));
        urls.add(walkLegSrc("rear", tone));
        if (player.eyewear === "glasses") urls.add(EYEWEAR_ASSETS.walk);
        urls.add(walkFaceSrc("sad", tone));
        urls.add(walkFaceSrc("nervous", tone));
        if (presentation === "male" && player.swimAccessory === "flamingo")
            urls.add(FLAMINGO_ASSETS.walk);
        if (headwear === "leader") {
            const specialLeaderHair = leaderHairSrc(player.hair, "walk");
            if (specialLeaderHair)
                urls.add(specialLeaderHair);
        }
        else {
            const hair = walkHairSrc(player.hair);
            if (hair)
                urls.add(hair);
        }
        addHeadwearAssets(urls, headwear);
        if ((player.roles || []).includes("coach"))
            urls.add(ROLE_ASSETS.coach.walk);
        for (let frame = 1; frame <= 4; frame++)
            urls.add(splashFrameSrc(type, frame));
    }
    function productionImageManifest(context = null) {
        // Startup now blocks only on assets required to render the currently
        // selected pond/week. The remainder are warmed quietly after startup.
        if (context) {
            const urls = new Set();
            addCommonSceneAssets(urls);
            const pondEvents = DUCK_EVENTS.filter(event => event.date <= context.end);
            const weekEvents = pondEvents.filter(event => event.date >= context.start);
            const leaderboard = leaderboardForEvents(pondEvents);
            const leaderIds = new Set(leaderboardHasActiveLeader(leaderboard)
                ? leaderboard.filter(entry => entry.rank === 1).map(entry => entry.player.id)
                : []);
            for (const event of pondEvents) {
                addSwimAssetsForEvent(urls, event, playerById(event.playerId), leaderIds);
            }
            for (const event of weekEvents) {
                addWalkAssetsForEvent(urls, event, playerById(event.playerId), leaderIds);
            }
            return [...urls].filter(Boolean);
        }
        // Full production manifest retained for low-priority background warming
        // without slowing the first usable paint.
        const urls = new Set();
        addCommonSceneAssets(urls);
        for (const headwear of Object.values(HEADWEAR_ASSETS)) {
            urls.add(headwear.walk);
            urls.add(headwear.swim.left);
            urls.add(headwear.swim.right);
        }
        Object.values(EYEWEAR_ASSETS).forEach(url => urls.add(url));
        urls.add(FLAMINGO_ASSETS.walk);
        urls.add(FLAMINGO_ASSETS.swim);
        for (const wake of Object.values(FLAMINGO_ASSETS.wakes))
            urls.add(wake);
        // Snake and duel artwork warm in the background after the first usable paint.
        Object.values(SNAKE_ASSETS).forEach(url => urls.add(url));
        Object.values(FIGHT_ASSETS).forEach(url => urls.add(url));
        urls.add(ROLE_ASSETS.coach.walk);
        urls.add(ROLE_ASSETS.coach.swim.left);
        urls.add(ROLE_ASSETS.coach.swim.right);
        for (const duckType of DUCK_TYPES) {
            urls.add(SWIM_ASSETS.wakes[duckType]);
            for (let frame = 1; frame <= 4; frame++)
                urls.add(splashFrameSrc(duckType, frame));
            for (const featherTone of FEATHER_TONE_KEYS) {
                for (const presentation of ["male", "female"]) {
                    urls.add(walkBodySrc(featherTone, presentation));
                    urls.add(walkShirtSrc(duckType, presentation));
                    urls.add(walkWingSrc("front", featherTone, presentation));
                    urls.add(walkWingSrc("rear", featherTone, presentation));
                }
                urls.add(walkLegSrc("front", featherTone));
                urls.add(walkLegSrc("rear", featherTone));
                urls.add(walkFaceSrc("sad", featherTone));
                urls.add(walkFaceSrc("nervous", featherTone));
                urls.add(swimBodySrc(duckType, featherTone));
                urls.add(swimBodySrc(duckType, featherTone, "female"));
            }
        }
        for (const featherTone of FEATHER_TONE_KEYS) {
            urls.add(swimWingSrc("front", featherTone));
            urls.add(swimWingSrc("back", featherTone));
            urls.add(swimWingSrc("front", featherTone, "female"));
            urls.add(swimWingSrc("back", featherTone, "female"));
            urls.add(swimFaceSrc("sad", featherTone));
            urls.add(swimBlinkSrc("sad", featherTone));
        }
        for (const hairKey of HAIR_KEYS) {
            urls.add(walkHairSrc(hairKey));
            urls.add(swimHairSrc(hairKey));
            urls.add(leaderHairSrc(hairKey, "walk"));
            urls.add(leaderHairSrc(hairKey, "swim"));
        }
        return [...urls].filter(Boolean);
    }
    const PRELOAD_CONCURRENCY = 6;
    const PRELOAD_ATTEMPTS = 3;
    const PRELOAD_LOAD_TIMEOUT_MS = 12000;
    const PRELOAD_DECODE_TIMEOUT_MS = 7000;
    function promiseWithTimeout(promise, timeoutMs, message) {
        let timer = null;
        return Promise.race([
            promise,
            new Promise((_, reject) => {
                timer = setTimeout(() => reject(new Error(message)), timeoutMs);
            })
        ]).finally(() => {
            if (timer)
                clearTimeout(timer);
        });
    }
    async function loadAndDecodeImageOnce(url) {
        const image = new Image();
        image.decoding = "async";
        image.loading = "eager";
        await promiseWithTimeout(new Promise((resolve, reject) => {
            image.addEventListener("load", resolve, { once: true });
            image.addEventListener("error", () => reject(new Error(`Image failed to load: ${url}`)), { once: true });
            image.src = url;
        }), PRELOAD_LOAD_TIMEOUT_MS, `Image load timed out: ${url}`);
        if (!image.naturalWidth || !image.naturalHeight) {
            throw new Error(`Image loaded without dimensions: ${url}`);
        }
        // Safari/iOS can occasionally leave decode() pending when a large number
        // of images are requested together. The bounded queue below avoids that
        // pressure; this timeout guarantees one sprite can never wedge the whole
        // page at (for example) 92/99 forever.
        if (typeof image.decode === "function") {
            try {
                await promiseWithTimeout(image.decode(), PRELOAD_DECODE_TIMEOUT_MS, `Image decode timed out: ${url}`);
            }
            catch (decodeError) {
                // A completed image with valid dimensions is still safe to retain.
                // Give the browser two paint turns to finish its internal decode work.
                await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
                if (!image.complete || !image.naturalWidth || !image.naturalHeight) {
                    throw decodeError;
                }
            }
        }
        return image;
    }
    async function preloadAndDecodeImage(url) {
        if (PRELOADED_IMAGES.has(url))
            return PRELOADED_IMAGES.get(url);
        let lastError = null;
        for (let attempt = 1; attempt <= PRELOAD_ATTEMPTS; attempt++) {
            try {
                const image = await loadAndDecodeImageOnce(url);
                PRELOADED_IMAGES.set(url, image);
                return image;
            }
            catch (error) {
                lastError = error;
                if (attempt < PRELOAD_ATTEMPTS) {
                    await sleep(180 * attempt);
                }
            }
        }
        throw lastError || new Error(`Image failed to preload: ${url}`);
    }
    function setWeekSelectEnabled(enabled) {
        if (weekSelect)
            weekSelect.disabled = !enabled;
    }
    function loadingPercent(done, total) {
        if (!total)
            return 100;
        return Math.max(0, Math.min(100, Math.round((done / total) * 100)));
    }
    async function preloadManifest(manifest, { showProgress = false, concurrency = PRELOAD_CONCURRENCY } = {}) {
        const pending = manifest.filter(url => url && !PRELOADED_IMAGES.has(url));
        if (!pending.length) {
            if (showProgress && loadingProgress)
                loadingProgress.textContent = "100%";
            return [];
        }
        let cursor = 0;
        let completed = 0;
        const failures = [];
        async function worker() {
            while (true) {
                const index = cursor++;
                if (index >= pending.length)
                    return;
                const url = pending[index];
                try {
                    await preloadAndDecodeImage(url);
                }
                catch (error) {
                    failures.push({ url, error });
                    console.error("Duck asset preload failed", url, error);
                }
                finally {
                    completed += 1;
                    if (showProgress) {
                        const pct = loadingPercent(completed, pending.length);
                        if (status)
                            status.textContent = `Loading pond… ${pct}%`;
                        if (loadingProgress)
                            loadingProgress.textContent = `${pct}%`;
                    }
                }
            }
        }
        const workerCount = Math.min(concurrency, pending.length);
        await Promise.all(Array.from({ length: workerCount }, () => worker()));
        return failures;
    }
    function warmRemainingAssetsInBackground() {
        const remaining = productionImageManifest().filter(url => !PRELOADED_IMAGES.has(url));
        if (!remaining.length)
            return;
        const startWarm = () => {
            preloadManifest(remaining, { showProgress: false, concurrency: 2 })
                .then(failures => {
                if (failures.length)
                    console.warn(`Background asset warm completed with ${failures.length} failures.`);
                else
                    console.info(`Background asset warm completed: ${remaining.length} deferred images.`);
            })
                .catch(error => console.warn("Background asset warm failed", error));
        };
        if ("requestIdleCallback" in window) {
            window.requestIdleCallback(startWarm, { timeout: 2500 });
        }
        else {
            window.setTimeout(startWarm, 1200);
        }
    }
    async function ensureAssetsForWeek(context, { showOverlay = false } = {}) {
        const manifest = productionImageManifest(context);
        const pending = manifest.filter(url => !PRELOADED_IMAGES.has(url));
        if (!pending.length)
            return true;
        if (showOverlay && loadingOverlay) {
            loadingOverlay.hidden = false;
            loadingOverlay.classList.remove("loading-complete", "loading-failed");
            if (loadingTitle)
                loadingTitle.textContent = "Loading week…";
            if (loadingProgress)
                loadingProgress.textContent = "0%";
        }
        const failures = await preloadManifest(manifest, { showProgress: showOverlay });
        if (failures.length) {
            if (showOverlay && loadingOverlay)
                loadingOverlay.classList.add("loading-failed");
            if (showOverlay && loadingTitle)
                loadingTitle.textContent = "Week loading failed";
            if (showOverlay && loadingProgress)
                loadingProgress.textContent = "Reload to retry";
            return false;
        }
        if (showOverlay && loadingOverlay) {
            if (loadingProgress)
                loadingProgress.textContent = "100%";
            if (loadingTitle)
                loadingTitle.textContent = "Pond ready";
            loadingOverlay.classList.add("loading-complete");
            window.setTimeout(() => { loadingOverlay.hidden = true; }, 180);
        }
        return true;
    }
    async function initialiseProductionAssets() {
        setWeekSelectEnabled(false);
        const initialContext = (weekSelect === null || weekSelect === void 0 ? void 0 : weekSelect.value) ? weekContextForThursday(weekSelect.value) : null;
        const manifest = productionImageManifest(initialContext);
        if (status)
            status.textContent = "Loading pond… 0%";
        if (loadingOverlay) {
            loadingOverlay.hidden = false;
            loadingOverlay.classList.remove("loading-complete", "loading-failed");
        }
        if (loadingTitle)
            loadingTitle.textContent = "Loading pond…";
        if (loadingProgress)
            loadingProgress.textContent = "0%";
        const failures = await preloadManifest(manifest, { showProgress: true });
        if (failures.length) {
            setWeekSelectEnabled(false);
            if (status)
                status.textContent = `Pond loading failed on ${failures.length} required image${failures.length === 1 ? "" : "s"}. Reload to retry.`;
            if (loadingOverlay)
                loadingOverlay.classList.add("loading-failed");
            if (loadingTitle)
                loadingTitle.textContent = "Pond loading failed";
            if (loadingProgress)
                loadingProgress.textContent = "Reload to retry";
            return;
        }
        setWeekSelectEnabled(true);
        if (status)
            status.textContent = `Ready — ${manifest.length} images required for this pond loaded; remaining variants will warm in the background.`;
        if (loadingProgress)
            loadingProgress.textContent = "100%";
        if (loadingTitle)
            loadingTitle.textContent = "Pond ready";
        if (TV_DISPLAY_BROWSER)
            enterTvDisplayMode();
        if (loadingOverlay) {
            loadingOverlay.classList.add("loading-complete");
            window.setTimeout(() => {
                loadingOverlay.hidden = true;
                loadSelectedWeek({ assetsReady: true }).then(() => {
                });
                warmRemainingAssetsInBackground();
            }, TV_DISPLAY_BROWSER ? 500 : 220);
        }
        else {
            loadSelectedWeek({ assetsReady: true }).then(() => {
            });
            warmRemainingAssetsInBackground();
        }
    }
    let gangnamActive = false;
    let gangnamDoorTapAt = 0;
    let gangnamMusic = null;
    let gangnamPoseTimer = null;
    let gangnamWalkTimer = null;
    let gangnamPosePhase = 0;
    const ducks = new Map();
    let nextDuckId = 1;
    let activeSwimmers = 0;
    const collisionPairs = new Map();
    let nextGlobalCollisionReactionAt = 0;
    let nextGlobalIdleWingAt = 0;
    let snakeEventEnabled = false;
    let snakeBusy = false;
    let snakeWatchTimer = null;
    let snakeNextPeekAt = Infinity;
    let snakeNextEligibleAt = Infinity;
    let snakeRunToken = 0;
    // v0.144: sample-backed pond audio. Natural/fight effects use the supplied
    // real audio assets; the snake hiss remains synthesized. The previous
    // synthetic flap has been removed from scoots entirely. Samples are fetched
    // early and decoded once the AudioContext is unlocked by a user gesture.
    const POND_SAMPLE_ASSETS = {
        splashLight: "assets/sounds/video_game_splash-ploor-699235037_a3tsdzd.wav",
        splashHeavy: "assets/sounds/heavy-water-splash.wav",
        splashMove: "assets/sounds/water-splashing-alpha.wav",
        scoot: "assets/sounds/scoot-water.wav",
        quackA: "assets/sounds/quack-sound-effect-gutlacky.wav",
        quackB: "assets/sounds/quack_3.wav",
        quackC: "assets/sounds/flamingoquack.wav",
        fightIgnite: "assets/sounds/lightsaber_02.wav",
        fightClashA: "assets/sounds/lightsaber-clash-02.wav",
        fightClashB: "assets/sounds/lightsaber-clash-04.wav",
        fightOff: "assets/sounds/lightsaber-off.wav",
        cricketBat: "assets/sounds/cricket/bat-hit.wav?v=1.2-dev.37",
        cricketStumps: "assets/sounds/cricket/stumps.wav?v=1.2-dev.37",
        cricketGruntMale: "assets/sounds/cricket/grunt-male.wav?v=1.2-dev.37",
        cricketGruntFemale: "assets/sounds/cricket/grunt-female.wav?v=1.2-dev.37",
        cricketCheer: "assets/sounds/cricket/six-cheer.wav?v=1.2-dev.37",
        cricketAppeal: "assets/sounds/cricket/howzat.wav?v=1.2-dev.37"
    };
    const pondSampleBytes = new Map();
    const pondSampleBuffers = new Map();
    function primePondSampleDownloads() {
        for (const [key, url] of Object.entries(POND_SAMPLE_ASSETS)) {
            if (pondSampleBytes.has(key))
                continue;
            pondSampleBytes.set(key, fetch(url, { cache: "force-cache" }).then(r => {
                if (!r.ok)
                    throw new Error(`Audio ${r.status}: ${url}`);
                return r.arrayBuffer();
            }).catch(() => null));
        }
    }
    async function pondSampleBuffer(key) {
        if (!pondAudioContext)
            return null;
        if (pondSampleBuffers.has(key))
            return pondSampleBuffers.get(key);
        const bytes = await pondSampleBytes.get(key);
        if (!bytes)
            return null;
        try {
            const buffer = await pondAudioContext.decodeAudioData(bytes.slice(0));
            pondSampleBuffers.set(key, buffer);
            return buffer;
        }
        catch (_a) {
            return null;
        }
    }
    async function playPondSample(key, { pan = 0, level = 1, rate = 1, delay = 0 } = {}) {
        if (gangnamActive)
            return false;
        if (!pondAudioContext || !pondAudioMaster)
            return false;
        try {
            if (pondAudioContext.state !== "running")
                await pondAudioContext.resume();
            if (!pondAudioReady())
                return false;
            const buffer = await pondSampleBuffer(key);
            if (!buffer || !pondAudioReady())
                return false;
            const source = pondAudioContext.createBufferSource();
            source.buffer = buffer;
            source.playbackRate.value = Math.max(0.72, Math.min(1.3, rate));
            const bus = soundBus(pan, level);
            if (!bus)
                return false;
            source.connect(bus);
            source.start(pondAudioContext.currentTime + Math.max(0, delay));
            releaseSoundBus(bus, Math.ceil((buffer.duration / source.playbackRate.value + delay + 0.4) * 1000));
            return true;
        }
        catch (_a) {
            return false;
        }
    }
    primePondSampleDownloads();
    // v0.144: sample-backed pond sound system layered over the v0.141 mobile-safe audio core. The original v0.140 mix
    // was technically playing but far too quiet/thin on phones and headphones.
    // This pass keeps the same event hooks, adds stronger broadband transients,
    // a limiter/compressor, and resumes/queues a requested sound if the context
    // is still waking from a user gesture.
    let pondAudioContext = null;
    let pondAudioMaster = null;
    let pondAudioLimiter = null;
    let pondNoiseBuffer = null;
    let randomQuackTimer = null;
    let randomQuackScheduled = false;
    const POND_SOUND_MASTER_LEVEL = 1.0;
    function soundPanFromX(xPct) {
        const x = Number(xPct);
        if (!Number.isFinite(x))
            return 0;
        return Math.max(-0.72, Math.min(0.72, (x - 50) / 58));
    }
    function soundPanForDuck(duck) {
        var _a;
        return soundPanFromX((_a = duck === null || duck === void 0 ? void 0 : duck.dataset) === null || _a === void 0 ? void 0 : _a.x);
    }
    function ensureNoiseBuffer() {
        if (!pondAudioContext)
            return null;
        if (pondNoiseBuffer)
            return pondNoiseBuffer;
        const length = Math.ceil(pondAudioContext.sampleRate * 2.0);
        pondNoiseBuffer = pondAudioContext.createBuffer(1, length, pondAudioContext.sampleRate);
        const data = pondNoiseBuffer.getChannelData(0);
        let last = 0;
        for (let i = 0; i < data.length; i++) {
            const white = Math.random() * 2 - 1;
            last = last * 0.10 + white * 0.90;
            data[i] = last;
        }
        return pondNoiseBuffer;
    }
    function pondAudioReady() {
        return !!pondAudioContext && pondAudioContext.state === "running" && !!pondAudioMaster;
    }
    function runPondSound(play) {
        if (!pondAudioContext || !pondAudioMaster)
            return;
        if (pondAudioContext.state === "running") {
            play();
            return;
        }
        try {
            const resumed = pondAudioContext.resume();
            if (resumed === null || resumed === void 0 ? void 0 : resumed.then) {
                resumed.then(() => {
                    if (pondAudioReady())
                        play();
                }).catch(() => { });
            }
        }
        catch (_a) { }
    }
    function soundBus(pan = 0, level = 1) {
        if (!pondAudioReady())
            return null;
        const bus = pondAudioContext.createGain();
        bus.gain.value = Math.max(0, level);
        if (typeof pondAudioContext.createStereoPanner === "function") {
            const panner = pondAudioContext.createStereoPanner();
            panner.pan.value = Math.max(-1, Math.min(1, pan));
            bus.connect(panner);
            panner.connect(pondAudioMaster);
            bus._pondPanner = panner;
        }
        else {
            bus.connect(pondAudioMaster);
        }
        return bus;
    }
    function releaseSoundBus(bus, delayMs = 1600) {
        if (!bus)
            return;
        setTimeout(() => {
            var _a;
            try {
                bus.disconnect();
            }
            catch (_b) { }
            try {
                (_a = bus._pondPanner) === null || _a === void 0 ? void 0 : _a.disconnect();
            }
            catch (_c) { }
        }, Math.max(300, delayMs));
    }
    function noiseBurst(bus, { start = 0, duration = 0.18, gain = 0.2, filterType = "bandpass", frequency = 900, endFrequency = null, q = 0.5, attack = 0.006 } = {}) {
        if (!bus || !pondAudioReady())
            return;
        const now = pondAudioContext.currentTime + Math.max(0, start);
        const source = pondAudioContext.createBufferSource();
        source.buffer = ensureNoiseBuffer();
        source.loop = true;
        const filter = pondAudioContext.createBiquadFilter();
        filter.type = filterType;
        filter.frequency.setValueAtTime(Math.max(40, frequency), now);
        if (Number.isFinite(endFrequency)) {
            filter.frequency.exponentialRampToValueAtTime(Math.max(40, endFrequency), now + duration);
        }
        filter.Q.value = q;
        const envelope = pondAudioContext.createGain();
        envelope.gain.setValueAtTime(0.0001, now);
        envelope.gain.exponentialRampToValueAtTime(Math.max(0.0002, gain), now + Math.max(0.003, attack));
        envelope.gain.exponentialRampToValueAtTime(0.0001, now + Math.max(attack + 0.012, duration));
        source.connect(filter);
        filter.connect(envelope);
        envelope.connect(bus);
        source.start(now, Math.random() * 0.7);
        source.stop(now + duration + 0.04);
    }
    function playSplashSound(xPct, duckType = "standard") {
        const choices = duckType === "diamond"
            ? ["splashHeavy", "splashLight", "splashHeavy"]
            : duckType === "golden"
                ? ["splashLight", "splashHeavy", "splashLight"]
                : ["splashLight", "splashHeavy", "splashLight", "splashHeavy"];
        const key = choices[Math.floor(Math.random() * choices.length)];
        void playPondSample(key, {
            pan: soundPanFromX(xPct),
            level: duckType === "diamond" ? 1.0 : duckType === "golden" ? 0.96 : 0.92,
            rate: 0.96 + Math.random() * 0.09
        });
    }
    function playScootSound(duck, { panic = false, fight = false } = {}) {
        // v0.144: keep scoots deliberately understated. The old synthetic flap was
        // distracting, and the previous 420 ms water clip read as another splash.
        // This sample is a 180 ms skim cut from the supplied water recording.
        void playPondSample("scoot", {
            pan: soundPanForDuck(duck),
            level: panic ? 0.62 : fight ? 0.56 : 0.48,
            rate: panic ? 1.08 : 0.98 + Math.random() * 0.05
        });
    }
    function playQuackSound(duck) {
        if (!(duck === null || duck === void 0 ? void 0 : duck.isConnected))
            return;
        const keys = ["quackA", "quackB", "quackC"];
        const key = keys[Math.floor(Math.random() * keys.length)];
        void playPondSample(key, {
            pan: soundPanForDuck(duck),
            level: key === "quackC" ? 0.68 : 0.78,
            rate: 0.94 + Math.random() * 0.12
        });
    }
    function playSnakeHissSound() {
        if (gangnamActive)
            return;
        runPondSound(() => {
            const bus = soundBus(0.52, 1.15);
            noiseBurst(bus, { duration: 1.15, gain: 0.82, filterType: "highpass", frequency: 1500, endFrequency: 4200, q: 0.12, attack: 0.015 });
            noiseBurst(bus, { start: 0.025, duration: 1.02, gain: 0.42, filterType: "bandpass", frequency: 4300, endFrequency: 2800, q: 0.75, attack: 0.012 });
            releaseSoundBus(bus, 1700);
        });
    }
    function playFightIgnitionSound(duck, delay = 0) {
        void playPondSample("fightIgnite", {
            pan: soundPanForDuck(duck),
            level: 0.86,
            rate: 0.98 + Math.random() * 0.04,
            delay
        });
    }
    function fightSoundPan(left, right) {
        var _a, _b;
        const lx = Number((_a = left === null || left === void 0 ? void 0 : left.dataset) === null || _a === void 0 ? void 0 : _a.x);
        const rx = Number((_b = right === null || right === void 0 ? void 0 : right.dataset) === null || _b === void 0 ? void 0 : _b.x);
        return soundPanFromX(Number.isFinite(lx) && Number.isFinite(rx) ? (lx + rx) / 2 : 50);
    }
    function playFightClashSound(left, right, finalBlow = false) {
        const key = finalBlow ? "fightClashB" : (Math.random() < 0.5 ? "fightClashA" : "fightClashB");
        void playPondSample(key, {
            pan: fightSoundPan(left, right),
            level: finalBlow ? 0.98 : 0.82,
            rate: finalBlow ? 0.9 : 0.94 + Math.random() * 0.12
        });
    }
    function playFightPowerDownSound(duck) {
        void playPondSample("fightOff", {
            pan: soundPanForDuck(duck),
            level: 0.84,
            rate: 0.98 + Math.random() * 0.04
        });
    }
    function scheduleRandomQuack(initial = false) {
        if (!pondAudioReady())
            return;
        if (randomQuackTimer)
            clearTimeout(randomQuackTimer);
        randomQuackScheduled = true;
        const delay = initial ? 5000 + Math.random() * 6500 : 8500 + Math.random() * 11500;
        randomQuackTimer = setTimeout(() => {
            randomQuackTimer = null;
            randomQuackScheduled = false;
            if (!document.hidden && !fightBusy && !snakeBusy) {
                const eligible = [...ducks.values()].filter(duck => (duck === null || duck === void 0 ? void 0 : duck.isConnected) &&
                    duck.dataset.motionState === "floating" &&
                    duck.dataset.reacting !== "true" &&
                    duck.dataset.fightActive !== "true" &&
                    duck.dataset.highFiveActive !== "true");
                if (eligible.length)
                    playQuackSound(eligible[Math.floor(Math.random() * eligible.length)]);
            }
            scheduleRandomQuack(false);
        }, delay);
    }
    function unlockDuckPondAudio() {
        const AudioCtor = window.AudioContext || window.webkitAudioContext;
        if (!AudioCtor)
            return;
        try {
            if (!pondAudioContext) {
                pondAudioContext = new AudioCtor();
                pondAudioMaster = pondAudioContext.createGain();
                pondAudioMaster.gain.value = POND_SOUND_MASTER_LEVEL;
                pondAudioLimiter = pondAudioContext.createDynamicsCompressor();
                pondAudioLimiter.threshold.value = -12;
                pondAudioLimiter.knee.value = 18;
                pondAudioLimiter.ratio.value = 6;
                pondAudioLimiter.attack.value = 0.002;
                pondAudioLimiter.release.value = 0.16;
                pondAudioMaster.connect(pondAudioLimiter);
                pondAudioLimiter.connect(pondAudioContext.destination);
                Promise.all(Object.keys(POND_SAMPLE_ASSETS).map(key => pondSampleBuffer(key))).catch(() => { });
                ensureNoiseBuffer();
            }
            const ready = () => {
                // Prime the graph during the genuine gesture. This tiny pulse is below
                // perceptible level but helps iOS keep later programmatic effects live.
                if (pondAudioReady()) {
                    const osc = pondAudioContext.createOscillator();
                    const gain = pondAudioContext.createGain();
                    const now = pondAudioContext.currentTime;
                    gain.gain.setValueAtTime(0.00001, now);
                    gain.gain.linearRampToValueAtTime(0.00001, now + 0.02);
                    osc.frequency.value = 800;
                    osc.connect(gain);
                    gain.connect(pondAudioMaster);
                    osc.start(now);
                    osc.stop(now + 0.025);
                }
                if (!randomQuackScheduled && !randomQuackTimer)
                    scheduleRandomQuack(true);
            };
            if (pondAudioContext.state === "suspended") {
                pondAudioContext.resume().then(ready).catch(() => { });
            }
            else {
                ready();
            }
        }
        catch (error) {
            console.warn("Duck Pond audio unavailable", error);
        }
    }
    // Capture the earliest possible user gesture. touchstart is important on iOS;
    // pointerdown/click/keydown cover desktop and other mobile browsers.
    document.addEventListener("pointerdown", unlockDuckPondAudio, { passive: true, capture: true });
    document.addEventListener("touchstart", unlockDuckPondAudio, { passive: true, capture: true });
    document.addEventListener("click", unlockDuckPondAudio, { passive: true, capture: true });
    document.addEventListener("keydown", unlockDuckPondAudio, { capture: true });
    function randomCollisionGap() {
        return 8000 + Math.random() * 7000;
    }
    function randomDuckCollisionCooldown() {
        return 18000 + Math.random() * 12000;
    }
    let worldScale = 1;
    let mobilePanInitialised = false;
    let mobilePondExpanded = false;
    let mobileUserZoom = 1;
    const MOBILE_USER_ZOOM_MIN = 1;
    const MOBILE_USER_ZOOM_MAX = 2.5;
    let pinchState = null;
    let scaleScrollFrame = null;
    const waterPolygon = [
        [11.5, 57.0], [20.0, 53.5], [31.0, 51.5], [44.0, 50.7],
        [59.0, 51.0], [73.0, 52.0], [84.5, 54.5], [91.0, 58.5],
        [93.5, 63.0], [92.0, 67.5], [88.0, 72.0], [81.5, 76.5],
        [73.0, 81.0], [62.0, 85.0], [50.5, 87.5], [39.0, 86.8],
        [30.0, 84.0], [22.5, 80.5], [16.5, 75.5], [12.5, 69.5],
        [10.0, 63.0]
    ];
    const pierExclusionBoxes = [
        { minX: -0.8, maxX: 30.8, minY: 66.2, maxY: 75.2 },
        { minX: 28.8, maxX: 35.6, minY: 61.4, maxY: 67.6 },
        { minX: 31.0, maxX: 35.8, minY: 67.0, maxY: 74.8 }
    ];
    const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));
    const pctToWorldX = value => WORLD_WIDTH * value / 100;
    const pctToWorldY = value => WORLD_HEIGHT * value / 100;
    function mobilePondEnabled() {
        return window.matchMedia("(max-width: 900px) and (pointer: coarse)").matches;
    }
    function portraitMobileMode() {
        return mobilePondEnabled() && window.matchMedia("(orientation: portrait)").matches;
    }
    function landscapeMobileMode() {
        return mobilePondEnabled() && window.matchMedia("(orientation: landscape)").matches;
    }
    function mobileBaseZoomFactor() {
        if (!mobilePondEnabled())
            return 1;
        if (portraitMobileMode())
            return mobilePondExpanded ? 1.92 : 1.60;
        // Landscape already has useful width. Focus mode removes chrome but does
        // not force an additional crop; the user can pinch in when desired.
        return 1;
    }
    function mobileZoomFactor() {
        if (!mobilePondEnabled())
            return 1;
        return mobileBaseZoomFactor() * mobileUserZoom;
    }
    function updateMobileZoomUi() {
        if (!mobileZoomReset)
            return;
        const zoomed = mobilePondEnabled() && mobileUserZoom > 1.01;
        mobileZoomReset.hidden = !zoomed;
        if (zoomed)
            mobileZoomReset.textContent = `Reset Zoom (${mobileUserZoom.toFixed(1)}×)`;
    }
    function updateLandscapeScrollHints() {
        if (!landscapeScrollHintLeft || !landscapeScrollHintRight || !scene)
            return;
        const maxScrollX = Math.max(0, scene.scrollWidth - scene.clientWidth);
        const hasOverflow = portraitMobileMode() && maxScrollX > 3;
        landscapeScrollHintLeft.hidden = !hasOverflow || scene.scrollLeft <= 3;
        landscapeScrollHintRight.hidden = !hasOverflow || scene.scrollLeft >= maxScrollX - 3;
    }
    function socialInAppBrowser() {
        const ua = navigator.userAgent || "";
        return /FBAN|FBAV|Instagram/i.test(ua);
    }
    function updateFacebookBrowserNotice() {
        if (!facebookBrowserNotice)
            return;
        const dismissed = sessionStorage.getItem("duckPondSocialBrowserNoticeDismissed") === "1";
        facebookBrowserNotice.hidden = !socialInAppBrowser() || dismissed;
    }
    function applyWorldScale(options = {}) {
        const preserveWorldPoint = options.preserveWorldPoint || null;
        const previousScrollableX = Math.max(0, worldStage.offsetWidth - scene.clientWidth);
        const previousScrollableY = Math.max(0, worldStage.offsetHeight - scene.clientHeight);
        const previousRatioX = previousScrollableX > 0 ? scene.scrollLeft / previousScrollableX : 0;
        const previousRatioY = previousScrollableY > 0 ? scene.scrollTop / previousScrollableY : 0;
        const widthFitScale = scene.clientWidth / WORLD_WIDTH;
        const landscapeViewportHeight = landscapeMobileMode()
            ? Math.max(180, window.innerHeight - 12)
            : null;
        // In mobile landscape the pond must fit the actual visible browser height
        // at 1x so the DOCUMENT never needs vertical scrolling. Zoomed views grow
        // only inside this clipped scene viewport and are panned internally.
        const fitScale = landscapeViewportHeight
            ? Math.min(widthFitScale, landscapeViewportHeight / WORLD_HEIGHT)
            : widthFitScale;
        const baseZoom = mobileBaseZoomFactor();
        const zoom = mobileZoomFactor();
        worldScale = fitScale * zoom;
        const renderedWidth = Math.round(WORLD_WIDTH * worldScale);
        const renderedHeight = Math.round(WORLD_HEIGHT * worldScale);
        const viewportHeight = landscapeViewportHeight
            ? Math.round(WORLD_HEIGHT * fitScale)
            : mobilePondEnabled()
                ? Math.round(WORLD_HEIGHT * fitScale * baseZoom)
                : renderedHeight;
        worldStage.style.width = `${renderedWidth}px`;
        worldStage.style.height = `${renderedHeight}px`;
        scene.style.height = `${viewportHeight}px`;
        // v0.160: at normal mobile-landscape scale the pond already fits inside
        // the viewport, so keep it out of WebKit's expensive scrollable compositor
        // path. Re-enable internal pan/scroll only when user zoom creates overflow.
        const landscapePanNeeded = landscapeMobileMode() && mobileUserZoom > 1.01;
        scene.classList.toggle("landscape-pan-enabled", landscapePanNeeded);
        world.style.left = "0";
        world.style.top = "0";
        world.style.transform = `scale(${worldScale})`;
        updateMobileZoomUi();
        if (scaleScrollFrame)
            cancelAnimationFrame(scaleScrollFrame);
        scaleScrollFrame = requestAnimationFrame(() => {
            scaleScrollFrame = null;
            const maxScrollX = Math.max(0, renderedWidth - scene.clientWidth);
            const maxScrollY = Math.max(0, renderedHeight - scene.clientHeight);
            if (mobilePondEnabled()) {
                if (preserveWorldPoint) {
                    // Preserve a logical world coordinate beneath the CURRENT pinch
                    // midpoint. This avoids the v0.64 drift toward a fixed corner.
                    const nextLeft = preserveWorldPoint.worldX * worldScale - preserveWorldPoint.viewportX;
                    const nextTop = preserveWorldPoint.worldY * worldScale - preserveWorldPoint.viewportY;
                    scene.scrollLeft = Math.max(0, Math.min(maxScrollX, nextLeft));
                    scene.scrollTop = Math.max(0, Math.min(maxScrollY, nextTop));
                }
                else if (!mobilePanInitialised) {
                    scene.scrollLeft = 0;
                    scene.scrollTop = 0;
                    mobilePanInitialised = true;
                }
                else {
                    scene.scrollLeft = Math.max(0, Math.min(maxScrollX, previousRatioX * maxScrollX));
                    scene.scrollTop = Math.max(0, Math.min(maxScrollY, previousRatioY * maxScrollY));
                }
            }
            else {
                scene.scrollLeft = 0;
                scene.scrollTop = 0;
                mobilePanInitialised = false;
                mobileUserZoom = 1;
                updateMobileZoomUi();
            }
            updateLandscapeScrollHints();
        });
    }
    // v1.0.4: modern browsers retain the compositor-friendly individual
    // `translate` path. TV browsers use a classic transform string instead of
    // layout-heavy left/top animation, which is markedly smoother on older webOS.
    const supportsIndividualTranslate = typeof CSS !== "undefined" && typeof CSS.supports === "function" && CSS.supports("translate", "1px 1px");

    function setWorldPosition(element, xPct, yPct) {
        var _a, _b;
        const xPx = pctToWorldX(xPct);
        const yPx = pctToWorldY(yPct);
        const isDuck = !!((_a = element === null || element === void 0 ? void 0 : element.classList) === null || _a === void 0 ? void 0 : _a.contains("duck"));

        // Entry choreography still needs its foot-anchored left/top wrapper.
        if (isDuck && !element.classList.contains("entrying") && TV_BROWSER) {
            element.style.left = "0px";
            element.style.top = "0px";
            element.style.removeProperty("translate");
            element._usesPondTranslate = false;
            element._usesTvTransform = true;
            element.style.transform = `translate3d(${xPx}px, ${yPx}px, 0) translate(-50%, -50%) scale(var(--duck-scale))`;
            return;
        }

        if (supportsIndividualTranslate && isDuck && !element.classList.contains("entrying")) {
            if (!element._usesPondTranslate) {
                element.style.left = "0px";
                element.style.top = "0px";
                element.style.removeProperty("translate");
                element.style.removeProperty("transform");
                element._usesTvTransform = false;
                element._usesPondTranslate = true;
            }
            element.style.translate = `${xPx}px ${yPx}px`;
            return;
        }
        if ((_b = element === null || element === void 0 ? void 0 : element.classList) === null || _b === void 0 ? void 0 : _b.contains("duck")) {
            if (element._usesPondTranslate) {
                element.style.removeProperty("translate");
                element._usesPondTranslate = false;
            }
            if (element._usesTvTransform) {
                element.style.removeProperty("transform");
                element._usesTvTransform = false;
            }
        }
        element.style.left = `${xPx}px`;
        element.style.top = `${yPx}px`;
    }
    function updateCounts() {
        const count = ducks.size;
        if (panelDuckCount)
            panelDuckCount.textContent = String(count);
        if (scoreboardMode === "leaderboard")
            showLeaderboardScoreboard();
    }
    function maxActiveSwimmers() {
        return Math.max(4, Math.min(10, Math.round(ducks.size * .15)));
    }
    function scaleForY(y) {
        const clamped = Math.max(51, Math.min(89, y));
        const t = (clamped - 51) / 38;
        return .45 + t * .43;
    }
    function applyDuckSize(duck) {
        const variant = BUILD_VARIANTS[duck.dataset.buildVariant] || BUILD_VARIANTS.standard;
        // Keep the underlying sprite canvas constant. Build is a deliberate
        // caricature layer applied separately from pond-perspective scaling.
        duck.style.setProperty("--duck-size", "130px");
        duck.style.setProperty("--build-scale-x", variant.scaleX.toFixed(3));
        duck.style.setProperty("--build-scale-y", variant.scaleY.toFixed(3));
    }
    // v0.67: restored verbatim from the stable v0.64 simulation/depth path.
    // These helpers must remain independent of the mobile view/zoom layer.
    function depthZForY(y) {
        return 100 + Math.round(y * 10);
    }
    const FLAMINGO_DEPTH_Y_OFFSET = 1.32;
    function setDepth(duck, y) {
        const nextScale = scaleForY(y).toFixed(3);
        if (duck._lastDepthScale !== nextScale) {
            duck.style.setProperty("--duck-scale", nextScale);
            duck._lastDepthScale = nextScale;
        }
        // Depth sorting is based on the visible water-contact point, not simply
        // the duck sprite's logical Y. The flamingo wake finishes 49 source pixels
        // lower than the standard wake (466 vs 417 on the 512px canvas), which is
        // about 1.32 pond-Y units at the production sprite size. This means a
        // flamingo swimmer now passes in front of/behind other ducks according to
        // the bottom of its visible wake while preserving the same swim path/scale.
        const depthY = y + (duckHasFlamingo(duck) ? FLAMINGO_DEPTH_Y_OFFSET : 0);
        // Swimming ducks sort against one another by their visual waterline, but
        // remain below the permanent pier layer (z-index 2200). Entry ducks are
        // explicitly raised above the pier while waddling and jumping.
        const nextDepthZ = depthZForY(depthY);
        if (duck._lastDepthZ !== nextDepthZ) {
            duck.style.zIndex = String(nextDepthZ);
            duck._lastDepthZ = nextDepthZ;
        }
    }
    function setEffectDepth(effect, y) {
        // Splash/resurface effects participate in the same Y-depth field as the
        // ducks. A duck lower on screen therefore passes in front of the splash;
        // a duck higher on screen remains behind it.
        effect.style.zIndex = String(depthZForY(y));
    }
    function pointOnSegment(x, y, x1, y1, x2, y2, tolerance = .12) {
        const dx = x2 - x1;
        const dy = y2 - y1;
        const lengthSq = dx * dx + dy * dy;
        if (lengthSq === 0)
            return Math.hypot(x - x1, y - y1) <= tolerance;
        const t = Math.max(0, Math.min(1, ((x - x1) * dx + (y - y1) * dy) / lengthSq));
        const px = x1 + t * dx;
        const py = y1 + t * dy;
        return Math.hypot(x - px, y - py) <= tolerance;
    }
    function pointInPolygonInclusive(x, y, polygon) {
        for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i++) {
            if (pointOnSegment(x, y, polygon[j][0], polygon[j][1], polygon[i][0], polygon[i][1])) {
                return true;
            }
        }
        let inside = false;
        for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i++) {
            const [xi, yi] = polygon[i];
            const [xj, yj] = polygon[j];
            const intersects = ((yi > y) !== (yj > y)) &&
                (x < ((xj - xi) * (y - yi)) / ((yj - yi) || .000001) + xi);
            if (intersects)
                inside = !inside;
        }
        return inside;
    }
    function pointInBox(x, y, box) {
        return (x >= box.minX &&
            x <= box.maxX &&
            y >= box.minY &&
            y <= box.maxY);
    }
    function inPier(x, y) {
        return pierExclusionBoxes.some(box => pointInBox(x, y, box));
    }
    function inWater(x, y) {
        return pointInPolygonInclusive(x, y, waterPolygon) && !inPier(x, y);
    }
    function underPierRestLineY(x) {
        const minX = 7.5;
        const maxX = 35.5;
        const leftY = 76.8;
        const rightY = 71.5;
        const clampedX = Math.max(minX, Math.min(maxX, x));
        const t = (clampedX - minX) / (maxX - minX);
        return leftY + (rightY - leftY) * t;
    }
    function inUnderPierRestExclusion(x, y) {
        if (x < 7.5 || x > 35.5)
            return false;
        const bodyClearance = 1.2;
        return y >= underPierRestLineY(x) - bodyClearance;
    }
    function canDuckStopAt(x, y) {
        return (Number.isFinite(x) &&
            Number.isFinite(y) &&
            inWater(x, y) &&
            !inUnderPierRestExclusion(x, y));
    }
    function nearestValidStoppingPoint(point) {
        if (canDuckStopAt(point.x, point.y))
            return point;
        for (let radius = .6; radius <= 18; radius += .6) {
            const samples = Math.max(16, Math.round(radius * 7));
            for (let i = 0; i < samples; i++) {
                const angle = (i / samples) * Math.PI * 2;
                const candidate = {
                    x: point.x + Math.cos(angle) * radius,
                    y: point.y + Math.sin(angle) * radius
                };
                if (canDuckStopAt(candidate.x, candidate.y))
                    return candidate;
            }
        }
        return { x: 55, y: 70 };
    }
    function canDuckTravelAt(x, y) {
        return inWater(x, y) && !inUnderPierRestExclusion(x, y);
    }
    function segmentClear(from, to) {
        const steps = Math.max(12, Math.ceil(Math.hypot(to.x - from.x, to.y - from.y) * 1.6));
        for (let i = 0; i <= steps; i++) {
            const t = i / steps;
            const x = from.x + (to.x - from.x) * t;
            const y = from.y + (to.y - from.y) * t;
            // Do not let swimming routes cut underneath or in front of the pier.
            // They must pass around its right-hand end.
            if (!canDuckTravelAt(x, y))
                return false;
        }
        return true;
    }
    function distance(a, b) {
        return Math.hypot(a.x - b.x, a.y - b.y);
    }
    const PIER_REAR_WAYPOINT = { x: 38.4, y: 66.0 };
    const PIER_FRONT_WAYPOINT = { x: 39.5, y: 79.0 };
    function routeIsClear(points) {
        for (let i = 0; i < points.length - 1; i++) {
            if (!segmentClear(points[i], points[i + 1]))
                return false;
        }
        return true;
    }
    function planRoute(from, to) {
        const safeTo = nearestValidStoppingPoint(to);
        if (segmentClear(from, safeTo))
            return [safeTo];
        const destinationPrefersFront = safeTo.y >= 75.0;
        const candidates = destinationPrefersFront
            ? [
                [PIER_FRONT_WAYPOINT, safeTo],
                [PIER_REAR_WAYPOINT, PIER_FRONT_WAYPOINT, safeTo],
                [PIER_REAR_WAYPOINT, safeTo]
            ]
            : [
                [PIER_REAR_WAYPOINT, safeTo],
                [PIER_FRONT_WAYPOINT, PIER_REAR_WAYPOINT, safeTo],
                [PIER_FRONT_WAYPOINT, safeTo]
            ];
        for (const route of candidates) {
            if (route.every(point => canDuckStopAt(point.x, point.y)) &&
                routeIsClear([from, ...route])) {
                return route;
            }
        }
        // Keep the endpoint safe even if a route cannot be found. This fallback
        // should be rare and remains visible through Directed Add testing.
        return [safeTo];
    }
    async function animateRoute(duck, from, to, duration) {
        const route = planRoute(from, to);
        const legs = [];
        let current = from;
        let totalDistance = 0;
        for (const point of route) {
            const legDistance = Math.max(.01, distance(current, point));
            legs.push({ from: current, to: point, distance: legDistance });
            totalDistance += legDistance;
            current = point;
        }
        for (const leg of legs) {
            const legDuration = Math.max(500, duration * (leg.distance / totalDistance));
            const result = await animateMove(duck, leg.from, leg.to, legDuration);
            if ((result === null || result === void 0 ? void 0 : result.cancelled) || (result === null || result === void 0 ? void 0 : result.highFive))
                break;
        }
    }
    function randomWaterPoint() {
        for (let i = 0; i < 500; i++) {
            const point = {
                x: 11 + Math.random() * 82,
                y: 51 + Math.random() * 37
            };
            if (canDuckStopAt(point.x, point.y))
                return point;
        }
        return nearestValidStoppingPoint({ x: 55, y: 70 });
    }
    function distributedPoint(excludeDuck = null) {
        let best = randomWaterPoint();
        let bestDistance = -1;
        for (let attempt = 0; attempt < 45; attempt++) {
            const candidate = randomWaterPoint();
            let nearest = Infinity;
            for (const duck of ducks.values()) {
                if (duck === excludeDuck || !duck.dataset.x)
                    continue;
                const other = {
                    x: Number(duck.dataset.x),
                    y: Number(duck.dataset.y)
                };
                nearest = Math.min(nearest, distance(candidate, other));
            }
            if (nearest > bestDistance) {
                best = candidate;
                bestDistance = nearest;
            }
        }
        return nearestValidStoppingPoint(best);
    }
    function nearbyPoint(current) {
        // v0.46: ducks make committed swims rather than tiny local hops.
        // The vertical range is still compressed slightly to suit the pond perspective.
        for (let i = 0; i < 180; i++) {
            const angle = Math.random() * Math.PI * 2;
            const radius = 9 + Math.random() * 13;
            const candidate = {
                x: current.x + Math.cos(angle) * radius,
                y: current.y + Math.sin(angle) * radius * .64
            };
            if (canDuckStopAt(candidate.x, candidate.y) && segmentClear(current, candidate)) {
                return candidate;
            }
        }
        // If the duck is boxed in near an edge, fall back to the older shorter move.
        for (let i = 0; i < 100; i++) {
            const angle = Math.random() * Math.PI * 2;
            const radius = 5 + Math.random() * 7;
            const candidate = {
                x: current.x + Math.cos(angle) * radius,
                y: current.y + Math.sin(angle) * radius * .58
            };
            if (canDuckStopAt(candidate.x, candidate.y) && segmentClear(current, candidate)) {
                return candidate;
            }
        }
        return current;
    }
    async function createSplashAnimation(xPct, yPct, duckType = "standard", smallBallSplash = false) {
        playSplashSound(xPct, duckType);
        const splash = document.createElement("div");
        splash.className = smallBallSplash ? "splash-sprite cricket-wide-splash" : "splash-sprite";
        const image = document.createElement("img");
        image.alt = "";
        splash.appendChild(image);
        setWorldPosition(splash, xPct, yPct);
        setEffectDepth(splash, yPct);
        duckLayer.appendChild(splash);
        const timings = [90, 105, 130, 175];
        for (let i = 1; i <= 4; i++) {
            image.src = splashFrameSrc(duckType, i);
            await sleep(timings[i - 1]);
        }
        splash.remove();
    }
    function createResurfaceEffect(xPct, yPct, duckType = "standard") {
        const ripple = document.createElement("div");
        ripple.className = "resurface-sprite";
        const image = document.createElement("img");
        image.src = splashFrameSrc(duckType, 1);
        image.alt = "";
        ripple.appendChild(image);
        setWorldPosition(ripple, xPct, yPct);
        setEffectDepth(ripple, yPct);
        // v0.85: the resurfacing ring should sit in front of the duck while the
        // swimming sprite fades/rises into place, rather than sorting behind it.
        ripple.style.zIndex = String(depthZForY(yPct) + 6);
        duckLayer.appendChild(ripple);
        ripple.addEventListener("animationend", () => ripple.remove(), { once: true });
    }
    function currentPosition(duck) {
        return {
            x: Number(duck.dataset.x),
            y: Number(duck.dataset.y)
        };
    }
    function setFacingForMovement(duck, dx) {
        // Dead-zone prevents twitching when a duck is moving almost vertically.
        if (Math.abs(dx) < .45)
            return;
        const stack = duck.querySelector(".swim-stack");
        if (!stack)
            return;
        const nextFacing = dx > 0 ? "right" : "left";
        if (duck.dataset.facing === nextFacing)
            return;
        stack.style.setProperty("--facing-scale", nextFacing === "right" ? "-1" : "1");
        stack.style.setProperty("--hat-counter-scale", nextFacing === "right" ? "-1" : "1");
        const headwear = duck.querySelector(".swim-headwear");
        if (headwear) {
            const src = headwearSrc(duck, "swim", nextFacing);
            if (src) {
                headwear.src = src;
                headwear.hidden = false;
            }
            else {
                headwear.removeAttribute("src");
                headwear.hidden = true;
            }
        }
        const glasses = duck.querySelector(".swim-eyewear");
        if (glasses) glasses.src = eyewearSrc(duck, "swim", nextFacing);
        const whistle = duck.querySelector(".swim-coach-whistle");
        if (whistle)
            whistle.src = coachWhistleSrc("swim", nextFacing);
        duck.dataset.facing = nextFacing;
        setPrestigeSwimGlintPositions(duck);
    }
    function curvedControlPoint(from, to) {
        const dx = to.x - from.x;
        const dy = to.y - from.y;
        const length = Math.max(1, Math.hypot(dx, dy));
        const nx = -dy / length;
        const ny = dx / length;
        const direction = Math.random() < .5 ? -1 : 1;
        // Deliberately larger bend than v0.45 so the curve is actually visible.
        // Try successively smaller arcs if the wide curve would leave the water.
        const preferredBend = Math.min(7.2, Math.max(2.0, length * (.26 + Math.random() * .10)));
        for (const factor of [1, .78, .58, .38, .18]) {
            const bend = preferredBend * factor;
            const control = {
                x: (from.x + to.x) / 2 + nx * bend * direction,
                y: (from.y + to.y) / 2 + ny * bend * direction * .66
            };
            let valid = true;
            for (let i = 1; i < 16; i++) {
                const point = quadraticPoint(from, control, to, i / 16);
                if (!canDuckTravelAt(point.x, point.y)) {
                    valid = false;
                    break;
                }
            }
            if (valid)
                return control;
        }
        return { x: (from.x + to.x) / 2, y: (from.y + to.y) / 2 };
    }
    function quadraticPoint(from, control, to, t) {
        const mt = 1 - t;
        return {
            x: mt * mt * from.x + 2 * mt * t * control.x + t * t * to.x,
            y: mt * mt * from.y + 2 * mt * t * control.y + t * t * to.y
        };
    }
    function quadraticTangent(from, control, to, t) {
        return {
            x: 2 * (1 - t) * (control.x - from.x) + 2 * t * (to.x - control.x),
            y: 2 * (1 - t) * (control.y - from.y) + 2 * t * (to.y - control.y)
        };
    }
    function swimProgress(t) {
        // A visible accelerate -> cruise -> decelerate profile.
        // 20% of the time is spent accelerating, 60% cruising, 20% slowing.
        const ramp = .20;
        const totalArea = .80;
        if (t < ramp) {
            return (0.5 * t * t / ramp) / totalArea;
        }
        if (t <= 1 - ramp) {
            return (0.5 * ramp + (t - ramp)) / totalArea;
        }
        const u = t - (1 - ramp);
        return (0.5 * ramp + (1 - 2 * ramp) + u - 0.5 * u * u / ramp) / totalArea;
    }
    function inverseSwimProgress(target) {
        let lo = 0;
        let hi = 1;
        for (let i = 0; i < 18; i++) {
            const mid = (lo + hi) / 2;
            if (swimProgress(mid) < target)
                lo = mid;
            else
                hi = mid;
        }
        return (lo + hi) / 2;
    }
    function animateMove(duck, from, to, duration, options = {}) {
        const moveToken = Number(duck.dataset.moveToken || 0);
        const safeTo = nearestValidStoppingPoint(to);
        const control = options.control || curvedControlPoint(from, safeTo);
        const highFive = options.highFive || null;
        return new Promise(resolve => {
            const started = performance.now();
            const initialTangent = quadraticTangent(from, control, safeTo, 0);
            setFacingForMovement(duck, initialTangent.x);
            const chord = { x: safeTo.x - from.x, y: safeTo.y - from.y };
            const cross = chord.x * (control.y - from.y) - chord.y * (control.x - from.x);
            const stack = duck.querySelector(".swim-stack");
            const baseLean = Math.abs(cross) < .25 ? 0 : (cross > 0 ? 2.8 : -2.8);
            if (stack)
                stack.style.setProperty("--swim-tilt", `${baseLean}deg`);
            let highFiveStarted = false;
            let highFiveFinished = false;
            let contactRaw = 0;
            let highFiveStartRaw = 0;
            let highFiveEndRaw = 0;
            if (highFive) {
                contactRaw = inverseSwimProgress(highFive.contactT);
                const leadMs = Math.max(560, Math.min(980, duration * .11));
                const trailMs = Math.max(260, Math.min(540, duration * .05));
                highFiveStartRaw = Math.max(0, contactRaw - leadMs / duration);
                highFiveEndRaw = Math.min(1, contactRaw + trailMs / duration);
                const wingDuration = Math.round((highFiveEndRaw - highFiveStartRaw) * duration);
                highFive.wingDuration = Math.max(760, wingDuration);
            }
            function beginHighFive() {
                if (!highFive || highFiveStarted)
                    return;
                const stationary = highFive.stationary;
                if (!(stationary === null || stationary === void 0 ? void 0 : stationary.isConnected) || stationary.dataset.motionState !== "floating")
                    return;
                highFiveStarted = true;
                duck.dataset.highFiveActive = "true";
                stationary.dataset.highFiveActive = "true";
                duck.dataset.reacting = "true";
                stationary.dataset.reacting = "true";
                clearTimeout(stationary._roamTimer);
                const direction = highFive.direction;
                setFacingForMovement(duck, direction);
                setFacingForMovement(stationary, -direction);
                const durationMs = `${highFive.wingDuration}ms`;
                duck.style.setProperty("--highfive-duration", durationMs);
                stationary.style.setProperty("--highfive-duration", durationMs);
                duck.classList.add("same-player-highfive", "same-player-highfive-mover");
                stationary.classList.add("same-player-highfive", "same-player-highfive-stationary");
            }
            function endHighFive() {
                if (!highFive || highFiveFinished)
                    return;
                highFiveFinished = true;
                const stationary = highFive.stationary;
                const pair = [duck, stationary];
                for (const actor of pair) {
                    if (!(actor === null || actor === void 0 ? void 0 : actor.isConnected))
                        continue;
                    actor.classList.remove("same-player-highfive", "same-player-highfive-mover", "same-player-highfive-stationary", "same-player-highfive-contact");
                    actor.style.removeProperty("--highfive-duration");
                    actor.dataset.highFiveActive = "false";
                    actor.dataset.reacting = "false";
                    restoreIdleFace(actor);
                }
                if ((stationary === null || stationary === void 0 ? void 0 : stationary.isConnected) && stationary.dataset.motionState === "floating") {
                    scheduleRoam(stationary, 2200 + Math.random() * 2600);
                }
            }
            function frame(now) {
                if (!duck.isConnected) {
                    endHighFive();
                    resolve({ cancelled: true });
                    return;
                }
                if (Number(duck.dataset.moveToken || 0) !== moveToken) {
                    if (stack)
                        stack.style.setProperty("--swim-tilt", "0deg");
                    endHighFive();
                    resolve({ cancelled: true });
                    return;
                }
                const raw = Math.min(1, (now - started) / duration);
                const progress = swimProgress(raw);
                const point = quadraticPoint(from, control, safeTo, progress);
                const tangent = quadraticTangent(from, control, safeTo, progress);
                setFacingForMovement(duck, tangent.x);
                if (stack) {
                    const settleStart = .80;
                    let tiltFactor = 1;
                    if (raw > settleStart) {
                        const u = Math.min(1, (raw - settleStart) / (1 - settleStart));
                        const smooth = u * u * (3 - 2 * u);
                        tiltFactor = 1 - smooth;
                    }
                    stack.style.setProperty("--swim-tilt", `${(baseLean * tiltFactor).toFixed(3)}deg`);
                }
                setWorldPosition(duck, point.x, point.y);
                duck.dataset.x = point.x.toFixed(3);
                duck.dataset.y = point.y.toFixed(3);
                setDepth(duck, point.y);
                if (highFive) {
                    if (!highFiveStarted && raw >= highFiveStartRaw)
                        beginHighFive();
                    if (highFiveStarted && !highFiveFinished) {
                        const stationary = highFive.stationary;
                        if (!(stationary === null || stationary === void 0 ? void 0 : stationary.isConnected) || stationary.dataset.motionState !== "floating") {
                            endHighFive();
                        }
                        else if (Math.abs(raw - contactRaw) < .018) {
                            duck.classList.add("same-player-highfive-contact");
                            stationary.classList.add("same-player-highfive-contact");
                        }
                        else {
                            duck.classList.remove("same-player-highfive-contact");
                            stationary.classList.remove("same-player-highfive-contact");
                        }
                        if (raw >= highFiveEndRaw)
                            endHighFive();
                    }
                }
                checkDuckCollisions(duck);
                if (raw < 1) {
                    duck._moveFrame = requestAnimationFrame(frame);
                }
                else {
                    if (stack)
                        stack.style.setProperty("--swim-tilt", "0deg");
                    endHighFive();
                    resolve({ cancelled: false });
                }
            }
            duck._moveFrame = requestAnimationFrame(frame);
        });
    }
    function pointToSegmentProjection(point, from, to) {
        const dx = to.x - from.x;
        const dy = to.y - from.y;
        const len2 = dx * dx + dy * dy;
        if (len2 < .0001)
            return { t: 0, distance: distance(point, from) };
        const t = Math.max(0, Math.min(1, ((point.x - from.x) * dx + (point.y - from.y) * dy) / len2));
        const projected = { x: from.x + dx * t, y: from.y + dy * t };
        return { t, distance: distance(point, projected), projected };
    }
    function plannedSamePlayerHighFive(mover, from, to) {
        if (gangnamActive)
            return null;
        const playerId = String(mover.dataset.playerId || "");
        if (!playerId)
            return null;
        const travelDx = to.x - from.x;
        if (Math.abs(travelDx) < 4.0)
            return null;
        const direction = Math.sign(travelDx);
        let best = null;
        let bestScore = Infinity;
        for (const other of ducks.values()) {
            if (other === mover || !(other === null || other === void 0 ? void 0 : other.isConnected))
                continue;
            if (other.dataset.motionState !== "floating")
                continue;
            if (String(other.dataset.playerId || "") !== playerId)
                continue;
            if (!samePlayerPairReady(mover, other))
                continue;
            const op = currentPosition(other);
            const projection = pointToSegmentProjection(op, from, to);
            if (projection.t < .24 || projection.t > .76)
                continue;
            if (projection.distance > 6.2)
                continue;
            const score = projection.distance + Math.abs(projection.t - .5) * 2.5;
            if (score < bestScore) {
                best = { stationary: other, point: op, projection };
                bestScore = score;
            }
        }
        if (!best)
            return null;
        // Bring the pass line slightly closer so the raised front wings can
        // visibly overlap/touch instead of reading as two separate waves.
        const contactSpacing = 2.15;
        const contact = {
            x: best.point.x - direction * contactSpacing,
            y: best.point.y
        };
        const contactT = Math.max(.28, Math.min(.72, best.projection.t));
        const mt = 1 - contactT;
        const denom = 2 * mt * contactT;
        const control = {
            x: (contact.x - mt * mt * from.x - contactT * contactT * to.x) / denom,
            y: (contact.y - mt * mt * from.y - contactT * contactT * to.y) / denom
        };
        // Only accept the interaction if the resulting route stays within the
        // actual swimable pond. If not, keep the original random swim untouched.
        for (let i = 1; i < 24; i++) {
            const p = quadraticPoint(from, control, to, i / 24);
            if (!canDuckTravelAt(p.x, p.y))
                return null;
        }
        const key = collisionPairKey(mover, best.stationary);
        collisionPairs.set(key, performance.now());
        best.stationary.dataset.highFiveReserved = "true";
        clearTimeout(best.stationary._roamTimer);
        return {
            stationary: best.stationary,
            direction,
            contactT,
            control
        };
    }
    function scheduleRoam(duck, delay = 1000 + Math.random() * 5000) {
        clearTimeout(duck._roamTimer);
        duck._roamTimer = setTimeout(async () => {
            var _a;
            if (!duck.isConnected || duck.dataset.motionState !== "floating")
                return;
            if (activeSwimmers >= maxActiveSwimmers()) {
                scheduleRoam(duck, 800 + Math.random() * 1800);
                return;
            }
            const from = currentPosition(duck);
            const to = nearbyPoint(from);
            const pace = Number(duck.dataset.swimPace || "1");
            const duration = Math.max(4600, Math.min(10500, (3000 + distance(from, to) * 350) / pace));
            const highFive = plannedSamePlayerHighFive(duck, from, to);
            activeSwimmers++;
            duck.dataset.motionState = "swimming";
            duck.dataset.routeKind = "normal";
            duck.classList.remove("floating");
            if (highFive) {
                await animateMove(duck, from, to, duration, {
                    control: highFive.control,
                    highFive
                });
                if ((_a = highFive.stationary) === null || _a === void 0 ? void 0 : _a.isConnected) {
                    highFive.stationary.dataset.highFiveReserved = "false";
                }
            }
            else {
                await animateRoute(duck, from, to, duration);
            }
            activeSwimmers = Math.max(0, activeSwimmers - 1);
            if (!duck.isConnected)
                return;
            if (duck.dataset.routeKind !== "normal")
                return;
            duck.dataset.routeKind = "";
            duck.dataset.motionState = "floating";
            duck.classList.add("floating");
            if (!runPendingClickScoot(duck)) {
                scheduleRoam(duck, 3200 + Math.random() * 9000);
            }
        }, delay);
    }
    function setDuckFace(duck, faceName) {
        const face = duck.querySelector(".swim-face");
        if (!face)
            return;
        if (!["neutral", "sad"].includes(faceName)) {
            cancelBlink(duck, false);
            cancelIdleWingFlick(duck);
        }
        else if (duck.dataset.blinking === "true") {
            cancelBlink(duck, false);
        }
        face.src = swimFaceSrc(faceName, duck.dataset.featherTone);
        duck.dataset.face = faceName;
    }
    function chooseIdleFace(duck, forceChange = false) {
        const current = duck.dataset.idleFace || "neutral";
        let next = Math.random() < .68 ? "neutral" : "sad";
        if (forceChange && next === current) {
            next = current === "neutral" ? "sad" : "neutral";
        }
        duck.dataset.idleFace = next;
        return next;
    }
    function restoreIdleFace(duck) {
        if (!duck.isConnected || duck.dataset.reacting === "true")
            return;
        setDuckFace(duck, duck.dataset.idleFace || "neutral");
    }
    function randomBlinkGap() {
        return 6500 + Math.random() * 10500;
    }
    function cancelBlink(duck, restore = false) {
        clearTimeout(duck._blinkReturnTimer);
        clearTimeout(duck._doubleBlinkTimer);
        clearTimeout(duck._doubleBlinkReturnTimer);
        duck._blinkReturnTimer = null;
        duck._doubleBlinkTimer = null;
        duck._doubleBlinkReturnTimer = null;
        duck.dataset.blinking = "false";
        // v0.89: blink cancellation must not clear click-scoot state.
        // reactToClick() changes the face immediately, which calls cancelBlink();
        // clearing these flags here was cancelling the requested scoot before it began.
        if (restore && duck.isConnected &&
            duck.dataset.reacting !== "true" &&
            duck.dataset.collisionEscaping !== "true") {
            const idleFace = duck.dataset.idleFace || "neutral";
            const face = duck.querySelector(".swim-face");
            if (face) {
                face.src = swimFaceSrc(idleFace, duck.dataset.featherTone);
                duck.dataset.face = idleFace;
            }
        }
    }
    function canBlink(duck) {
        return duck.isConnected &&
            ["floating", "swimming"].includes(duck.dataset.motionState) &&
            duck.dataset.reacting !== "true" &&
            duck.dataset.collisionEscaping !== "true" &&
            !duck.classList.contains("collision-bump") &&
            !duck.classList.contains("reacting") &&
            ["neutral", "sad"].includes(duck.dataset.face || "neutral");
    }
    function showBlinkFrame(duck) {
        if (!canBlink(duck))
            return false;
        const face = duck.querySelector(".swim-face");
        if (!face)
            return false;
        const idleFace = duck.dataset.idleFace === "sad" ? "sad" : "neutral";
        face.src = swimBlinkSrc(idleFace, duck.dataset.featherTone);
        duck.dataset.blinking = "true";
        return true;
    }
    function finishBlinkFrame(duck) {
        if (!duck.isConnected)
            return;
        duck.dataset.blinking = "false";
        duck.dataset.clickScootPending = "false";
        duck.dataset.clickScooting = "false";
        if (!canBlink(duck))
            return;
        const idleFace = duck.dataset.idleFace || "neutral";
        const face = duck.querySelector(".swim-face");
        if (face) {
            face.src = swimFaceSrc(idleFace, duck.dataset.featherTone);
            duck.dataset.face = idleFace;
        }
    }
    function playBlink(duck) {
        if (!showBlinkFrame(duck))
            return;
        const doubleBlink = Math.random() < .14;
        duck._blinkReturnTimer = setTimeout(() => {
            finishBlinkFrame(duck);
            if (!doubleBlink || !canBlink(duck))
                return;
            duck._doubleBlinkTimer = setTimeout(() => {
                if (!showBlinkFrame(duck))
                    return;
                duck._doubleBlinkReturnTimer = setTimeout(() => {
                    finishBlinkFrame(duck);
                }, 95 + Math.random() * 45);
            }, 85 + Math.random() * 65);
        }, 100 + Math.random() * 55);
    }
    function scheduleBlink(duck, delay = randomBlinkGap()) {
        clearTimeout(duck._blinkTimer);
        duck._blinkTimer = setTimeout(() => {
            if (!duck.isConnected)
                return;
            if (canBlink(duck)) {
                playBlink(duck);
                scheduleBlink(duck, randomBlinkGap());
            }
            else {
                scheduleBlink(duck, 1800 + Math.random() * 3200);
            }
        }, delay);
    }
    function randomIdleWingGap() {
        return 30000 + Math.random() * 48000;
    }
    function cancelIdleWingFlick(duck) {
        clearTimeout(duck._idleWingEndTimer);
        duck._idleWingEndTimer = null;
        duck.classList.remove("idle-wing-front-flick", "idle-wing-back-flick");
    }
    function canIdleWingFlick(duck) {
        return duck.isConnected &&
            duck.dataset.motionState === "floating" &&
            duck.dataset.reacting !== "true" &&
            duck.dataset.collisionEscaping !== "true" &&
            duck.dataset.blinking !== "true" &&
            !duck.classList.contains("collision-bump") &&
            !duck.classList.contains("reacting") &&
            ["neutral", "sad"].includes(duck.dataset.face || "neutral");
    }
    function playIdleWingFlick(duck) {
        if (!canIdleWingFlick(duck))
            return false;
        cancelIdleWingFlick(duck);
        const backWing = Math.random() < .28;
        duck.classList.add(backWing ? "idle-wing-back-flick" : "idle-wing-front-flick");
        duck._idleWingEndTimer = setTimeout(() => {
            if (!duck.isConnected)
                return;
            cancelIdleWingFlick(duck);
        }, backWing ? 620 : 560);
        return true;
    }
    function scheduleIdleWingFlick(duck, delay = randomIdleWingGap()) {
        clearTimeout(duck._idleWingTimer);
        duck._idleWingTimer = setTimeout(() => {
            if (!duck.isConnected)
                return;
            const now = performance.now();
            if (canIdleWingFlick(duck) && now >= nextGlobalIdleWingAt) {
                if (playIdleWingFlick(duck)) {
                    nextGlobalIdleWingAt = now + 1100 + Math.random() * 1300;
                }
                scheduleIdleWingFlick(duck, randomIdleWingGap());
            }
            else {
                const globalWait = Math.max(0, nextGlobalIdleWingAt - now);
                scheduleIdleWingFlick(duck, globalWait + 4500 + Math.random() * 8500);
            }
        }, delay);
    }
    function scheduleIdleLife(duck) {
        scheduleBlink(duck, 1800 + Math.random() * 8500);
        scheduleIdleWingFlick(duck, 12000 + Math.random() * 30000);
    }
    function scheduleMoodShift(duck, delay = 8000 + Math.random() * 10000) {
        clearTimeout(duck._moodTimer);
        duck._moodTimer = setTimeout(() => {
            if (!duck.isConnected)
                return;
            if (["floating", "swimming"].includes(duck.dataset.motionState) &&
                duck.dataset.reacting !== "true" &&
                duck.dataset.blinking !== "true") {
                // Most ducks look neutral, but some remain sad and moods can change
                // occasionally so the pond does not feel like a wall of identical faces.
                const forceChange = Math.random() < .42;
                const face = chooseIdleFace(duck, forceChange);
                setDuckFace(duck, face);
            }
            scheduleMoodShift(duck, 9000 + Math.random() * 13000);
        }, delay);
    }
    function snakeTargetScore(duck) {
        // Only strike a duck that has settled. Interrupting an in-flight roam would
        // leave the older animation promise unresolved; the watcher checks again
        // every 700ms, so a duck that stops in the threat zone is caught immediately.
        if (!(duck === null || duck === void 0 ? void 0 : duck.isConnected) || duck.dataset.motionState !== "floating")
            return Infinity;
        const point = currentPosition(duck);
        if (![point.x, point.y].every(Number.isFinite))
            return Infinity;
        const nx = (point.x - SNAKE_THREAT_POINT.x) / SNAKE_ENGAGE_RADIUS_X;
        const ny = (point.y - SNAKE_THREAT_POINT.y) / SNAKE_ENGAGE_RADIUS_Y;
        const score = nx * nx + ny * ny;
        return score <= 1 ? score : Infinity;
    }
    function nearestSnakeTarget() {
        let target = null;
        let bestScore = Infinity;
        for (const duck of ducks.values()) {
            const score = snakeTargetScore(duck);
            if (score < bestScore) {
                target = duck;
                bestScore = score;
            }
        }
        return target;
    }
    function snakePanicScore(duck) {
        if (!(duck === null || duck === void 0 ? void 0 : duck.isConnected) || duck.dataset.motionState !== "floating")
            return Infinity;
        const point = currentPosition(duck);
        if (![point.x, point.y].every(Number.isFinite))
            return Infinity;
        const nx = (point.x - SNAKE_PANIC_POINT.x) / SNAKE_PANIC_RADIUS_X;
        const ny = (point.y - SNAKE_PANIC_POINT.y) / SNAKE_PANIC_RADIUS_Y;
        const score = nx * nx + ny * ny;
        return score <= 1 ? score : Infinity;
    }
    function snakePanicDucks(primaryTarget = null) {
        const victims = [];
        for (const duck of ducks.values()) {
            if (snakePanicScore(duck) < Infinity)
                victims.push(duck);
        }
        // The locked strike target must always react even if it drifted a fraction
        // outside the broader zone during the mouth-open anticipation.
        if ((primaryTarget === null || primaryTarget === void 0 ? void 0 : primaryTarget.isConnected) && !victims.includes(primaryTarget))
            victims.push(primaryTarget);
        return victims;
    }
    function setSnakePose(pose) {
        if (!snakeEvent || !snakeSprite)
            return;
        snakeEvent.className = `snake-event ${pose}`;
        if (["is-rising", "is-peeking", "is-descending", "is-dropping"].includes(pose)) {
            snakeSprite.src = SNAKE_ASSETS.closed;
        }
        else if (pose === "is-open") {
            snakeSprite.src = SNAKE_ASSETS.open;
        }
        else if (pose === "is-striking") {
            snakeSprite.src = SNAKE_ASSETS.strike;
        }
    }
    function hideSnakeImmediately() {
        if (!snakeEvent || !snakeSprite)
            return;
        snakeEvent.className = "snake-event is-hidden";
        snakeSprite.removeAttribute("src");
    }
    function snakeEscapePoint(duck) {
        const from = currentPosition(duck);
        let dx = from.x - SNAKE_THREAT_POINT.x;
        let dy = from.y - SNAKE_THREAT_POINT.y;
        let length = Math.hypot(dx, dy);
        if (length < .1) {
            dx = -1;
            dy = -.15;
            length = Math.hypot(dx, dy);
        }
        dx /= length;
        dy /= length;
        // A snake escape is deliberately much more abrupt and committed than the
        // normal collision scoot. Try a few slight angle variants so the duck still
        // lands in valid water near the bank.
        for (const distanceAway of [15, 12, 9]) {
            for (const angleOffset of [0, .22, -.22, .40, -.40]) {
                const c = Math.cos(angleOffset);
                const s = Math.sin(angleOffset);
                const rx = dx * c - dy * s;
                const ry = dx * s + dy * c;
                const candidate = {
                    x: from.x + rx * distanceAway,
                    y: from.y + ry * distanceAway * .62
                };
                if (canDuckStopAt(candidate.x, candidate.y) && segmentClear(from, candidate))
                    return candidate;
            }
        }
        return nearbyPoint(from);
    }
    async function startSnakePanic(duck) {
        if (!(duck === null || duck === void 0 ? void 0 : duck.isConnected))
            return;
        if (duck.dataset.motionState !== "floating")
            return;
        clearTimeout(duck._roamTimer);
        duck.dataset.motionState = "swimming";
        duck.dataset.collisionEscaping = "false";
        duck.dataset.clickScooting = "false";
        duck.classList.remove("floating", "collision-bump", "reaction-angry");
        duck.classList.add("reacting", "snake-panic", "reaction-surprised");
        duck.dataset.reacting = "true";
        setDuckFace(duck, "surprised");
        const from = currentPosition(duck);
        const to = snakeEscapePoint(duck);
        const distanceAway = distance(from, to);
        playScootSound(duck, { panic: true });
        activeSwimmers++;
        try {
            await animateMove(duck, from, to, Math.max(620, Math.min(980, 440 + distanceAway * 34)));
        }
        finally {
            activeSwimmers = Math.max(0, activeSwimmers - 1);
        }
        if (!duck.isConnected)
            return;
        duck.classList.remove("reacting", "snake-panic", "reaction-surprised");
        duck.dataset.reacting = "false";
        duck.dataset.motionState = "floating";
        duck.classList.add("floating");
        restoreIdleFace(duck);
        scheduleRoam(duck, 2400 + Math.random() * 3600);
    }
    async function runSnakeSequence(initialTarget = null, token = snakeRunToken, allowAttack = true) {
        if (!snakeEventEnabled || snakeBusy || token !== snakeRunToken)
            return;
        snakeBusy = true;
        try {
            // Deliberate readable check: two seconds rising from behind the reeds,
            // two seconds fully visible, then decide whether to attack.
            setSnakePose("is-rising");
            await sleep(2000);
            if (!snakeEventEnabled || token !== snakeRunToken)
                return;
            setSnakePose("is-peeking");
            await sleep(2000);
            if (!snakeEventEnabled || token !== snakeRunToken)
                return;
            // Only evaluate the strike at the END of the linger. A duck can therefore
            // swim into range while the snake is watching and trigger the attack.
            let target = null;
            if (allowAttack) {
                target = (initialTarget === null || initialTarget === void 0 ? void 0 : initialTarget.isConnected) && snakeTargetScore(initialTarget) < Infinity
                    ? initialTarget
                    : nearestSnakeTarget();
            }
            if (!target) {
                setSnakePose("is-descending");
                await sleep(2000);
                hideSnakeImmediately();
                snakeNextPeekAt = performance.now() + 9000 + Math.random() * 12000;
                return;
            }
            setSnakePose("is-open");
            await sleep(210);
            if (!snakeEventEnabled || token !== snakeRunToken)
                return;
            // Everyone visually in the bank-biased strike/panic corridor scatters as
            // the snake launches, rather than only one arbitrarily chosen duck.
            const panicPromises = snakePanicDucks(target).map(duck => startSnakePanic(duck));
            setSnakePose("is-striking");
            playSnakeHissSound();
            await sleep(360);
            if (!snakeEventEnabled || token !== snakeRunToken)
                return;
            // Recoil through the existing open/closed poses, then retreat slowly
            // behind the same reed-bank anchor.
            setSnakePose("is-open");
            await sleep(170);
            setSnakePose("is-peeking");
            await sleep(130);
            setSnakePose("is-descending");
            await sleep(2000);
            hideSnakeImmediately();
            snakeNextEligibleAt = performance.now() + 30000 + Math.random() * 30000;
            snakeNextPeekAt = performance.now() + 8500 + Math.random() * 13000;
            void Promise.allSettled(panicPromises);
        }
        finally {
            snakeBusy = false;
        }
    }
    function snakeWatchTick() {
        clearTimeout(snakeWatchTimer);
        if (!snakeEventEnabled)
            return;
        if (gangnamActive) {
            snakeWatchTimer = setTimeout(snakeWatchTick, 700);
            return;
        }
        const now = performance.now();
        if (!snakeBusy) {
            const attackEligible = now >= snakeNextEligibleAt;
            const target = attackEligible ? nearestSnakeTarget() : null;
            if (target) {
                void runSnakeSequence(target, snakeRunToken, true);
            }
            else if (now >= snakeNextPeekAt) {
                // Peeking is independent of the 30–60 second strike cooldown.
                void runSnakeSequence(null, snakeRunToken, attackEligible);
            }
        }
        snakeWatchTimer = setTimeout(snakeWatchTick, 700);
    }
    function enableSnakeEvent() {
        snakeEventEnabled = true;
        snakeRunToken++;
        snakeBusy = false;
        hideSnakeImmediately();
        const now = performance.now();
        snakeNextEligibleAt = now + 5500 + Math.random() * 4500;
        snakeNextPeekAt = now + 6500 + Math.random() * 6500;
        snakeWatchTick();
    }
    function disableSnakeEvent() {
        snakeEventEnabled = false;
        snakeRunToken++;
        snakeBusy = false;
        if (snakeWatchTimer)
            clearTimeout(snakeWatchTimer);
        snakeWatchTimer = null;
        snakeNextEligibleAt = Infinity;
        snakeNextPeekAt = Infinity;
        hideSnakeImmediately();
    }
    function collisionPairKey(a, b) {
        const aId = Number(a.dataset.duckId);
        const bId = Number(b.dataset.duckId);
        return aId < bId ? `${aId}:${bId}` : `${bId}:${aId}`;
    }
    function ducksAreTouching(a, b) {
        const ap = currentPosition(a);
        const bp = currentPosition(b);
        if (![ap.x, ap.y, bp.x, bp.y].every(Number.isFinite))
            return false;
        // Elliptical hit area: ducks are visually wider than they are tall.
        const nx = (ap.x - bp.x) / 3.7;
        const ny = (ap.y - bp.y) / 2.8;
        return nx * nx + ny * ny < 1;
    }
    function collisionEscapePoint(duck, sourceDuck) {
        const from = currentPosition(duck);
        const source = currentPosition(sourceDuck);
        let dx = from.x - source.x;
        let dy = from.y - source.y;
        let length = Math.hypot(dx, dy);
        if (length < .1) {
            const angle = Math.random() * Math.PI * 2;
            dx = Math.cos(angle);
            dy = Math.sin(angle);
            length = 1;
        }
        dx /= length;
        dy /= length;
        for (const distanceAway of [10, 8, 6]) {
            for (const angleOffset of [0, .28, -.28, .5, -.5]) {
                const c = Math.cos(angleOffset);
                const s = Math.sin(angleOffset);
                const rx = dx * c - dy * s;
                const ry = dx * s + dy * c;
                const candidate = {
                    x: from.x + rx * distanceAway,
                    y: from.y + ry * distanceAway * .62
                };
                if (canDuckStopAt(candidate.x, candidate.y) && segmentClear(from, candidate)) {
                    return candidate;
                }
            }
        }
        return nearbyPoint(from);
    }
    async function startCollisionEscape(duck, sourceDuck) {
        if (!duck.isConnected || duck.dataset.motionState !== "floating")
            return;
        if (duck.dataset.collisionEscaping === "true")
            return;
        duck.dataset.collisionEscaping = "true";
        clearTimeout(duck._roamTimer);
        // The duck that actually scoots away should look startled, not angry.
        setDuckFace(duck, "surprised");
        const from = currentPosition(duck);
        const to = collisionEscapePoint(duck, sourceDuck);
        const distanceAway = distance(from, to);
        if (distanceAway < .5) {
            duck.dataset.collisionEscaping = "false";
            duck.dataset.nextCollisionReactionAt = String(performance.now() + 2500 + Math.random() * 6500);
            restoreIdleFace(duck);
            scheduleRoam(duck, 1800 + Math.random() * 2500);
            return;
        }
        duck.dataset.motionState = "swimming";
        duck.classList.remove("floating");
        playScootSound(duck);
        activeSwimmers++;
        await animateRoute(duck, from, to, Math.max(1900, Math.min(3200, 1250 + distanceAway * 160)));
        activeSwimmers = Math.max(0, activeSwimmers - 1);
        if (!duck.isConnected)
            return;
        duck.dataset.motionState = "floating";
        duck.dataset.collisionEscaping = "false";
        duck.classList.add("floating");
        restoreIdleFace(duck);
        if (!runPendingClickScoot(duck)) {
            scheduleRoam(duck, 3600 + Math.random() * 5500);
        }
    }
    function samePlayerPairReady(a, b, now = performance.now()) {
        if (!(a === null || a === void 0 ? void 0 : a.isConnected) || !(b === null || b === void 0 ? void 0 : b.isConnected))
            return false;
        if (a.dataset.reacting === "true" || b.dataset.reacting === "true")
            return false;
        if (a.dataset.highFiveActive === "true" || b.dataset.highFiveActive === "true")
            return false;
        if (a.dataset.highFiveReserved === "true" || b.dataset.highFiveReserved === "true")
            return false;
        if (a.classList.contains("snake-panic") || b.classList.contains("snake-panic"))
            return false;
        const key = collisionPairKey(a, b);
        return now - Number(collisionPairs.get(key) || 0) >= 9000;
    }
    function fightEligibleDuck(duck) {
        if (TV_BROWSER)
            return false;
        if (!(duck === null || duck === void 0 ? void 0 : duck.isConnected) || duck.dataset.motionState !== "floating")
            return false;
        if (duck.dataset.reacting === "true" || duck.dataset.fightActive === "true")
            return false;
        if (duck.dataset.highFiveActive === "true" || duck.dataset.highFiveReserved === "true")
            return false;
        if (duck.classList.contains("snake-panic"))
            return false;
        if (duckHasFlamingo(duck))
            return false;
        return true;
    }
    function fightTapEligibleDuck(duck) {
        if (TV_BROWSER)
            return false;
        if (!(duck === null || duck === void 0 ? void 0 : duck.isConnected) || duck.dataset.motionState !== "floating")
            return false;
        if (duck.dataset.fightActive === "true")
            return false;
        if (duck.dataset.highFiveActive === "true" || duck.dataset.highFiveReserved === "true")
            return false;
        if (duck.classList.contains("snake-panic"))
            return false;
        if (duckHasFlamingo(duck))
            return false;
        return true;
    }
    function clearDuckClickReaction(duck) {
        if (!(duck === null || duck === void 0 ? void 0 : duck.isConnected))
            return;
        duck.classList.remove("reacting", "reaction-angry", "reaction-surprised", "fight-armed");
        duck.dataset.reacting = "false";
        duck.dataset.clickScootPending = "false";
        restoreIdleFace(duck);
    }
    function cancelArmedFight({ resumeScoot = false } = {}) {
        if (armedFightTimer)
            clearTimeout(armedFightTimer);
        armedFightTimer = null;
        const duck = armedFightDuck;
        armedFightDuck = null;
        if (!(duck === null || duck === void 0 ? void 0 : duck.isConnected))
            return;
        duck.classList.remove("fight-armed");
        duck.dataset.reacting = "false";
        restoreIdleFace(duck);
        if (resumeScoot) {
            duck.dataset.clickScootPending = "true";
            setTimeout(() => runPendingClickScoot(duck), 20);
        }
    }
    function armDuckForFight(duck) {
        cancelArmedFight({ resumeScoot: true });
        armedFightDuck = duck;
        duck.classList.add("fight-armed");
        duck.dataset.clickScootPending = "false";
        duck.dataset.reacting = "true";
        setDuckFace(duck, "angry");
        armedFightTimer = setTimeout(() => {
            if (armedFightDuck !== duck)
                return;
            cancelArmedFight({ resumeScoot: true });
        }, FIGHT_CHALLENGE_WINDOW_MS);
    }
    function nearbyFightPairs(maxDistance = FIGHT_TAP_MAX_DISTANCE) {
        const eligible = [...ducks.values()].filter(fightEligibleDuck);
        const pairs = [];
        for (let i = 0; i < eligible.length - 1; i++) {
            for (let j = i + 1; j < eligible.length; j++) {
                const a = eligible[i];
                const b = eligible[j];
                const d = distance(currentPosition(a), currentPosition(b));
                if (d <= maxDistance)
                    pairs.push({ a, b, d });
            }
        }
        return pairs;
    }
    function fightAlignmentFor(a, b) {
        const ap = currentPosition(a);
        const bp = currentPosition(b);
        const mid = { x: (ap.x + bp.x) / 2, y: (ap.y + bp.y) / 2 };
        const spacing = 5.8;
        const candidates = [0, -2.5, 2.5, -5, 5];
        for (const yOffset of candidates) {
            const y = mid.y + yOffset;
            const left = { x: mid.x - spacing / 2, y };
            const right = { x: mid.x + spacing / 2, y };
            if (canDuckStopAt(left.x, left.y) && canDuckStopAt(right.x, right.y))
                return { left, right };
        }
        return {
            left: nearestValidStoppingPoint({ x: mid.x - spacing / 2, y: mid.y }),
            right: nearestValidStoppingPoint({ x: mid.x + spacing / 2, y: mid.y })
        };
    }
    function animateFightMove(duck, from, to, duration) {
        return new Promise(resolve => {
            const started = performance.now();
            const dx = to.x - from.x;
            const dy = to.y - from.y;
            function frame(now) {
                if (!(duck === null || duck === void 0 ? void 0 : duck.isConnected))
                    return resolve();
                const raw = Math.min(1, (now - started) / duration);
                const eased = raw * raw * (3 - 2 * raw);
                const x = from.x + dx * eased;
                const y = from.y + dy * eased;
                setWorldPosition(duck, x, y);
                duck.dataset.x = x.toFixed(3);
                duck.dataset.y = y.toFixed(3);
                setDepth(duck, y);
                if (raw < 1)
                    duck._moveFrame = requestAnimationFrame(frame);
                else
                    resolve();
            }
            duck._moveFrame = requestAnimationFrame(frame);
        });
    }
    function fightBat(duck) {
        return (duck === null || duck === void 0 ? void 0 : duck.querySelector(".fight-arm-bat")) || null;
    }
    function fightWing(duck) {
        // Broad fight motion pivots the wing + bat together from the shoulder.
        return (duck === null || duck === void 0 ? void 0 : duck.querySelector(".swim-fight-arm")) || null;
    }
    function fightRearWing(duck) {
        return (duck === null || duck === void 0 ? void 0 : duck.querySelector(".swim-wing-back")) || null;
    }
    function fightAnimation(element, frames, options) {
        if (!(element === null || element === void 0 ? void 0 : element.animate))
            return Promise.resolve();
        const animation = element.animate(frames, options);
        return animation.finished.catch(() => { });
    }
    function spawnFightSpark(left, right) {
        if (!duckLayer || !(left === null || left === void 0 ? void 0 : left.isConnected) || !(right === null || right === void 0 ? void 0 : right.isConnected))
            return;
        const lp = currentPosition(left);
        const rp = currentPosition(right);
        const spark = document.createElement("span");
        spark.className = "fight-clash-spark";
        spark.setAttribute("aria-hidden", "true");
        for (let i = 0; i < 6; i++) {
            const ray = document.createElement("i");
            ray.style.setProperty("--spark-angle", `${i * 60 + (Math.random() * 12 - 6)}deg`);
            ray.style.setProperty("--spark-length", `${10 + Math.random() * 9}px`);
            spark.appendChild(ray);
        }
        const centre = document.createElement("b");
        spark.appendChild(centre);
        setWorldPosition(spark, (lp.x + rp.x) / 2, (lp.y + rp.y) / 2 - 2.6);
        duckLayer.appendChild(spark);
        setTimeout(() => spark.remove(), 240);
    }
    async function animateFightClash(left, right, attacker, durationMs) {
        const leftBat = fightBat(left);
        const rightBat = fightBat(right);
        const leftWing = fightWing(left);
        const rightWing = fightWing(right);
        const attackerIsLeft = attacker === left;
        const defenderDelay = 45 + Math.random() * 55;
        const swing = Math.max(250, Math.round(durationMs * .58));
        // v0.133: preserve the v0.131 clash rhythm, but keep every bat rotation
        // around the bottom of the black handle. No CSS-pixel translations are used
        // here: the bat grip is already anchored to the front-wing grip point.
        const attackFrames = [
            { transform: FIGHT_BAT_POSE.ready },
            { transform: FIGHT_BAT_POSE.attackHigh, offset: .60 },
            { transform: FIGHT_BAT_POSE.attackRecover }
        ];
        const defendFrames = [
            { transform: FIGHT_BAT_POSE.ready },
            { transform: FIGHT_BAT_POSE.defendHigh, offset: .60 },
            { transform: FIGHT_BAT_POSE.defendRecover }
        ];
        const wingAttack = [
            { transform: "rotate(-2deg)" },
            { transform: "rotate(18deg)", offset: .60 },
            { transform: "rotate(2deg)" }
        ];
        const wingDefend = [
            { transform: "rotate(4deg)" },
            { transform: "rotate(-14deg)", offset: .60 },
            { transform: "rotate(-2deg)" }
        ];
        const tasks = [];
        if (attackerIsLeft) {
            tasks.push(fightAnimation(leftBat, attackFrames, { duration: swing, easing: "ease-in-out" }));
            tasks.push(fightAnimation(leftWing, wingAttack, { duration: swing, easing: "ease-in-out" }));
            await sleep(defenderDelay);
            tasks.push(fightAnimation(rightBat, defendFrames, { duration: swing - defenderDelay, easing: "ease-in-out" }));
            tasks.push(fightAnimation(rightWing, wingDefend, { duration: swing - defenderDelay, easing: "ease-in-out" }));
        }
        else {
            tasks.push(fightAnimation(rightBat, attackFrames, { duration: swing, easing: "ease-in-out" }));
            tasks.push(fightAnimation(rightWing, wingAttack, { duration: swing, easing: "ease-in-out" }));
            await sleep(defenderDelay);
            tasks.push(fightAnimation(leftBat, defendFrames, { duration: swing - defenderDelay, easing: "ease-in-out" }));
            tasks.push(fightAnimation(leftWing, wingDefend, { duration: swing - defenderDelay, easing: "ease-in-out" }));
        }
        const sparkDelay = Math.max(80, Math.round(swing * .58) - defenderDelay);
        const sparkTimer = setTimeout(() => {
            spawnFightSpark(left, right);
            playFightClashSound(left, right, false);
        }, sparkDelay);
        await Promise.all(tasks);
        clearTimeout(sparkTimer);
        await sleep(Math.max(90, durationMs - swing));
    }
    async function animateFightFinisher(left, right, winner, loser) {
        var _a, _b;
        const winnerBat = fightBat(winner);
        const winnerWing = fightWing(winner);
        const loserBat = fightBat(loser);
        const loserWing = fightWing(loser);
        // A short held beat makes the final blow read as a deliberate finish rather
        // than another clash in the loop. Faces change only as the winner commits.
        await sleep(320);
        setDuckFace(winner, "maniacal");
        setDuckFace(loser, "surprised");
        const swing = 430;
        const winnerBatFrames = [
            { transform: FIGHT_BAT_POSE.ready },
            { transform: "translate(-50%, -29.2%) rotate(96deg)", offset: .64 },
            { transform: FIGHT_BAT_POSE.attackRecover }
        ];
        const winnerWingFrames = [
            { transform: "rotate(0deg)" },
            { transform: "rotate(29deg)", offset: .64 },
            { transform: "rotate(5deg)" }
        ];
        // The loser does not counter-swing. Hold the ready pose so the decisive
        // strike has a clear attacker/defender read, then the existing bat throw
        // and escape sequence takes over immediately afterwards.
        (_a = loserBat === null || loserBat === void 0 ? void 0 : loserBat.getAnimations) === null || _a === void 0 ? void 0 : _a.call(loserBat).forEach(animation => animation.cancel());
        (_b = loserWing === null || loserWing === void 0 ? void 0 : loserWing.getAnimations) === null || _b === void 0 ? void 0 : _b.call(loserWing).forEach(animation => animation.cancel());
        const sparkTimer = setTimeout(() => {
            spawnFightSpark(left, right);
            playFightClashSound(left, right, true);
        }, Math.round(swing * .64));
        await Promise.all([
            fightAnimation(winnerBat, winnerBatFrames, { duration: swing, easing: "cubic-bezier(.18,.82,.22,1)" }),
            fightAnimation(winnerWing, winnerWingFrames, { duration: swing, easing: "cubic-bezier(.18,.82,.22,1)" })
        ]);
        clearTimeout(sparkTimer);
        await sleep(90);
    }
    async function fightLoserScoot(loser, winner) {
        if (!(loser === null || loser === void 0 ? void 0 : loser.isConnected))
            return;
        const bat = fightBat(loser);
        // Keep the successful v0.133 "throw the bat away" beat before the duck
        // turns tail. The normal swim wings take over once fight-ready is removed.
        if (bat) {
            await fightAnimation(bat, [
                { transform: FIGHT_BAT_POSE.ready, opacity: 1 },
                { transform: FIGHT_BAT_POSE.loserDrop, opacity: 0 }
            ], { duration: 280, easing: "ease-in" });
        }
        loser.classList.remove("fight-ready");
        const from = currentPosition(loser);
        const away = collisionEscapePoint(loser, winner);
        const dx = away.x - from.x;
        // Explicitly turn away before the escape starts. animateRoute then uses the
        // same facing/curved-motion machinery as a normal click scoot.
        setFacingForMovement(loser, dx);
        await sleep(90);
        loser.dataset.motionState = "swimming";
        loser.classList.remove("floating");
        loser.classList.add("fight-loser-scoot");
        playScootSound(loser, { fight: true });
        const distanceAway = distance(from, away);
        await animateRoute(loser, from, away, Math.max(1250, Math.min(1900, 900 + distanceAway * 82)));
        loser.classList.remove("fight-loser-scoot");
        loser.dataset.motionState = "floating";
        loser.classList.add("floating");
    }
    async function winnerVictory(winner) {
        if (!(winner === null || winner === void 0 ? void 0 : winner.isConnected))
            return;
        winner.classList.add("fight-victory");
        const bat = fightBat(winner);
        const wing = fightWing(winner);
        const rear = fightRearWing(winner);
        const tasks = [
            fightAnimation(bat, [
                { transform: FIGHT_BAT_POSE.ready },
                { transform: FIGHT_BAT_POSE.victory }
            ], { duration: 520, easing: "ease-out", fill: "forwards" }),
            fightAnimation(wing, [
                { transform: "rotate(0deg)" },
                { transform: "rotate(72deg)" }
            ], { duration: 520, easing: "ease-out", fill: "forwards" }),
            fightAnimation(rear, [
                { opacity: .4, transform: "rotate(20deg)" },
                { opacity: 1, transform: "rotate(82deg) translateY(-4%)" }
            ], { duration: 520, easing: "ease-out", fill: "forwards" })
        ];
        await Promise.all(tasks);
        await sleep(1150);
        if (bat) {
            // Reverse the ignition gag: retract the visible bat from blade toward
            // handle while it remains raised, then let the handle vanish.
            playFightPowerDownSound(winner);
            await fightAnimation(bat, [
                { transform: FIGHT_BAT_POSE.victory, opacity: 1, clipPath: "inset(0 0 0 0)" },
                { transform: FIGHT_BAT_POSE.victory, opacity: 1, clipPath: "inset(0 0 69% 0)", offset: .82 },
                { transform: FIGHT_BAT_POSE.victory, opacity: 0, clipPath: "inset(0 0 69% 0)" }
            ], { duration: 520, easing: "ease-in", fill: "forwards" });
        }
        if (bat)
            bat.getAnimations().forEach(a => a.cancel());
        if (wing)
            wing.getAnimations().forEach(a => a.cancel());
        if (rear)
            rear.getAnimations().forEach(a => a.cancel());
        winner.classList.remove("fight-ready", "fight-victory");
    }
    async function runDuckFight(a, b) {
        var _a;
        if (fightBusy || !fightEligibleDuck(a) || !fightEligibleDuck(b))
            return false;
        cancelArmedFight({ resumeScoot: false });
        fightBusy = true;
        randomFightNextEligibleAt = performance.now() + RANDOM_FIGHT_COOLDOWN_MS;
        const actors = [a, b];
        const winner = Math.random() < .5 ? a : b;
        const loser = winner === a ? b : a;
        const alignment = fightAlignmentFor(a, b);
        const leftActor = currentPosition(a).x <= currentPosition(b).x ? a : b;
        const rightActor = leftActor === a ? b : a;
        try {
            await Promise.all(FIGHT_ASSETS ? [preloadAndDecodeImage(FIGHT_ASSETS.bat), preloadAndDecodeImage(FIGHT_ASSETS.maniacal)] : []);
            for (const duck of actors) {
                clearTimeout(duck._roamTimer);
                duck.dataset.fightActive = "true";
                duck.dataset.reacting = "true";
                duck.dataset.motionState = "fighting";
                duck.dataset.routeKind = "fight";
                duck.classList.remove("floating");
                duck.classList.add("fight-active");
            }
            // Both fighters stay angry through the setup and normal duel. The faces
            // change only when the winner commits to the decisive finishing blow.
            for (const duck of actors)
                setDuckFace(duck, "angry");
            const leftFrom = currentPosition(leftActor);
            const rightFrom = currentPosition(rightActor);
            setFacingForMovement(leftActor, 1);
            setFacingForMovement(rightActor, -1);
            await Promise.all([
                animateFightMove(leftActor, leftFrom, alignment.left, 950),
                animateFightMove(rightActor, rightFrom, alignment.right, 950)
            ]);
            setFacingForMovement(leftActor, 1);
            setFacingForMovement(rightActor, -1);
            // v0.135: the visible front fight wing now performs the draw itself.
            // The bat is grip-locked from frame one and progressively revealed from
            // the handle downward while the arm lifts, so it reads as coming out of
            // the pond instead of floating through open air.
            for (const duck of actors)
                duck.classList.add("fight-drawing");
            playFightIgnitionSound(leftActor, 0);
            playFightIgnitionSound(rightActor, 0.065);
            await sleep(650);
            for (const duck of actors) {
                duck.classList.remove("fight-drawing");
                duck.classList.add("fight-ready");
            }
            await sleep(280);
            const clashRhythm = [680, 520, 760, 470, 710, 560];
            const attackerPattern = [leftActor, rightActor, leftActor, leftActor, rightActor, loser];
            for (let hit = 0; hit < clashRhythm.length; hit++) {
                await animateFightClash(leftActor, rightActor, attackerPattern[hit], clashRhythm[hit]);
            }
            await animateFightFinisher(leftActor, rightActor, winner, loser);
            await Promise.all([
                fightLoserScoot(loser, winner),
                winnerVictory(winner)
            ]);
        }
        finally {
            for (const duck of actors) {
                if (!(duck === null || duck === void 0 ? void 0 : duck.isConnected))
                    continue;
                const bat = fightBat(duck);
                const wing = fightWing(duck);
                const rear = fightRearWing(duck);
                for (const el of [bat, wing, rear]) {
                    (_a = el === null || el === void 0 ? void 0 : el.getAnimations) === null || _a === void 0 ? void 0 : _a.call(el).forEach(anim => anim.cancel());
                    if (el === null || el === void 0 ? void 0 : el.style) {
                        el.style.removeProperty("transform");
                        el.style.removeProperty("opacity");
                    }
                }
                duck.classList.remove("fight-active", "fight-drawing", "fight-ready", "fight-victory", "fight-loser-scoot");
                duck.dataset.fightActive = "false";
                duck.dataset.reacting = "false";
                duck.dataset.routeKind = "";
                duck.dataset.motionState = "floating";
                duck.classList.add("floating");
                restoreIdleFace(duck);
                scheduleRoam(duck, 1800 + Math.random() * 2600);
            }
            fightBusy = false;
        }
        return true;
    }
    function scheduleNextRandomFightCheck(delayMs = 22000 + Math.random() * 9000) {
        if (randomFightTimer)
            clearTimeout(randomFightTimer);
        randomFightTimer = setTimeout(randomFightTick, delayMs);
    }
    function enableRandomFights() {
        if (randomFightTimer)
            clearTimeout(randomFightTimer);
        randomFightNextEligibleAt = performance.now() + 18000 + Math.random() * 10000;
        scheduleNextRandomFightCheck(18000 + Math.random() * 10000);
    }
    function disableRandomFights() {
        if (randomFightTimer)
            clearTimeout(randomFightTimer);
        randomFightTimer = null;
        randomFightNextEligibleAt = Infinity;
        cancelArmedFight({ resumeScoot: false });
    }
    function randomFightTick() {
        randomFightTimer = null;
        const now = performance.now();
        if (!gangnamActive && !fightBusy && !armedFightDuck && now >= randomFightNextEligibleAt) {
            const eligibleCount = [...ducks.values()].filter(fightEligibleDuck).length;
            const pairs = eligibleCount >= RANDOM_FIGHT_MIN_DUCKS ? nearbyFightPairs() : [];
            if (pairs.length && Math.random() < 0.28) {
                const weighted = pairs.sort((p, q) => p.d - q.d);
                const pool = weighted.slice(0, Math.min(5, weighted.length));
                const pick = pool[Math.floor(Math.random() * pool.length)];
                void runDuckFight(pick.a, pick.b);
            }
        }
        scheduleNextRandomFightCheck();
    }
    function triggerCollisionReaction(a, b) {
        if (cricketState !== "idle")
            return;
        if (gangnamActive)
            return;
        if (a.dataset.fightActive === "true" || b.dataset.fightActive === "true")
            return;
        const aPlayerId = String(a.dataset.playerId || "");
        const bPlayerId = String(b.dataset.playerId || "");
        if (aPlayerId && aPlayerId === bPlayerId) {
            // v0.125: same-player high-fives are choreography on normal roaming,
            // not collision reactions.
            return;
        }
        const now = performance.now();
        const key = collisionPairKey(a, b);
        const lastPair = collisionPairs.get(key) || 0;
        const aReadyAt = Number(a.dataset.nextCollisionReactionAt || 0);
        const bReadyAt = Number(b.dataset.nextCollisionReactionAt || 0);
        // A crowded pond should have occasional character moments, not constant
        // pinball reactions. Gate collisions globally, per-duck and per-pair.
        if (now < nextGlobalCollisionReactionAt)
            return;
        if (now < aReadyAt || now < bReadyAt)
            return;
        if (now - lastPair < 30000)
            return;
        // Even when two sprites touch, most encounters are ignored visually.
        if (Math.random() > .28)
            return;
        collisionPairs.set(key, now);
        nextGlobalCollisionReactionAt = now + randomCollisionGap();
        a.dataset.nextCollisionReactionAt = String(now + randomDuckCollisionCooldown());
        b.dataset.nextCollisionReactionAt = String(now + randomDuckCollisionCooldown());
        // Prefer a stationary duck as the one that scoots away. If both are
        // stationary, choose randomly. If both are already moving, just shudder.
        let escapee = null;
        if (a.dataset.motionState === "floating" && b.dataset.motionState === "floating") {
            escapee = Math.random() < .5 ? a : b;
        }
        else if (a.dataset.motionState === "floating") {
            escapee = a;
        }
        else if (b.dataset.motionState === "floating") {
            escapee = b;
        }
        const source = escapee === a ? b : escapee === b ? a : null;
        a.dataset.reacting = "true";
        b.dataset.reacting = "true";
        a.classList.add("collision-bump");
        b.classList.add("collision-bump");
        // The duck that will retreat is shocked; the other gets annoyed.
        if (escapee) {
            setDuckFace(escapee, "surprised");
            setDuckFace(source, "angry");
        }
        else {
            setDuckFace(a, "angry");
            setDuckFace(b, Math.random() < .55 ? "angry" : "surprised");
        }
        setTimeout(() => {
            for (const duck of [a, b]) {
                if (!duck.isConnected)
                    continue;
                duck.classList.remove("collision-bump");
                duck.dataset.reacting = "false";
                // Keep the escapee shocked until its scoot is complete.
                if (duck !== escapee || duck.dataset.collisionEscaping !== "true") {
                    restoreIdleFace(duck);
                }
            }
        }, 720);
        if (escapee && source) {
            setTimeout(() => startCollisionEscape(escapee, source), 220);
        }
    }
    function checkDuckCollisions(duck) {
        if (!duck.isConnected || !["floating", "swimming"].includes(duck.dataset.motionState))
            return;
        const now = performance.now();
        if (now - Number(duck._lastCollisionCheck || 0) < 110)
            return;
        duck._lastCollisionCheck = now;
        for (const other of ducks.values()) {
            if (other === duck || !other.isConnected)
                continue;
            if (!["floating", "swimming"].includes(other.dataset.motionState))
                continue;
            if (ducksAreTouching(duck, other)) {
                triggerCollisionReaction(duck, other);
                break;
            }
        }
    }
    function appendEntryImage(stack, className, src) {
        const image = document.createElement("img");
        image.className = `entry-layer ${className}`;
        image.src = src;
        image.alt = "";
        stack.appendChild(image);
        return image;
    }
    function createPrestigeWalkGlints(prestigeType) {
        const glints = [];
        const anchors = [
            { name: "front", left: 72, top: 53 },
            { name: "back", left: 32, top: 39 },
            { name: "low", left: 52, top: 76 }
        ];
        for (const anchor of anchors) {
            const glint = document.createElement("span");
            glint.className = `prestige-shirt-glint prestige-shirt-glint-${prestigeType} prestige-shirt-glint-${anchor.name}`;
            glint.setAttribute("aria-hidden", "true");
            const size = prestigeType === "diamond" ? 9 + Math.random() * 4.5 : 8 + Math.random() * 4;
            const cycle = prestigeType === "diamond" ? 0.98 + Math.random() * .18 : 1.06 + Math.random() * .22;
            glint.style.setProperty("--shirt-glint-left", `${(anchor.left + (Math.random() * 2 - 1) * .7).toFixed(1)}%`);
            glint.style.setProperty("--shirt-glint-top", `${(anchor.top + (Math.random() * 2 - 1) * .7).toFixed(1)}%`);
            glint.style.setProperty("--shirt-glint-size", `${size.toFixed(1)}px`);
            glint.style.setProperty("--shirt-glint-delay", `${(-Math.random() * cycle).toFixed(2)}s`);
            glint.style.setProperty("--shirt-glint-cycle", `${cycle.toFixed(2)}s`);
            glint.style.setProperty("--shirt-glint-rotate", `${Math.round(Math.random() * 45)}deg`);
            glints.push(glint);
        }
        return glints;
    }
    function setPrestigeSwimGlintPositions(duck) {
        const wrap = duck.querySelector(".prestige-swim-glints");
        if (!wrap)
            return;
        const facingRight = duck.dataset.facing === "right";
        // v0.179: measured directly from the user's marked swimming-duck screenshot
        // in the original 512x512 swim-asset coordinate system.
        // Right-facing pixels: back=(153,225), front=(462,287), low=(114,455).
        // Left-facing X values are exact 512px mirrors; Y values remain unchanged.
        const rightFacingPx = {
            back: [153, 225],
            front: [462, 287],
            low: [114, 455]
        };
        const leftFacingPx = Object.fromEntries(Object.entries(rightFacingPx).map(([name, [x, y]]) => [name, [512 - x, y]]));
        const positionsPx = facingRight ? rightFacingPx : leftFacingPx;
        for (const [name, [x, y]] of Object.entries(positionsPx)) {
            const glint = wrap.querySelector(`.prestige-shirt-glint-${name}`);
            if (!glint)
                continue;
            glint.style.setProperty("--shirt-glint-left", `${(x / 512 * 100).toFixed(4)}%`);
            glint.style.setProperty("--shirt-glint-top", `${(y / 512 * 100).toFixed(4)}%`);
        }
    }
    function createPrestigeSwimGlints(duck, prestigeType) {
        const wrap = document.createElement("span");
        wrap.className = "prestige-swim-glints";
        wrap.setAttribute("aria-hidden", "true");
        const anchors = [
            { name: "front" },
            { name: "back" },
            { name: "low" }
        ];
        for (const anchor of anchors) {
            const glint = document.createElement("span");
            glint.className = `prestige-shirt-glint prestige-shirt-glint-${prestigeType} prestige-shirt-glint-${anchor.name}`;
            const size = prestigeType === "diamond" ? 9 + Math.random() * 4.5 : 8 + Math.random() * 4;
            const cycle = prestigeType === "diamond" ? 0.98 + Math.random() * .18 : 1.06 + Math.random() * .22;
            glint.style.setProperty("--shirt-glint-size", `${size.toFixed(1)}px`);
            glint.style.setProperty("--shirt-glint-delay", `${(-Math.random() * cycle).toFixed(2)}s`);
            glint.style.setProperty("--shirt-glint-cycle", `${cycle.toFixed(2)}s`);
            glint.style.setProperty("--shirt-glint-rotate", `${Math.round(Math.random() * 45)}deg`);
            wrap.appendChild(glint);
        }
        return wrap;
    }
    function buildEntryVisual(duck, frameIndex = 1) {
        const visual = duck.querySelector(".duck-visual");
        visual.replaceChildren();
        const presentation = duck.dataset.presentation === "female" ? "female" : "male";
        const tone = duck.dataset.featherTone;
        const stack = document.createElement("span");
        stack.className = `entry-stack entry-${presentation}`;
        visual.appendChild(stack);
        // Layered walking architecture (v0.93 blink/wing refinement). The supplied 512px components stay
        // aligned on one canvas while the legs and wings move independently in code/CSS.
        appendEntryImage(stack, "entry-leg entry-leg-rear", walkLegSrc("rear", tone));
        const entryShirtSrc = walkShirtSrc(duck.dataset.duckType, presentation);
        appendEntryImage(stack, "entry-shirt", entryShirtSrc);
        // v0.149: walking Gold/Diamond prestige is fully independent of the swim
        // prestige class so entry visuals cannot inherit swim-only suppression/cascade rules.
        if (["golden", "diamond"].includes(duck.dataset.duckType)) {
            const prestigeType = duck.dataset.duckType;
            const entryPrestige = document.createElement("span");
            entryPrestige.className = `entry-prestige-live entry-prestige-${prestigeType}`;
            entryPrestige.setAttribute("aria-hidden", "true");
            entryPrestige.style.setProperty("--prestige-delay", `${(-Math.random() * 4.5).toFixed(2)}s`);
            entryPrestige.style.setProperty("--prestige-cycle", `${prestigeType === "diamond" ? 2.45 + Math.random() * .65 : 3.15 + Math.random() * .8}s`);
            stack.appendChild(entryPrestige);
            for (const glint of createPrestigeWalkGlints(prestigeType))
                stack.appendChild(glint);
        }
        appendEntryImage(stack, "entry-body", walkBodySrc(tone, presentation));
        if (duckHasFlamingo(duck))
            appendEntryImage(stack, "entry-flamingo", FLAMINGO_ASSETS.walk);
        const walkHair = visualHairSrc(duck, "walk");
        if (walkHair)
            appendEntryImage(stack, "entry-hair", walkHair);
        appendEntryImage(stack, "entry-wing entry-wing-rear", walkWingSrc("rear", tone, presentation));
        appendEntryImage(stack, "entry-leg entry-leg-front", walkLegSrc("front", tone));
        appendEntryImage(stack, "entry-wing entry-wing-front", walkWingSrc("front", tone, presentation));
        const idleFace = duck.dataset.idleFace === "sad" ? "sad" : "neutral";
        appendEntryImage(stack, "entry-face", walkFaceSrc(idleFace, tone));
        const blinkOverlay = appendEntryImage(stack, "entry-face-blink", walkFaceSrc(`${idleFace}-blink`, tone));
        blinkOverlay.hidden = true;
        const glassesPath = eyewearSrc(duck, "walk");
        if (glassesPath) appendEntryImage(stack, "entry-eyewear", glassesPath);
        if (duckHasRole(duck, "captain")) {
            const captainLayer = document.createElement("span");
            captainLayer.className = "entry-role-overlay entry-captain-layer";
            captainLayer.setAttribute("aria-hidden", "true");
            const captainMark = document.createElement("span");
            captainMark.className = "captain-mark captain-mark-walk";
            captainMark.textContent = "C";
            captainLayer.appendChild(captainMark);
            stack.appendChild(captainLayer);
        }
        if (duckHasRole(duck, "coach")) {
            const whistle = document.createElement("img");
            whistle.className = "entry-layer entry-role-overlay entry-coach-whistle";
            whistle.src = coachWhistleSrc("walk");
            whistle.alt = "";
            stack.appendChild(whistle);
        }
        const headwearPath = headwearSrc(duck, "walk");
        if (headwearPath) {
            const headwear = document.createElement("img");
            headwear.className = "entry-layer entry-hat entry-headwear";
            headwear.src = headwearPath;
            headwear.alt = "";
            stack.appendChild(headwear);
        }
        setWalkFrame(duck, frameIndex);
    }
    function setEntryFace(duck, faceName) {
        const face = duck.querySelector(".entry-face");
        const blink = duck.querySelector(".entry-face-blink");
        if (!face)
            return;
        if (blink)
            blink.hidden = true;
        face.src = walkFaceSrc(faceName, duck.dataset.featherTone);
    }
    function setWalkFrame(duck, frameNumber) {
        const safeFrame = Math.max(1, Math.min(3, Number(frameNumber) || 2));
        const stack = duck.querySelector(".entry-stack");
        if (!stack)
            return;
        stack.dataset.walkStep = String(safeFrame);
        duck.dataset.walkFrame = String(safeFrame);
    }
    function cancelEntryBlink(duck, restore = true) {
        clearTimeout(duck._entryBlinkTimer);
        clearTimeout(duck._entryBlinkReturnTimer);
        duck._entryBlinkTimer = null;
        duck._entryBlinkReturnTimer = null;
        if (restore && duck.isConnected) {
            setEntryFace(duck, duck.dataset.idleFace === "sad" ? "sad" : "neutral");
        }
    }
    function scheduleEntryBlink(duck, delay = 850 + Math.random() * 1500) {
        clearTimeout(duck._entryBlinkTimer);
        duck._entryBlinkTimer = setTimeout(() => {
            if (!duck.isConnected || duck.dataset.motionState !== "entering")
                return;
            const idle = duck.dataset.idleFace === "sad" ? "sad" : "neutral";
            setEntryFace(duck, `${idle}-blink`);
            duck._entryBlinkReturnTimer = setTimeout(() => {
                if (!duck.isConnected || duck.dataset.motionState !== "entering")
                    return;
                setEntryFace(duck, idle);
                scheduleEntryBlink(duck, 1200 + Math.random() * 1900);
            }, 130 + Math.random() * 60);
        }, delay);
    }
    function buildSwimVisual(duck, faceName = "sad") {
        const visual = duck.querySelector(".duck-visual");
        visual.replaceChildren();
        const stack = document.createElement("span");
        stack.className = duckHasFlamingo(duck) ? "swim-stack swim-stack-flamingo" : "swim-stack";
        const facingRight = duck.dataset.facing === "right";
        stack.style.setProperty("--facing-scale", facingRight ? "-1" : "1");
        stack.style.setProperty("--hat-counter-scale", facingRight ? "-1" : "1");
        const presentation = duck.dataset.presentation === "female" ? "female" : "male";
        const wake = document.createElement("img");
        wake.className = "swim-layer swim-wake";
        wake.src = swimWakeSrc(duck);
        wake.alt = "";
        const wingBack = document.createElement("img");
        wingBack.className = "swim-layer swim-wing-back";
        wingBack.src = swimWingSrc("back", duck.dataset.featherTone, presentation);
        wingBack.alt = "";
        const cricketRearArm = document.createElement("span");
        cricketRearArm.className = "cricket-rear-arm";
        cricketRearArm.setAttribute("aria-hidden", "true");
        const cricketRearWing = document.createElement("img");
        cricketRearWing.className = "swim-layer cricket-rear-arm-wing";
        cricketRearWing.src = swimWingSrc("back", duck.dataset.featherTone, presentation);
        cricketRearWing.alt = "";
        cricketRearArm.appendChild(cricketRearWing);
        const body = document.createElement("img");
        body.className = "swim-layer swim-body";
        // Swimming presentation is mutually exclusive: exactly one base body element
        // is created, selected from the male OR female asset matrix.
        body.src = swimBodySrc(duck.dataset.duckType, duck.dataset.featherTone, presentation);
        body.alt = "";
        let prestigeSheen = null;
        let prestigeSwimGlints = null;
        if (["golden", "diamond"].includes(duck.dataset.duckType)) {
            const prestigeType = duck.dataset.duckType;
            prestigeSheen = document.createElement("span");
            prestigeSheen.className = `prestige-shirt-sheen prestige-${prestigeType}`;
            prestigeSheen.setAttribute("aria-hidden", "true");
            prestigeSheen.style.setProperty("--prestige-delay", `${(-Math.random() * 4.5).toFixed(2)}s`);
            prestigeSheen.style.setProperty("--prestige-cycle", `${prestigeType === "diamond" ? 2.45 + Math.random() * .65 : 3.15 + Math.random() * .8}s`);
            prestigeSwimGlints = createPrestigeSwimGlints(duck, prestigeType);
            // v0.174: swimming prestige glints live outside the flipped swim stack so
            // their front/back positions remain predictable when the duck changes facing.
        }
        const hairSrc = visualHairSrc(duck, "swim");
        const hair = document.createElement("img");
        hair.className = "swim-layer swim-hair";
        if (hairSrc)
            hair.src = hairSrc;
        hair.alt = "";
        const showHair = Boolean(hairSrc);
        const face = document.createElement("img");
        face.className = "swim-layer swim-face";
        face.src = swimFaceSrc(faceName, duck.dataset.featherTone);
        face.alt = "";
        const flamingo = document.createElement("img");
        if (duckHasFlamingo(duck)) {
            flamingo.className = "swim-layer swim-flamingo";
            flamingo.src = FLAMINGO_ASSETS.swim;
            flamingo.alt = "";
        }
        const captainLayer = document.createElement("span");
        if (duckHasRole(duck, "captain")) {
            captainLayer.className = "swim-layer swim-role-layer swim-captain-layer";
            captainLayer.setAttribute("aria-hidden", "true");
            const captainMark = document.createElement("span");
            captainMark.className = "captain-mark captain-mark-swim";
            captainMark.textContent = "C";
            captainLayer.appendChild(captainMark);
        }
        const whistle = document.createElement("img");
        if (duckHasRole(duck, "coach")) {
            whistle.className = "swim-layer swim-role-layer swim-coach-whistle";
            whistle.src = coachWhistleSrc("swim", duck.dataset.facing);
            whistle.alt = "";
        }
        const wingFront = document.createElement("img");
        wingFront.className = "swim-layer swim-wing-front";
        wingFront.src = swimWingSrc("front", duck.dataset.featherTone, presentation);
        wingFront.alt = "";
        const fightArm = document.createElement("span");
        fightArm.className = "swim-fight-arm";
        fightArm.setAttribute("aria-hidden", "true");
        // Female front-wing artwork has a slightly different leading/grip point.
        // Keep one choreography and compensate only at the grip anchor.
        if (presentation === "female") {
            fightArm.style.setProperty("--fight-grip-x", "12.5%");
            fightArm.style.setProperty("--fight-grip-y", "60.2%");
        }
        const fightBat = document.createElement("img");
        fightBat.className = "swim-layer fight-arm-bat";
        fightBat.src = FIGHT_ASSETS.bat;
        fightBat.alt = "";
        const fightArmWing = document.createElement("img");
        fightArmWing.className = "swim-layer fight-arm-wing";
        fightArmWing.src = wingFront.src;
        fightArmWing.alt = "";
        fightArm.append(fightBat, fightArmWing);
        const headwearPath = headwearSrc(duck, "swim", duck.dataset.facing);
        let headwear = null;
        if (headwearPath) {
            headwear = document.createElement("img");
            headwear.className = "swim-layer swim-hat swim-headwear";
            headwear.src = headwearPath;
            headwear.alt = "";
        }
        stack.append(wingBack, cricketRearArm, body, wake);
        if (prestigeSheen)
            stack.appendChild(prestigeSheen);
        if (showHair)
            stack.appendChild(hair);
        stack.appendChild(face);
        const glassesPath = eyewearSrc(duck, "swim", duck.dataset.facing);
        if (glassesPath) {
            const glasses = document.createElement("img");
            glasses.className = "swim-layer swim-eyewear";
            glasses.src = glassesPath;
            glasses.alt = "";
            stack.appendChild(glasses);
        }
        if (duckHasFlamingo(duck))
            stack.appendChild(flamingo);
        if (duckHasRole(duck, "captain"))
            stack.appendChild(captainLayer);
        if (duckHasRole(duck, "coach"))
            stack.appendChild(whistle);
        stack.appendChild(wingFront);
        if (headwear)
            stack.appendChild(headwear);
        // Fight arm deliberately sits above face/hair/headwear/crown. Within the
        // arm, the bat is behind the gripping front wing so the grip reads cleanly.
        stack.appendChild(fightArm);
        visual.appendChild(stack);
        if (prestigeSwimGlints)
            visual.appendChild(prestigeSwimGlints);
        if (prestigeSwimGlints)
            setPrestigeSwimGlintPositions(duck);
        duck.dataset.face = faceName;
    }
    function spawnPrestigeTrailGlint(duck, type) {
        if (!duckLayer || !(duck === null || duck === void 0 ? void 0 : duck.isConnected))
            return;
        if (!['golden', 'diamond'].includes(type) || duck.dataset.duckType !== type)
            return;
        if (duck.dataset.motionState !== "swimming")
            return;
        if (duck.dataset.fightActive === "true" || duck.classList.contains("snake-panic"))
            return;
        const trailClass = type === "diamond" ? "diamond-trail-glint" : "golden-trail-glint";
        const trailLimit = type === "diamond" ? 28 : 24;
        if (duckLayer.querySelectorAll(`.${trailClass}`).length >= trailLimit)
            return;
        const pos = currentPosition(duck);
        const glint = document.createElement("span");
        glint.className = trailClass;
        glint.setAttribute("aria-hidden", "true");
        const behind = duck.dataset.facing === "right" ? -2.2 : 2.2;
        const spreadX = (Math.random() - .5) * 1.7;
        const spreadY = (Math.random() - .5) * 1.2;
        const size = type === "diamond" ? 6 + Math.random() * 7 : 5.5 + Math.random() * 6.5;
        glint.style.setProperty("--trail-size", `${size.toFixed(1)}px`);
        glint.style.setProperty("--trail-rotate", `${Math.round(Math.random() * 45)}deg`);
        setWorldPosition(glint, pos.x + behind + spreadX, pos.y + .7 + spreadY);
        duckLayer.appendChild(glint);
        setTimeout(() => glint.remove(), 720);
    }
    function spawnDiamondTrailGlint(duck) {
        spawnPrestigeTrailGlint(duck, "diamond");
    }
    function spawnGoldenTrailGlint(duck) {
        spawnPrestigeTrailGlint(duck, "golden");
    }
    function prestigeTrailTick() {
        // Trails are only for swimming prestige ducks. Walking prestige remains shirt-only.
        // Skip decorative particles during Gangnam to keep the cutscene GPU-light.
        if (gangnamActive)
            return;
        for (const duck of ducks.values()) {
            if (duck.dataset.motionState !== "swimming")
                continue;
            if (duck.dataset.duckType === "diamond") {
                if (Math.random() < .72)
                    spawnDiamondTrailGlint(duck);
            }
            else if (duck.dataset.duckType === "golden") {
                if (Math.random() < .62)
                    spawnGoldenTrailGlint(duck);
            }
        }
    }
    function hidePlayerStats() {
        if (playerStatsHideTimer) {
            clearTimeout(playerStatsHideTimer);
            playerStatsHideTimer = null;
        }
        if (playerStatsFollowFrame) {
            cancelAnimationFrame(playerStatsFollowFrame);
            playerStatsFollowFrame = null;
        }
        playerStatsDuck = null;
        if (playerStatsCard) {
            playerStatsCard.hidden = true;
            playerStatsCard.classList.remove("callout-above-right", "callout-above-left", "callout-below-right", "callout-below-left");
        }
    }
    function positionPlayerStatsCallout() {
        if (!playerStatsCard || playerStatsCard.hidden || !(playerStatsDuck === null || playerStatsDuck === void 0 ? void 0 : playerStatsDuck.isConnected)) {
            hidePlayerStats();
            return;
        }
        const duckRect = playerStatsDuck.getBoundingClientRect();
        const frameRect = sceneFrame.getBoundingClientRect();
        const sceneRect = scene.getBoundingClientRect();
        const cardRect = playerStatsCard.getBoundingClientRect();
        // Keep the callout inside the visible pond viewport, not merely inside the
        // outer scene frame. This also behaves correctly while mobile zoom/pan is active.
        const minX = sceneRect.left - frameRect.left + 7;
        const maxX = sceneRect.right - frameRect.left - 7;
        const minY = sceneRect.top - frameRect.top + 7;
        const maxY = sceneRect.bottom - frameRect.top - 7;
        const gap = 12;
        const duckLeft = duckRect.left - frameRect.left;
        const duckRight = duckRect.right - frameRect.left;
        const duckTop = duckRect.top - frameRect.top;
        const duckBottom = duckRect.bottom - frameRect.top;
        let horizontal = "right";
        let vertical = "above";
        let left = duckRight + gap;
        let top = duckTop - cardRect.height - gap;
        if (left + cardRect.width > maxX) {
            horizontal = "left";
            left = duckLeft - cardRect.width - gap;
        }
        if (left < minX) {
            // If neither diagonal side has full room, clamp to the viewport while
            // retaining the tail on the closest useful side.
            left = Math.max(minX, Math.min(maxX - cardRect.width, left));
        }
        if (top < minY) {
            vertical = "below";
            top = duckBottom + gap;
        }
        if (top + cardRect.height > maxY) {
            // Prefer above if below overflows and above can fit; otherwise clamp.
            const aboveTop = duckTop - cardRect.height - gap;
            if (aboveTop >= minY) {
                vertical = "above";
                top = aboveTop;
            }
            else {
                top = Math.max(minY, Math.min(maxY - cardRect.height, top));
            }
        }
        playerStatsCard.style.left = `${Math.round(left)}px`;
        playerStatsCard.style.top = `${Math.round(top)}px`;
        playerStatsCard.classList.remove("callout-above-right", "callout-above-left", "callout-below-right", "callout-below-left");
        playerStatsCard.classList.add(`callout-${vertical}-${horizontal}`);
        playerStatsFollowFrame = requestAnimationFrame(positionPlayerStatsCallout);
    }
    function showPlayerStatsForDuck(duck) {
        const player = playerById(duck === null || duck === void 0 ? void 0 : duck.dataset.playerId);
        if (!player || !playerStatsCard)
            return;
        const events = playerEventsThrough(player.id);
        const counts = { standard: 0, golden: 0, diamond: 0 };
        const teams = new Set();
        for (const event of events) {
            if (counts[event.duckType] !== undefined)
                counts[event.duckType] += 1;
            if (event.team)
                teams.add(event.team);
        }
        const leaders = currentLeaderboard();
        const rankEntry = leaders.find(entry => entry.player.id === player.id);
        const rankText = rankEntry ? `#${rankEntry.rank} on pond leaderboard` : "Unranked";
        const latest = events[events.length - 1] || null;
        const display = displayPlayerName(player);
        if (playerStatsName)
            playerStatsName.textContent = display;
        if (playerStatsMeta) {
            const realName = display !== player.name ? `${player.name} • ` : "";
            playerStatsMeta.textContent = `${realName}${rankText}`;
        }
        if (playerStatsSummary) {
            playerStatsSummary.textContent = `${events.length} duck${events.length === 1 ? "" : "s"} this season`;
        }
        if (playerStatsTypes) {
            playerStatsTypes.textContent = `${counts.standard} standard • ${counts.golden} golden • ${counts.diamond} diamond`;
        }
        if (playerStatsLatest) {
            playerStatsLatest.textContent = latest
                ? `Latest: ${formatClubDate(latest.date)} • ${latest.team || "—"}${teams.size > 1 ? ` • ${teams.size} teams` : ""}`
                : "No duck events loaded yet.";
        }
        if (playerStatsHideTimer)
            clearTimeout(playerStatsHideTimer);
        if (playerStatsFollowFrame)
            cancelAnimationFrame(playerStatsFollowFrame);
        playerStatsDuck = duck;
        playerStatsCard.hidden = false;
        playerStatsCard.style.left = "0px";
        playerStatsCard.style.top = "0px";
        // Position once immediately after layout, then keep following the duck as
        // it scoots or resumes normal swimming.
        positionPlayerStatsCallout();
        playerStatsHideTimer = setTimeout(hidePlayerStats, PLAYER_STATS_TIMEOUT_MS);
    }
    function clickScootPoint(duck) {
        const from = currentPosition(duck);
        let best = null;
        let bestClearance = -1;
        for (let attempt = 0; attempt < 36; attempt++) {
            const angle = Math.random() * Math.PI * 2;
            const radius = 10 + Math.random() * 8;
            const candidate = {
                x: from.x + Math.cos(angle) * radius,
                y: from.y + Math.sin(angle) * radius * .68
            };
            if (!canDuckStopAt(candidate.x, candidate.y) || !segmentClear(from, candidate))
                continue;
            let nearest = Infinity;
            for (const other of ducks.values()) {
                if (other === duck || !other.dataset.x)
                    continue;
                nearest = Math.min(nearest, distance(candidate, currentPosition(other)));
            }
            if (nearest > bestClearance) {
                best = candidate;
                bestClearance = nearest;
            }
        }
        return best || nearbyPoint(from);
    }
    async function startClickScoot(duck) {
        if (!(duck === null || duck === void 0 ? void 0 : duck.isConnected) || !["floating", "swimming"].includes(duck.dataset.motionState))
            return false;
        if (duck.dataset.clickScooting === "true")
            return false;
        duck.dataset.clickScootPending = "false";
        duck.dataset.clickScooting = "true";
        clearTimeout(duck._roamTimer);
        // Cancel any in-progress normal route immediately. The current rendered
        // position becomes the start of the click scoot instead of waiting for the
        // old swim path to finish.
        duck.dataset.moveToken = String(Number(duck.dataset.moveToken || 0) + 1);
        duck.dataset.routeKind = "click-scoot";
        const from = currentPosition(duck);
        const to = clickScootPoint(duck);
        const distanceAway = distance(from, to);
        if (distanceAway < .5) {
            duck.dataset.clickScooting = "false";
            scheduleRoam(duck, 1400);
            return false;
        }
        const wasSwimming = duck.dataset.motionState === "swimming";
        duck.dataset.motionState = "swimming";
        duck.classList.remove("floating");
        playScootSound(duck);
        if (!wasSwimming)
            activeSwimmers++;
        await animateRoute(duck, from, to, Math.max(1450, Math.min(2450, 950 + distanceAway * 95)));
        if (!wasSwimming)
            activeSwimmers = Math.max(0, activeSwimmers - 1);
        if (!duck.isConnected)
            return true;
        duck.dataset.routeKind = "";
        duck.dataset.motionState = "floating";
        duck.dataset.clickScooting = "false";
        duck.classList.add("floating");
        restoreIdleFace(duck);
        scheduleRoam(duck, 3000 + Math.random() * 4500);
        return true;
    }
    function runPendingClickScoot(duck) {
        if (!(duck === null || duck === void 0 ? void 0 : duck.isConnected) || duck.dataset.clickScootPending !== "true")
            return false;
        if (!["floating", "swimming"].includes(duck.dataset.motionState))
            return false;
        startClickScoot(duck);
        return true;
    }
    function reactToClick(duck, scootDelayMs = NORMAL_TAP_SCOOT_DELAY_MS) {
        if (!["floating", "swimming"].includes(duck.dataset.motionState))
            return;
        // v0.142: double-tap is the challenge gesture. The first tap still shows
        // stats/reaction immediately, but its scoot waits briefly so a second tap
        // can arm the challenge without fighting mobile long-press selection.
        if (armedFightDuck && armedFightDuck !== duck && armedFightDuck.isConnected && !fightBusy) {
            const first = armedFightDuck;
            const closeEnough = distance(currentPosition(first), currentPosition(duck)) <= FIGHT_TAP_MAX_DISTANCE;
            if (closeEnough && fightTapEligibleDuck(first) && fightTapEligibleDuck(duck)) {
                cancelArmedFight({ resumeScoot: false });
                clearDuckClickReaction(first);
                clearDuckClickReaction(duck);
                hidePlayerStats();
                void runDuckFight(first, duck);
                return;
            }
            cancelArmedFight({ resumeScoot: true });
        }
        showPlayerStatsForDuck(duck);
        duck.dataset.clickScootPending = "true";
        setTimeout(() => runPendingClickScoot(duck), Math.max(0, scootDelayMs));
        if (duck.dataset.reacting === "true")
            return;
        const angry = Math.random() < 0.5;
        duck.dataset.reacting = "true";
        duck.classList.add("reacting");
        duck.classList.toggle("reaction-angry", angry);
        duck.classList.toggle("reaction-surprised", !angry);
        setDuckFace(duck, angry ? "angry" : "surprised");
        setTimeout(() => {
            if (!duck.isConnected || duck.dataset.fightActive === "true")
                return;
            duck.classList.remove("reacting", "reaction-angry", "reaction-surprised");
            duck.dataset.reacting = "false";
            requestAnimationFrame(() => {
                requestAnimationFrame(() => {
                    if (duck.isConnected && duck.dataset.reacting !== "true" && duck.dataset.fightActive !== "true") {
                        restoreIdleFace(duck);
                    }
                });
            });
        }, angry ? 900 : 820);
    }
    function installFightDoubleTap(duck) {
        let lastTapAt = 0;
        duck.addEventListener("click", event => {
            if (gangnamActive || cricketState !== "idle")
                return;
            if (event.button != null && event.button !== 0)
                return;
            const now = performance.now();
            const isDoubleTap = now - lastTapAt <= FIGHT_DOUBLE_TAP_MS;
            lastTapAt = now;
            if (isDoubleTap && fightTapEligibleDuck(duck) && !fightBusy && !armedFightDuck) {
                lastTapAt = 0;
                clearDuckClickReaction(duck);
                hidePlayerStats();
                armDuckForFight(duck);
                return;
            }
            reactToClick(duck, NORMAL_TAP_SCOOT_DELAY_MS);
        });
    }
    function makeDuck({ point, instant = false, duckType = "standard", featherTone = "white", buildVariant = "standard", clubRole = "player", roles = [], isLeader = false, presentation = "male", hair = "none", playerHeadwear = "none", swimAccessory = "none", eyewear = "none", playerId = "", playerName = "", eventId = "", eventDate = "" }) {
        const id = nextDuckId++;
        const duck = document.createElement("button");
        duck.type = "button";
        duck.className = "duck";
        duck.dataset.motionState = instant ? "floating" : "entering";
        duck.dataset.reacting = "false";
        duck.dataset.duckId = String(id);
        duck.dataset.presentation = presentation === "female" ? "female" : "male";
        duck.dataset.buildVariant = BUILD_VARIANTS[buildVariant] ? buildVariant : "standard";
        duck.dataset.duckType = DUCK_TYPES.includes(duckType) ? duckType : "standard";
        duck.dataset.featherTone = FEATHER_TONES[featherTone] ? featherTone : "white";
        duck.dataset.hair = canonicalHairKey(hair) || "none";
        duck.dataset.playerHeadwear = canonicalPlayerHeadwear(playerHeadwear) || "none";
        duck.dataset.swimAccessory = canonicalSwimAccessory(swimAccessory) || "none";
        duck.dataset.eyewear = canonicalEyewear(eyewear);
        const assignedRoles = normalizedRoles(roles, clubRole);
        duck.dataset.roles = assignedRoles.join(",");
        duck.dataset.clubRole = assignedRoles.includes("president") ? "president" : "player";
        duck.dataset.isLeader = isLeader ? "true" : "false";
        duck.dataset.playerId = playerId || "";
        duck.dataset.playerName = playerName || "";
        duck.dataset.eventId = eventId || "";
        duck.dataset.eventDate = eventDate || "";
        // Existing pond ducks should not all materialise facing the source-art direction.
        // Entrants still walk in facing left; instant pond reconstruction is randomised.
        duck.dataset.facing = instant && Math.random() < 0.5 ? "right" : "left";
        duck.dataset.collisionEscaping = "false";
        duck.dataset.blinking = "false";
        duck.dataset.clickScootPending = "false";
        duck.dataset.clickScooting = "false";
        duck.dataset.moveToken = "0";
        chooseIdleFace(duck);
        duck.dataset.swimPace = (0.88 + (id % 5) * 0.06).toFixed(2);
        const hairAria = duck.dataset.hair && duck.dataset.hair !== "none" ? `, ${hairLabel(duck.dataset.hair)}` : ", no hair";
        const headwearAria = duck.dataset.headwear === "none" ? ", no hat" : duck.dataset.headwear === "normal" ? ", club cap" : duck.dataset.headwear === "leader" ? ", leader cap" : ", crown";
        duck.setAttribute("aria-label", playerName
            ? `${playerName}, ${duck.dataset.presentation} ${duck.dataset.duckType} duck${hairAria}${headwearAria}${duck.dataset.eyewear === "glasses" ? ", glasses" : ""}`
            : `Duck ${id}, ${duck.dataset.presentation} ${duck.dataset.duckType} duck${hairAria}${headwearAria}${duck.dataset.eyewear === "glasses" ? ", glasses" : ""}`);
        applyDuckSize(duck);
        duck.style.setProperty("--bob-duration", `${4 + (id % 7) * .27}s`);
        const visual = document.createElement("span");
        visual.className = "duck-visual";
        duck.appendChild(visual);
        if (instant) {
            buildSwimVisual(duck, duck.dataset.idleFace || "neutral");
        }
        else {
            buildEntryVisual(duck, 1);
        }
        installFightDoubleTap(duck);
        duckLayer.appendChild(duck);
        ducks.set(id, duck);
        if (instant) {
            const safePoint = nearestValidStoppingPoint(point);
            setWorldPosition(duck, safePoint.x, safePoint.y);
            duck.dataset.x = safePoint.x.toFixed(3);
            duck.dataset.y = safePoint.y.toFixed(3);
            setDepth(duck, safePoint.y);
            duck.classList.add("floating");
            scheduleMoodShift(duck);
            scheduleRoam(duck, 1000 + Math.random() * 9000);
            scheduleIdleLife(duck);
        }
        updateCounts();
        return duck;
    }
    function setEntryVisual(duck, rotation, scale) {
        duck.style.setProperty("--entry-rotation", `${rotation}deg`);
        duck.style.setProperty("--entry-scale", String(scale));
    }
    function clearEntryVisual(duck) {
        duck.style.removeProperty("--entry-rotation");
        duck.style.removeProperty("--entry-scale");
    }
    function animateEntrySegment(duck, keyframes, duration, easing = t => t, anchor = "centre") {
        return new Promise(resolve => {
            const started = performance.now();
            function frame(now) {
                if (!duck.isConnected) {
                    resolve();
                    return;
                }
                const raw = Math.min(1, (now - started) / duration);
                const t = easing(raw);
                let left = keyframes[0];
                let right = keyframes[keyframes.length - 1];
                for (let i = 0; i < keyframes.length - 1; i++) {
                    if (t >= keyframes[i].at && t <= keyframes[i + 1].at) {
                        left = keyframes[i];
                        right = keyframes[i + 1];
                        break;
                    }
                }
                const span = Math.max(.0001, right.at - left.at);
                const local = Math.max(0, Math.min(1, (t - left.at) / span));
                const x = left.x + (right.x - left.x) * local;
                const y = left.y + (right.y - left.y) * local;
                const rotation = left.rotation + (right.rotation - left.rotation) * local;
                const scale = left.scale + (right.scale - left.scale) * local;
                const opacity = left.opacity + (right.opacity - left.opacity) * local;
                setWorldPosition(duck, x, y);
                duck.style.opacity = String(opacity);
                if (anchor === "feet") {
                    setEntryVisual(duck, rotation, scale);
                }
                else {
                    duck.style.transform =
                        `translate(-50%,-50%) rotate(${rotation}deg) scale(${scale})`;
                }
                if (raw < 1) {
                    duck._entryFrame = requestAnimationFrame(frame);
                }
                else {
                    resolve();
                }
            }
            duck._entryFrame = requestAnimationFrame(frame);
        });
    }
    async function animateEntry(duck, requestedDestination = null, hooks = {}) {
        duck.classList.add("entrying");
        duck.style.zIndex = "2600";
        duck.style.opacity = "1";
        // v0.83 hero-entry follow-up: keep the larger pier walk but push it lower on the pier and make the splash read bigger.
        // The duck is ~60% larger than the old entry scale while walking, then
        // smoothly shrinks during the jump back to the existing splash/pond scale.
        const HERO_WALK_SCALE = 1.31;
        const walkFrames = [
            { at: 0, x: -11, y: 76.75, rotation: -2, scale: HERO_WALK_SCALE, opacity: 1 },
            { at: .16, x: -4, y: 76.58, rotation: 2, scale: HERO_WALK_SCALE, opacity: 1 },
            { at: .33, x: 3, y: 76.75, rotation: -2, scale: HERO_WALK_SCALE, opacity: 1 },
            { at: .50, x: 10, y: 76.58, rotation: 2, scale: HERO_WALK_SCALE, opacity: 1 },
            { at: .67, x: 17, y: 76.75, rotation: -2, scale: HERO_WALK_SCALE, opacity: 1 },
            { at: .82, x: 23.5, y: 76.58, rotation: 2, scale: HERO_WALK_SCALE, opacity: 1 },
            { at: .94, x: 28.5, y: 76.70, rotation: -1, scale: HERO_WALK_SCALE, opacity: 1 },
            { at: 1, x: 31, y: 76.45, rotation: 0, scale: HERO_WALK_SCALE, opacity: 1 }
        ];
        // Requested walk cycle: 1 -> 2 -> 3 -> 2 -> 1, repeating.
        // Explicitly finish on frame 2 before the pre-jump squash.
        const walkCycle = [1, 2, 3, 2, 1];
        let walkIndex = 0;
        setWalkFrame(duck, walkCycle[walkIndex]);
        scheduleEntryBlink(duck);
        duck._walkTimer = setInterval(() => {
            if (!duck.isConnected)
                return;
            walkIndex = (walkIndex + 1) % walkCycle.length;
            setWalkFrame(duck, walkCycle[walkIndex]);
        }, 175);
        await animateEntrySegment(duck, walkFrames, 4600, t => t, "feet");
        clearInterval(duck._walkTimer);
        duck._walkTimer = null;
        cancelEntryBlink(duck, true);
        setWalkFrame(duck, 2);
        // v0.98: most ducks use the normal confident entry. A minority pause at
        // the edge, look nervous, tremble, close their eyes and take a slow breath
        // before committing to the existing squash/jump sequence.
        const nervousEntry = Math.random() < 0.22;
        if (nervousEntry) {
            setEntryFace(duck, "nervous");
            duck.classList.add("nervous-entry-shake");
            await sleep(2400);
            duck.classList.remove("nervous-entry-shake");
            // Eyes stay closed from the calming breath through the jump itself.
            setEntryFace(duck, "sad-blink");
            duck.classList.add("nervous-entry-breathe");
            await sleep(1500);
            duck.classList.remove("nervous-entry-breathe");
        }
        // Brief anticipation squash at the pier edge. Nervous ducks keep their
        // eyes closed here and throughout the jump; normal ducks retain their face.
        duck.classList.add("prejump");
        await sleep(300);
        duck.classList.remove("prejump");
        const jumpFrames = [
            { at: 0, x: 31, y: 76.45, rotation: 0, scale: HERO_WALK_SCALE, opacity: 1 },
            { at: .38, x: 33.8, y: 69.5, rotation: 5, scale: 1.05, opacity: 1 },
            { at: 1, x: 37, y: 77.6, rotation: 8, scale: .64, opacity: 0 }
        ];
        let splashCreated = false;
        const jumpStarted = performance.now();
        await new Promise(resolve => {
            function frame(now) {
                if (!duck.isConnected) {
                    resolve();
                    return;
                }
                const raw = Math.min(1, (now - jumpStarted) / 850);
                const eased = raw * raw * (3 - 2 * raw);
                let left = jumpFrames[0];
                let right = jumpFrames[jumpFrames.length - 1];
                for (let i = 0; i < jumpFrames.length - 1; i++) {
                    if (eased >= jumpFrames[i].at && eased <= jumpFrames[i + 1].at) {
                        left = jumpFrames[i];
                        right = jumpFrames[i + 1];
                        break;
                    }
                }
                const span = Math.max(.0001, right.at - left.at);
                const local = Math.max(0, Math.min(1, (eased - left.at) / span));
                const x = left.x + (right.x - left.x) * local;
                const y = left.y + (right.y - left.y) * local;
                const rotation = left.rotation + (right.rotation - left.rotation) * local;
                const scale = left.scale + (right.scale - left.scale) * local;
                setWorldPosition(duck, x, y);
                setEntryVisual(duck, rotation, scale);
                if (!splashCreated && raw >= .68) {
                    splashCreated = true;
                    duck.style.opacity = "0";
                    createSplashAnimation(37, 77.6, duck.dataset.duckType);
                    if (typeof hooks.onSplash === "function")
                        hooks.onSplash(duck);
                }
                else if (!splashCreated) {
                    duck.style.opacity = "1";
                }
                if (raw < 1) {
                    duck._entryFrame = requestAnimationFrame(frame);
                }
                else {
                    resolve();
                }
            }
            duck._entryFrame = requestAnimationFrame(frame);
        });
        duck.style.opacity = "0";
        await sleep(460);
        // The swimming sprite replaces the walking sprite while the duck is
        // underwater. The small first splash cell acts as the resurfacing ring.
        duck.classList.remove("entrying");
        clearEntryVisual(duck);
        buildSwimVisual(duck, duck.dataset.idleFace || "neutral");
        const entry = { x: 37, y: 77.6 };
        setWorldPosition(duck, entry.x, entry.y);
        duck.dataset.x = entry.x.toFixed(3);
        duck.dataset.y = entry.y.toFixed(3);
        setDepth(duck, entry.y);
        createResurfaceEffect(entry.x, entry.y, duck.dataset.duckType);
        const appearStarted = performance.now();
        await new Promise(resolve => {
            function appearFrame(now) {
                if (!duck.isConnected) {
                    resolve();
                    return;
                }
                const raw = Math.min(1, (now - appearStarted) / 520);
                const eased = 1 - Math.pow(1 - raw, 3);
                // v0.84: the swim sprite should surface upward from beneath the water,
                // not drift down from above the final resting point.
                const submergedStartY = entry.y + 3.0;
                const y = submergedStartY + (entry.y - submergedStartY) * eased;
                setWorldPosition(duck, entry.x, y);
                duck.style.opacity = String(eased);
                setDepth(duck, y);
                if (raw < 1) {
                    duck._entryFrame = requestAnimationFrame(appearFrame);
                }
                else {
                    resolve();
                }
            }
            duck._entryFrame = requestAnimationFrame(appearFrame);
        });
        setWorldPosition(duck, entry.x, entry.y);
        duck.style.opacity = "1";
        duck.dataset.x = entry.x.toFixed(3);
        duck.dataset.y = entry.y.toFixed(3);
        setDepth(duck, entry.y);
        const destination = requestedDestination
            ? nearestValidStoppingPoint(requestedDestination)
            : distributedPoint(duck);
        duck.dataset.motionState = "swimming";
        activeSwimmers++;
        await animateRoute(duck, entry, destination, Math.max(4800, Math.min(9000, (3300 + distance(entry, destination) * 150) / Number(duck.dataset.swimPace || "1"))));
        activeSwimmers = Math.max(0, activeSwimmers - 1);
        duck.dataset.motionState = "floating";
        duck.classList.add("floating");
        scheduleMoodShift(duck);
        if (!runPendingClickScoot(duck))
            scheduleRoam(duck);
        scheduleIdleLife(duck);
    }
    function makePlayerDuck(player, event = {}, { instant = false, point = null } = {}) {
        if (!player)
            return null;
        const duckType = DUCK_TYPES.includes(event.duckType) ? event.duckType : "standard";
        const spawnPoint = point || (instant ? distributedPoint() : { x: 37, y: 77.6 });
        return makeDuck({
            point: spawnPoint,
            instant,
            duckType,
            featherTone: player.featherTone,
            buildVariant: player.build,
            presentation: player.presentation,
            hair: player.hair || "none",
            playerHeadwear: player.playerHeadwear || "none",
            swimAccessory: player.swimAccessory || "none",
            eyewear: player.eyewear || "none",
            roles: player.roles || [],
            clubRole: (player.roles || []).includes("president") ? "president" : "player",
            isLeader: currentLeaderPlayerIds.has(player.id),
            playerId: player.id,
            playerName: displayPlayerName(player),
            eventId: event.id || "",
            eventDate: event.date || ""
        });
    }

    // v1.2-dev.1: Lincoln bowling mini-game prototype. This deliberately uses
    // existing duck movement/face/entry systems so the first DEV pass can prove
    // the joke and interaction before bespoke cricket artwork is produced.
    const CRICKET_LINCOLN_PLAYER_ID = "P043";
    const CRICKET_BOWLER_POS = { x: 52.6, y: 80.0 };
    const CRICKET_BALL_READY_POS = { x: 54.0, y: 73.2 };
    const CRICKET_BATTER_POS = { x: 56.0, y: 59.9 };
    const CRICKET_EXIT_WATER_POS = { x: 59.0, y: 51.2 };
    const CRICKET_FIELD_POSITIONS = [
        {x:15,y:61},{x:22,y:54},{x:34,y:51},{x:46,y:50},{x:64,y:50},{x:78,y:53},
        {x:89,y:59},{x:92,y:68},{x:88,y:78},{x:77,y:84},{x:63,y:87},{x:47,y:88},
        {x:32,y:86},{x:20,y:81},{x:12,y:73},{x:15,y:66},{x:83,y:70},{x:27,y:65}
    ];
    let cricketState = "idle";
    let cricketBowler = null;
    let cricketLincoln = null;
    let cricketLincolnWasTemporary = false;
    let cricketRuns = 0;
    let cricketWickets = 0;
    let cricketLegalBalls = 0;
    let cricketWides = 0;
    let cricketBallScuffed = false;
    let cricketClueActive = false;
    let cricketOriginalPositions = new Map();
    let cricketBallDrag = null;
    let cricketRubDistance = 0;
    let cricketChallengeReady = false;
    let cricketSpeechTimer = null;
    // Scoreboard helps the bowler; Lincoln reacts independently to the result.
    const CRICKET_MESSAGES = {
        encouragement: [
            "TRY A DIFFERENT LINE.", "YOU'VE GOT THIS!", "MAYBE A LITTLE QUICKER?",
            "TRY A DIFFERENT LENGTH.", "SURELY THE NEXT ONE.", "DON'T GIVE UP!",
            "HAVE YOU TRIED SPIN?", "AIM FOR THE STUMPS.", "CHANGE YOUR ANGLE.", "KEEP BELIEVING!"
        ],
        six: [
            "Fetch that!", "Thanks for coming.", "My grandma bowls quicker.",
            "That's in the car park!", "Is that all you've got?", "Don't bother chasing that.",
            "I've seen better in the thirds.", "Too easy, champ.",
            "Hope you've got another ball.", "You're making me look good."
        ],
        wide: [
            "I'm over here, mate!", "Wrong postcode.", "Nearly hit a duck!",
            "Bowling to someone else?", "Get your eyes checked.", "The pitch is over here!"
        ],
        bowled: [
            "Good pill.", "What was that?!", "Must've hit a crack.", "I wasn't ready!",
            "Lucky ball, mate.", "That kept low!", "How'd that get through?!"
        ]
    };
    const CRICKET_SPEECH_MS = 2100;
    let cricketMessagePools = {};
    let cricketLastMessages = {};

    function cricketRandomMessage(kind) {
        let pool = cricketMessagePools[kind];
        if (!pool?.length) pool = cricketMessagePools[kind] = CRICKET_MESSAGES[kind].slice();
        // Avoid repeating a message even when its independent pool refills.
        const choices = pool.map((message, index) => ({message, index}))
            .filter(item => item.message !== cricketLastMessages[kind] || pool.length === 1);
        const {index} = choices[Math.floor(Math.random() * choices.length)];
        const message = pool.splice(index, 1)[0];
        cricketLastMessages[kind] = message;
        return message;
    }
    function cricketClearSpeech() {
        clearTimeout(cricketSpeechTimer);
        cricketSpeechTimer = null;
        cricketLincoln?.classList.remove("cricket-speech", "cricket-next-bowler");
        if (cricketLincoln) delete cricketLincoln.dataset.cricketSpeech;
    }
    function cricketSpeak(message, persistent = false) {
        cricketClearSpeech();
        if (!cricketLincoln?.isConnected) return;
        cricketLincoln.dataset.cricketSpeech = message;
        cricketLincoln.classList.add("cricket-speech");
        if (persistent) cricketLincoln.classList.add("cricket-next-bowler");
        else cricketSpeechTimer = setTimeout(cricketClearSpeech, CRICKET_SPEECH_MS);
    }

    function cricketLincolnPondDuck() {
        return [...ducks.values()].find(duck => duck.dataset.playerId === CRICKET_LINCOLN_PLAYER_ID) || null;
    }
    function cricketRefreshChallengeTrigger() {
        for (const duck of ducks.values())
            duck.classList.remove("cricket-challenge");
        if (!cricketChallengeReady || TV_DISPLAY_BROWSER || cricketState !== "idle")
            return;
        const lincoln = cricketLincolnPondDuck();
        if (lincoln)
            lincoln.classList.add("cricket-challenge");
    }

    function cricketScore(label, primary, secondary = "") {
        stopLeaderboardRotation();
        closeLeaderboardPanel(false);
        scoreboardMode = "cricket";
        liveScoreboard?.setAttribute("data-mode", "cricket");
        if (scoreboardLabel) scoreboardLabel.textContent = label;
        if (scoreboardPrimary) scoreboardPrimary.textContent = primary;
        if (scoreboardSecondary) scoreboardSecondary.textContent = secondary;
        scoreboardMinis.forEach((element, index) => renderScoreMini(element, index + 1, ""));
        fitScoreboardPrimary();
    }
    function cricketCurrentPoint(duck) {
        return { x: Number(duck?.dataset.x || 55), y: Number(duck?.dataset.y || 70) };
    }
    function cricketFaceLincoln(duck) {
        if (!duck || !cricketLincoln || duck === cricketLincoln)
            return;
        const from = cricketCurrentPoint(duck);
        const lincoln = cricketCurrentPoint(cricketLincoln);
        duck.dataset.facing = lincoln.x >= from.x ? "right" : "left";
        buildSwimVisual(duck, duck.dataset.idleFace || "neutral");
    }
    function cricketStopDuck(duck) {
        if (!duck) return;
        clearTimeout(duck._roamTimer);
        clearTimeout(duck._moodTimer);
        clearTimeout(duck._blinkTimer);
        clearTimeout(duck._idleWingTimer);
        clearTimeout(duck._idleWingEndTimer);
        duck.dataset.moveToken = String(Number(duck.dataset.moveToken || 0) + 1);
        if (duck._moveFrame) cancelAnimationFrame(duck._moveFrame);
        duck._moveFrame = null;
        duck.dataset.motionState = "floating";
        duck.classList.add("floating");
    }
    async function cricketMoveDuck(duck, target, duration = 2200) {
        if (!duck?.isConnected) return;
        cricketStopDuck(duck);
        const from = cricketCurrentPoint(duck);
        duck.dataset.motionState = "swimming";
        await animateRoute(duck, from, nearestValidStoppingPoint(target), duration);
        if (!duck.isConnected) return;
        const safe = nearestValidStoppingPoint(target);
        setWorldPosition(duck, safe.x, safe.y);
        duck.dataset.x = safe.x.toFixed(3);
        duck.dataset.y = safe.y.toFixed(3);
        setDepth(duck, safe.y);
        duck.dataset.motionState = "floating";
        duck.classList.add("floating");
    }
    function cricketSetBallPosition(x, y) {
        if (!cricketBall) return;
        cricketBall.style.left = `${x}%`;
        cricketBall.style.top = `${y}%`;
        cricketBall.dataset.x = String(x);
        cricketBall.dataset.y = String(y);

        // Perspective: the ready ball is ~1.0 scale. Travelling away/up the pond
        // gets smaller; travelling toward the viewer/down the pond gets larger.
        const scale = Math.max(.48, Math.min(1.42, .55 + (y - 40) * .021));
        cricketBall.style.setProperty("--cricket-ball-scale", scale.toFixed(3));

    }
    function cricketBowlerWingAngleForClient(clientX, clientY) {
        if (!cricketBowler) return 0;
        const rect = cricketBowler.getBoundingClientRect();
        if (!rect.width || !rect.height) return 0;

        // The visible front-wing asset's rounded shoulder is at ~38.5%,64.5%
        // of its 512px canvas. The swim stack itself is translated upward 27%.
        const facingRight = cricketBowler.dataset.facing === "right";
        const shoulderXRatio = facingRight ? 0.615 : 0.385;
        const shoulderYRatio = 0.645 - 0.27;
        const shoulderX = rect.left + rect.width * shoulderXRatio;
        const shoulderY = rect.top + rect.height * shoulderYRatio;
        const targetAngle = Math.atan2(clientY - shoulderY, clientX - shoulderX) * 180 / Math.PI;
        const localAngle = facingRight ? 180 - targetAngle : targetAngle;
        return ((localAngle + 180) % 360 + 360) % 360 - 180;
    }
    function cricketTrackBowlerWing(clientX, clientY) {
        if (!cricketBowler) return;
        const angle = cricketBowlerWingAngleForClient(clientX, clientY);
        cricketBowler.style.setProperty("--cricket-wing-angle", `${angle.toFixed(1)}deg`);
        cricketBowler.classList.add("cricket-wing-tracking");
    }
    function cricketScoreText() {
        return `${cricketWickets}/${cricketRuns}`;
    }
    function cricketOverText() {
        return `${Math.floor(cricketLegalBalls / 6)}.${cricketLegalBalls % 6}`;
    }
    function cricketShowInnings(label = "LINCOLN WONG", message = "PULL BACK & RELEASE") {
        cricketScore(label, cricketScoreText(), `${cricketOverText()} • ${message}`);
    }
    function cricketTrackBowlerWingWorld(x, y) {
        if (!cricketBowler || !world) return;
        const rect = world.getBoundingClientRect();
        const clientX = rect.left + rect.width * (x / 100);
        const clientY = rect.top + rect.height * (y / 100);
        cricketTrackBowlerWing(clientX, clientY);
    }
    function cricketReleaseLine(releasePoint) {
        const dx = CRICKET_BALL_READY_POS.x - releasePoint.x;
        const dy = CRICKET_BALL_READY_POS.y - releasePoint.y;
        const strikeY = 59.0;
        const tStrike = Math.abs(dy) > .001 ? (strikeY - releasePoint.y) / dy : Infinity;
        const strikeX = releasePoint.x + dx * tStrike;
        const legal = Number.isFinite(strikeX) && tStrike > 0 && strikeX >= 50.5 && strikeX <= 57.5;

        return { dx, dy, strikeX, strikeY, tStrike, legal };
    }
    function cricketWideWaterPath(line) {
        // Ordinary wides retain their actual slingshot line. For extreme pulls
        // which would already be off the pond at the batting crease, limit the
        // visual line to the water on the same side of Lincoln.
        const strikeX = Math.max(20, Math.min(85, line.strikeX));
        const pass = { x: strikeX, y: line.strikeY };
        const dx = pass.x - CRICKET_BALL_READY_POS.x;
        const dy = pass.y - CRICKET_BALL_READY_POS.y;
        const length = Math.hypot(dx, dy);
        const ux = dx / length, uy = dy / length;
        // Walk the existing water mask in the direction of travel, then land
        // one quarter of the way from the batting line to the water boundary.
        let distanceToEdge = 0;
        for (let d = .1; d <= 100; d += .1) {
            if (!inWater(pass.x + ux*d, pass.y + uy*d)) break;
            distanceToEdge = d;
        }
        const travel = distanceToEdge * .25;
        const landing = { x: pass.x + ux*travel, y: pass.y + uy*travel };
        return { pass, landing, adjusted: strikeX !== line.strikeX };
    }
    function cricketAnimateStraightBall(start, end, duration, trackWing = true) {
        return new Promise(resolve => {
            const started = performance.now();
            let finished = false;
            const finish = () => {
                if (finished) return;
                finished = true;
                cricketSetBallPosition(end.x, end.y);
                if (trackWing) cricketTrackBowlerWingWorld(end.x, end.y);
                resolve();
            };
            const fallback = setTimeout(finish, duration + 300);
            const frame = now => {
                if (finished) return;
                const t = Math.min(1, (now - started) / duration);
                const x = start.x + (end.x - start.x) * t;
                const y = start.y + (end.y - start.y) * t;
                cricketSetBallPosition(x, y);
                if (trackWing) cricketTrackBowlerWingWorld(x, y);
                if (t < 1) requestAnimationFrame(frame);
                else {
                    clearTimeout(fallback);
                    finish();
                }
            };
            requestAnimationFrame(frame);
        });
    }
    function cricketAnimateScuffedBall(releasePoint, duration = 1050) {
        // Keep the ball above the bowler on release. Once it approaches the
        // batter, lower its parent layer (not the button within that layer).
        // It remains above the pitch/stumps and behind Lincoln until dismissal.
        const setWicketBallPosition = (x, y) => {
            if (y <= CRICKET_BATTER_POS.y + 6)
                cricketBallLayer?.classList.add("is-behind-batter");
            cricketSetBallPosition(x, y);
        };
        return new Promise(resolve => {
            const end = {x:54.0, y:58.0};
            const dx = CRICKET_BALL_READY_POS.x - releasePoint.x;
            const dy = CRICKET_BALL_READY_POS.y - releasePoint.y;
            const mag = Math.max(.001, Math.hypot(dx, dy));
            const ux = dx / mag;
            const uy = dy / mag;
            // First control point honours the user's slingshot aim before the
            // scuffed ball starts behaving absurdly and bending back to Lincoln.
            const p1 = {x:releasePoint.x + ux * 8.5, y:releasePoint.y + uy * 8.5};
            const p2 = {x:52.0, y:64.0};
            const started = performance.now();
            let finished = false;
            const finish = () => {
                if (finished) return;
                finished = true;
                setWicketBallPosition(end.x, end.y);
                cricketTrackBowlerWingWorld(end.x, end.y);
                resolve();
            };
            const fallback = setTimeout(finish, duration + 300);
            const frame = now => {
                if (finished) return;
                const t = Math.min(1, (now - started) / duration);
                const u = 1 - t;
                let x = u*u*u*releasePoint.x + 3*u*u*t*p1.x + 3*u*t*t*p2.x + t*t*t*end.x;
                let y = u*u*u*releasePoint.y + 3*u*u*t*p1.y + 3*u*t*t*p2.y + t*t*t*end.y;
                // Decaying lateral chaos: very visible in flight, exactly zero at the stumps.
                const chaos = (1 - t) * (Math.sin(t * Math.PI * 8) * 3.1 + Math.sin(t * Math.PI * 17) * 1.15);
                x += chaos;
                y += Math.sin(t * Math.PI * 11) * (1 - t) * .8;
                setWicketBallPosition(x, y);
                cricketTrackBowlerWingWorld(x, y);
                if (t < 1) requestAnimationFrame(frame);
                else {
                    clearTimeout(fallback);
                    finish();
                }
            };
            requestAnimationFrame(frame);
        });
    }
    function cricketResetBall() {
        cricketBallDrag = null;
        cricketBall?.classList.remove("is-dragging");
        cricketBowler?.classList.remove("cricket-wing-tracking","cricket-wing-release");
        cricketBowler?.style.removeProperty("--cricket-wing-angle");
        cricketBowler?.style.removeProperty("--cricket-wing-release-start");
        cricketBowler?.style.removeProperty("--cricket-wing-release-flick");
        cricketGameLayer?.classList.remove("is-bowling");
        cricketBallLayer?.classList.remove("is-bowling","is-clearing","is-behind-batter");
        cricketSetBallPosition(CRICKET_BALL_READY_POS.x, CRICKET_BALL_READY_POS.y);
        cricketGameLayer?.classList.add("is-ready");
        cricketBallLayer?.classList.add("is-active","is-ready");
        cricketState = "ready";
    }
    function cricketWorldPointFromClient(clientX, clientY) {
        const rect = world.getBoundingClientRect();
        return {
            x: Math.max(0, Math.min(100, (clientX - rect.left) / rect.width * 100)),
            y: Math.max(0, Math.min(100, (clientY - rect.top) / rect.height * 100))
        };
    }
    function cricketAnimateBall(points, duration) {
        return new Promise(resolve => {
            const started = performance.now();
            const segments = Math.max(1, points.length - 1);
            let finished = false;
            const finish = () => {
                if (finished) return;
                finished = true;
                const end = points[points.length - 1];
                if (end) cricketSetBallPosition(end.x, end.y);
                resolve();
            };
            const fallback = setTimeout(finish, duration + 300);
            const frame = now => {
                if (finished) return;
                const raw = Math.min(1, (now - started) / duration);
                const eased = 1 - Math.pow(1 - raw, 2);
                const scaled = eased * segments;
                const index = Math.min(segments - 1, Math.floor(scaled));
                const local = Math.min(1, Math.max(0, scaled - index));
                const a = points[index];
                const b = points[index + 1];
                const localEase = local * local * (3 - 2 * local);
                cricketSetBallPosition(
                    a.x + (b.x - a.x) * localEase,
                    a.y + (b.y - a.y) * localEase
                );
                if (raw < 1) requestAnimationFrame(frame);
                else {
                    clearTimeout(fallback);
                    finish();
                }
            };
            requestAnimationFrame(frame);
        });
    }
    function cricketAnimateHitArc(start, end, duration = 1150) {
        return new Promise(resolve => {
            const started = performance.now();
            const towardViewer = end.y > start.y;
            const arcHeight = towardViewer ? 15 : 11;
            let finished = false;
            const finish = () => {
                if (finished) return;
                finished = true;
                cricketSetBallPosition(end.x, end.y);
                resolve();
            };
            const fallback = setTimeout(finish, duration + 300);
            const frame = now => {
                if (finished) return;
                const t = Math.min(1, (now - started) / duration);
                const x = start.x + (end.x - start.x) * t;
                const baseY = start.y + (end.y - start.y) * t;
                const y = baseY - (4 * arcHeight * t * (1 - t));
                cricketSetBallPosition(x, y);
                if (t < 1) requestAnimationFrame(frame);
                else {
                    clearTimeout(fallback);
                    finish();
                }
            };
            requestAnimationFrame(frame);
        });
    }

    function cricketRecordSix() {
        cricketRuns += 6;
        cricketLegalBalls += 1;
        cricketClueActive = cricketLegalBalls >= 4;
        const ballInOver = (cricketLegalBalls - 1) % 6 + 1;
        const message = ballInOver === 2 ? "NEED SOME HELP?"
            : ballInOver === 3 ? "HAVE YOU TRIED SANDPAPER?"
            : ballInOver === 5 ? "SERIOUSLY, TRY SOME SANDPAPER!"
            : cricketRandomMessage("encouragement");
        cricketShowInnings("LINCOLN: SIX", message);
        cricketSpeak(cricketRandomMessage("six"));
        return message;
    }
    function cricketRecordWide() {
        cricketRuns += 1;
        cricketWides += 1;
        cricketScore("WIDE", "WIDE", `${cricketOverText()} • REBOWL`);
        cricketSpeak(cricketRandomMessage("wide"));
    }
    function cricketSetBatterSwingForContact(contactX) {
        if (!cricketLincoln) return;

        // Calibrated from the actual cricket artwork rather than DOM geometry.
        // Three contact poses define the widest hittable off-side ball, middle,
        // and widest hittable leg-side ball. Interpolate between them from the
        // straight-line delivery's real strikeX.
        const anchors = [
            { x: 50.5, shoulder: 36,  bat: 104, followShoulder: 50,  followBat: 76 },
            { x: 54.0, shoulder: -28, bat: 46,  followShoulder: -46, followBat: 20 },
            { x: 57.5, shoulder: -72, bat: -10, followShoulder: -86, followBat: -34 }
        ];

        const x = Math.max(anchors[0].x, Math.min(anchors[2].x, contactX));
        const a = x <= anchors[1].x ? anchors[0] : anchors[1];
        const b = x <= anchors[1].x ? anchors[1] : anchors[2];
        const t = (x - a.x) / Math.max(.001, b.x - a.x);
        const lerp = (from, to) => from + (to - from) * t;

        let shoulderContact = lerp(a.shoulder, b.shoulder);
        let shoulderFollow = lerp(a.followShoulder, b.followShoulder);
        let batContact = lerp(a.bat, b.bat);
        let batFollow = lerp(a.followBat, b.followBat);

        // On the deepest leg-side deliveries the shoulder is already near its
        // natural limit. Add a little extra rotation at the existing bat grip
        // to read as a roll of the wrists rather than dislocating the wing.
        if (x > 55.8) {
            const wrist = Math.min(1, (x - 55.8) / 1.7);
            batContact -= wrist * 10;
            batFollow -= wrist * 14;
        }

        cricketLincoln.style.setProperty('--cricket-bat-shoulder-contact', `${shoulderContact.toFixed(1)}deg`);
        cricketLincoln.style.setProperty('--cricket-bat-shoulder-follow', `${shoulderFollow.toFixed(1)}deg`);
        cricketLincoln.style.setProperty('--cricket-bat-contact-angle', `${batContact.toFixed(1)}deg`);
        cricketLincoln.style.setProperty('--cricket-bat-follow-angle', `${batFollow.toFixed(1)}deg`);
    }
    function cricketStartBatterSwing(contactX) {
        if (!cricketLincoln) return;
        cricketSetBatterSwingForContact(contactX);
        cricketLincoln.classList.remove('cricket-swing');
        void cricketLincoln.offsetWidth;
        cricketLincoln.classList.add('cricket-swing');
    }
    function cricketClearBatterSwing() {
        if (!cricketLincoln) return;
        cricketLincoln.classList.remove('cricket-swing');
        cricketLincoln.style.removeProperty('--cricket-bat-shoulder-contact');
        cricketLincoln.style.removeProperty('--cricket-bat-shoulder-follow');
        cricketLincoln.style.removeProperty('--cricket-bat-contact-angle');
        cricketLincoln.style.removeProperty('--cricket-bat-follow-angle');
    }
    // Cricket samples use the pond audio mixer and its mobile unlock path.
    function cricketPlaySound(key, x, level = 0.8, delay = 0, vary = false) {
        void playPondSample(key, {pan: soundPanFromX(x), level, delay,
            rate: vary ? 0.94 + Math.random() * 0.12 : 1});
    }
    async function cricketBowl(releasePoint) {
        if (cricketState !== "ready" || !cricketBowler || !cricketLincoln || !releasePoint)
            return;
        cricketState = "bowling";
        cricketClearSpeech();
        cricketGameLayer?.classList.remove("is-ready");
        cricketGameLayer?.classList.add("is-bowling");
        cricketBallLayer?.classList.remove("is-ready","is-behind-batter");
        cricketBallLayer?.classList.add("is-active","is-bowling");
        cricketSetBallPosition(releasePoint.x, releasePoint.y);
        cricketTrackBowlerWingWorld(releasePoint.x, releasePoint.y);
        if (Math.random() < 0.30) {
            const effort = cricketBowler.dataset.presentation === "female" ? "cricketGruntFemale" : "cricketGruntMale";
            cricketPlaySound(effort, cricketCurrentPoint(cricketBowler).x, 0.64, 0, true);
        }

        if (cricketBallScuffed) {
            cricketShowInnings("SCUFFED", "WHAT IS THAT DOING?");
            await cricketAnimateScuffedBall(releasePoint, 1050);
            cricketLegalBalls += 1;
            cricketWickets += 1;
            cricketStumps?.classList.add("is-bowled");
            cricketPlaySound("cricketStumps", 54, 0.95, 0, true);
            cricketPlaySound("cricketAppeal", 50, 0.82, 0.16);
            cricketPlaySound("cricketCheer", 50, 0.55, 0.42);
            setDuckFace(cricketLincoln, "sad");
            cricketBowler?.classList.remove("cricket-wing-tracking");
            cricketBowler?.style.removeProperty("--cricket-wing-angle");
            cricketScore("BOWLED!", "GOT HIM!", `${cricketOverText()} • ${cricketScoreText()}`);
            cricketSpeak(cricketRandomMessage("bowled"));
            await sleep(CRICKET_SPEECH_MS);
            cricketGameLayer?.classList.add("is-clearing");
            cricketBallLayer?.classList.add("is-clearing");
            await cricketFinishDismissal();
            return;
        }

        const line = cricketReleaseLine(releasePoint);
        if (!line.legal) {
            const { landing, adjusted } = cricketWideWaterPath(line);
            // Normal wides follow the actual delivery ray. Extreme pulls are
            // redirected at the ready point to keep their splash in the pond.
            if (adjusted) {
                await cricketAnimateStraightBall(releasePoint, CRICKET_BALL_READY_POS, 280, true);
            }
            const start = adjusted ? CRICKET_BALL_READY_POS : releasePoint;
            const distance = Math.hypot(landing.x - start.x, landing.y - start.y);
            await cricketAnimateStraightBall(start, landing, Math.max(520, Math.min(1100, distance * 24)), true);
            cricketRecordWide();
            cricketBowler?.classList.remove("cricket-wing-tracking");
            cricketBowler?.style.removeProperty("--cricket-wing-angle");
            cricketBallLayer?.classList.add("is-clearing");
            await createSplashAnimation(landing.x, landing.y, "standard", true);
            await sleep(180);
            cricketResetBall();
            return;
        }

        const contact = {x:line.strikeX, y:line.strikeY};
        const distance = Math.hypot(contact.x - releasePoint.x, contact.y - releasePoint.y);
        const deliveryDuration = Math.max(480, Math.min(900, distance * 24));

        // Begin Lincoln's swing before the delivery reaches him. The v21 swing's
        // contact frame is 55% of its 300ms duration (~165ms), so starting it
        // 165ms before the ball arrives makes the real bat cross the actual
        // straight-line strike point at the same instant as the ball.
        const deliveryPromise = cricketAnimateStraightBall(releasePoint, contact, deliveryDuration, true);
        await sleep(Math.max(0, deliveryDuration - 165));
        setDuckFace(cricketLincoln, "maniacal");
        cricketStartBatterSwing(contact.x);
        await deliveryPromise;
        cricketPlaySound("cricketBat", contact.x, 0.95, 0, true);
        cricketPlaySound("cricketCheer", 50, 0.72, 0.28);

        // The bowler's arm has followed the delivery all the way to Lincoln.
        // The instant Lincoln makes contact, the wing returns to its normal pose.
        cricketBowler?.classList.remove("cricket-wing-tracking");
        cricketBowler?.style.removeProperty("--cricket-wing-angle");

        const offSideTargets = [
            {x:-12,y:30},
            {x:22,y:-10},
            {x:10,y:114}
        ];
        const legSideTargets = [
            {x:112,y:30},
            {x:82,y:-10},
            {x:112,y:114}
        ];
        const straightTargets = [
            {x:48,y:-12},
            {x:60,y:-12}
        ];

        const pickTarget = list => list[Math.floor(Math.random() * list.length)];
        const lineOffset = contact.x - 54.0;
        let hitTarget;

        // Lincoln is right-handed and faces left in the cricket setup:
        // lower-X deliveries are his off side; higher-X deliveries are leg side.
        // A leg-side ball is always put away leg side. Off-side balls increasingly
        // favour the off side the wider they are, while balls around middle can go either way.
        if (lineOffset > 0.65) {
            hitTarget = pickTarget(legSideTargets);
        }
        else if (lineOffset < -0.65) {
            const offWidth = Math.min(1, Math.abs(lineOffset + 0.65) / (3.5 - 0.65));
            const offChance = 0.62 + offWidth * 0.36;
            hitTarget = Math.random() < offChance
                ? pickTarget(offSideTargets)
                : pickTarget(straightTargets);
        }
        else {
            const allStraightBallTargets = [...offSideTargets, ...legSideTargets, ...straightTargets];
            hitTarget = pickTarget(allStraightBallTargets);
        }

        cricketSetBallPosition(contact.x, contact.y);
        await cricketAnimateHitArc(contact, hitTarget, 1150);

        cricketClearBatterSwing();
        setDuckFace(cricketLincoln, "neutral");
        const message = cricketRecordSix();
        const overComplete = cricketLegalBalls % 6 === 0;
        // Let Lincoln finish the sixth-ball sledge before the selection prompt.
        await sleep(overComplete ? CRICKET_SPEECH_MS : 650);
        if (overComplete) cricketBeginNextOver(message);
        else cricketResetBall();
    }
    function cricketBeginNextOver(message) {
        cricketState = "selecting-next";
        cricketGameLayer?.classList.remove("is-ready", "is-bowling");
        cricketBallLayer?.classList.remove("is-ready", "is-bowling");
        world?.classList.add("cricket-choose-bowler");
        // Retain the cumulative score and overs while explicitly prompting the next selection.
        cricketScore("OVER COMPLETE", "PICK NEXT BOWLER", `${cricketOverText()} • ${cricketScoreText()}`);
        cricketSpeak("All too easy. NEXT?", true);
        for (const duck of ducks.values()) {
            duck.classList.toggle("cricket-next-eligible", duck !== cricketBowler && duck.dataset.playerId !== CRICKET_LINCOLN_PLAYER_ID);
        }
        // A tiny test pond can contain only one eligible bowler. Allow that
        // bowler to bowl again rather than leaving the game locked forever.
        if (![...ducks.values()].some(d => d.classList.contains("cricket-next-eligible"))) {
            cricketBowler?.classList.add("cricket-next-eligible");
        }
    }
    async function cricketSwapBowler(next) {
        if (cricketState !== "selecting-next" || !next?.classList.contains("cricket-next-eligible")) return;
        cricketState = "setting";
        cricketClearSpeech();
        world?.classList.remove("cricket-choose-bowler");
        for (const duck of ducks.values()) duck.classList.remove("cricket-next-eligible");
        const previous = cricketBowler;
        const fieldPosition = cricketCurrentPoint(next);
        const bowlerName = String(next.dataset.playerName || "BOWLER").toUpperCase();
        cricketShowInnings("CHANGING BOWLERS", `${bowlerName} HAS THE BALL`);
        if (previous !== next) {
            previous.classList.remove("cricket-selected", "cricket-bowler", "cricket-wing-tracking", "cricket-wing-release");
            previous._lastDepthZ = null;
            setDepth(previous, cricketCurrentPoint(previous).y);
            await Promise.all([
                cricketMoveDuck(previous, fieldPosition, 2200),
                cricketMoveDuck(next, CRICKET_BOWLER_POS, 2200)
            ]);
            cricketBowler = next;
            next.classList.add("cricket-selected", "cricket-bowler");
            next.style.zIndex = "2250";
            cricketFaceLincoln(previous);
            cricketFaceLincoln(next);
        }
        cricketResetBall();
        cricketShowInnings(bowlerName, "PULL BACK & RELEASE");
    }
    async function cricketWalkLincolnOff() {
        if (!cricketLincoln?.isConnected)
            return;

        const STAIR_WATER_POS = { x: 53.8, y: 50.95 };

        const pitchFadeTimer = setTimeout(() => {
            cricketPitch?.classList.add("is-gone");
        }, 1450);

        await cricketMoveDuck(cricketLincoln, STAIR_WATER_POS, 2900);
        clearTimeout(pitchFadeTimer);
        cricketPitch?.classList.add("is-gone");
        cricketStopDuck(cricketLincoln);

        // v1.2-dev.27: the pavilion Verandah is the relevant stair foreground.
        // Keep Lincoln above it from the water exit through the stair climb, then
        // switch him behind it at the existing top-of-stairs waypoint. The route,
        // door timing and final disappearance coordinates are unchanged.
        world?.classList.add("cricket-lincoln-walkoff");
        void createSplashAnimation(STAIR_WATER_POS.x, STAIR_WATER_POS.y, cricketLincoln.dataset.duckType);
        cricketLincoln.style.opacity = "0";
        await sleep(240);
        cricketLincoln.classList.add("entrying", "cricket-walkoff");
        cricketLincoln.style.opacity = "1";
        buildEntryVisual(cricketLincoln, 1);
        setEntryFace(cricketLincoln, "sad");

        // v1.2-dev.29: keep Lincoln above the Verandah for the entire pavilion
        // exit. The route is unchanged; there is no depth switch on the landing.
        const pavilionWalkAboveVerandah = [
            {at:0.0000,x:53.8,y:50.95,rotation: 0,scale:.450,opacity:1},
            {at:0.1614,x:54.6,y:50.0,rotation:-1,scale:.445,opacity:1},
            {at:0.3343,x:55.6,y:48.7,rotation: 1,scale:.434,opacity:1},
            {at:0.5073,x:56.8,y:47.0,rotation:-1,scale:.420,opacity:1},
            {at:0.6686,x:58.2,y:45.0,rotation: 1,scale:.405,opacity:1},
            {at:0.8300,x:59.8,y:42.9,rotation:-1,scale:.389,opacity:1},
            {at:0.9686,x:61.4,y:41.0,rotation: 1,scale:.373,opacity:1},
            {at:1.0000,x:61.88,y:40.52,rotation:.70,scale:.368,opacity:1}
        ];
        const pavilionWalkBehindVerandah = [
            {at:0.0000,x:61.88,y:40.52,rotation:.70,scale:.368,opacity:1},
            {at:0.4315,x:63.0,y:39.4,rotation: 0,scale:.357,opacity:1},
            {at:1.0000,x:64.6,y:38.1,rotation: 0,scale:.345,opacity:0}
        ];

        let wi = 0;
        const cycle = [1,2,3,2,1];
        setWalkFrame(cricketLincoln, cycle[0]);
        cricketLincoln._walkTimer = setInterval(() => {
            if (!cricketLincoln?.isConnected)
                return;
            wi = (wi + 1) % cycle.length;
            setWalkFrame(cricketLincoln, cycle[wi]);
        }, 175);

        gangnamStage?.classList.add("is-active");
        gangnamDoorCavity?.classList.add("is-open");

        // v1.2-dev.29: no layer switch. Lincoln remains above Verandah (2305)
        // for both segments so there can be no stair-top flicker/pop.
        await animateEntrySegment(cricketLincoln, pavilionWalkAboveVerandah, 3816, t => t, "feet");
        await animateEntrySegment(cricketLincoln, pavilionWalkBehindVerandah, 584, t => t, "feet");

        clearInterval(cricketLincoln._walkTimer);
        cricketLincoln._walkTimer = null;
        cricketLincoln.style.opacity = "0";
        cricketLincoln.classList.remove("cricket-walkoff", "cricket-walkoff-behind");
        world?.classList.remove("cricket-lincoln-walkoff");
        gangnamDoorCavity?.classList.remove("is-open");
        gangnamStage?.classList.remove("is-active");
    }
    async function cricketRestoreFielders() {
        const tasks=[];
        let index = 0;
        for (const duck of ducks.values()) {
            if (duck === cricketLincoln) continue;
            duck.classList.remove("cricket-selected","cricket-bowler");
            const original=cricketOriginalPositions.get(duck.dataset.duckId);
            if (!original) continue;
            const stagger = 120 + index * 85;
            const duration = 4200 + (index % 6) * 300 + Math.random() * 700;
            tasks.push((async () => {
                await sleep(stagger);
                await cricketMoveDuck(duck, original, duration);
            })());
            index++;
        }
        await Promise.all(tasks);
    }
    async function cricketFinishDismissal() {
        cricketState="ending";
        hideCricketLandscapeNotice();
        cricketClearSpeech();
        cricketGameLayer?.classList.remove("is-ready","is-bowling");
        cricketBallLayer?.classList.remove("is-ready","is-bowling");
        cricketClearBatterSwing();

        const restoringFielders = cricketRestoreFielders();
        await cricketWalkLincolnOff();

        cricketStumps?.classList.remove("is-bowled");
        cricketPitch?.classList.remove("is-gone");
        cricketGameLayer?.classList.remove("is-active","is-ready","is-clearing");
        cricketBallLayer?.classList.remove("is-active","is-ready","is-clearing","is-bowling","is-behind-batter");
        world?.classList.remove("cricket-game-running","cricket-choose-bowler");

        cricketState="idle";
        cricketBallScuffed=false;
        cricketClueActive=false;
        cricketRubDistance=0;
        cricketBall?.classList.remove("is-scuffed","is-dragging");

        showLeaderboardScoreboard();
        enableSnakeEvent();
        enableRandomFights();

        await restoringFielders;

        for (const duck of ducks.values()) {
            if (duck === cricketLincoln) continue;
            duck.classList.remove("cricket-selected","cricket-bowler","cricket-batter","cricket-swing","cricket-bowling");
            if (duck.dataset.motionState === "floating") {
                scheduleMoodShift(duck);
                scheduleRoam(duck, 900 + Math.random()*2600);
                scheduleIdleLife(duck);
            }
        }

        await sleep(1600);
        if (cricketLincoln?.isConnected) {
            cricketLincoln.style.opacity="1";
            cricketLincoln.classList.remove("cricket-batter","entrying");
            const returnPoint=cricketOriginalPositions.get(cricketLincoln.dataset.duckId) || distributedPoint(cricketLincoln);
            await animateEntry(cricketLincoln, returnPoint);
        }

        if (cricketLincoln?.isConnected) {
            cricketLincoln.classList.remove("cricket-selected","cricket-bowler","cricket-batter","cricket-swing","cricket-bowling");
        }

        cricketBowler=null;
        cricketLincoln=null;
        cricketOriginalPositions.clear();
        cricketChallengeReady = true;
        cricketRefreshChallengeTrigger();
    }
    async function cricketArrangeField(bowler) {
        cricketState="setting";
        cricketRuns=0;
        cricketMessagePools = {};
        cricketLastMessages = {};
        cricketWickets=0;
        cricketLegalBalls=0;
        cricketWides=0;
        cricketBallScuffed=false;
        cricketClueActive=false;
        cricketRubDistance=0;
        cricketBall?.classList.remove("is-scuffed");
        disableSnakeEvent();
        disableRandomFights();
        cancelArmedFight({resumeScoot:false});
        hidePlayerStats();
        world?.classList.remove("cricket-choose-bowler");
        world?.classList.add("cricket-game-running");
        cricketGameLayer?.classList.add("is-active");
        cricketBallLayer?.classList.add("is-active");
        cricketPitch?.classList.remove("is-gone");
        cricketOriginalPositions.clear();
        for (const duck of ducks.values()) cricketOriginalPositions.set(duck.dataset.duckId, cricketCurrentPoint(duck));
        cricketBowler=bowler;
        cricketBowler.classList.add("cricket-selected","cricket-bowler");
        let lincoln=[...ducks.values()].find(duck=>duck.dataset.playerId===CRICKET_LINCOLN_PLAYER_ID && duck!==bowler) || null;
        if (!lincoln) {
            const player=playerById(CRICKET_LINCOLN_PLAYER_ID);
            if (!player) { cricketScore("GAME ERROR","LINCOLN?","P043 NOT FOUND"); cricketState="idle"; return; }
            lincoln=makePlayerDuck(player,{duckType:"standard",id:"cricket-lincoln",date:""},{instant:true,point:distributedPoint()});
            cricketLincolnWasTemporary=true;
            cricketOriginalPositions.set(lincoln.dataset.duckId, cricketCurrentPoint(lincoln));
        } else cricketLincolnWasTemporary=false;
        cricketLincoln=lincoln;
        cricketLincoln.classList.add("cricket-batter");
        setDuckFace(cricketLincoln,"neutral");
        const fielders=[...ducks.values()].filter(d=>d!==cricketBowler && d!==cricketLincoln);
        const moves=[];
        moves.push(cricketMoveDuck(cricketBowler,CRICKET_BOWLER_POS,2200));
        moves.push(cricketMoveDuck(cricketLincoln,CRICKET_BATTER_POS,2300));
        fielders.forEach((duck,index)=>moves.push((async () => {
            await sleep(index * 28);
            await cricketMoveDuck(duck,CRICKET_FIELD_POSITIONS[index%CRICKET_FIELD_POSITIONS.length],2400+(index%5)*180);
        })()));
        cricketScore("SETTING THE FIELD", displayPlayerName(playerById(CRICKET_LINCOLN_PLAYER_ID)), `${String(bowler.dataset.playerName || "BOWLER").toUpperCase()} HAS THE BALL`);
        await Promise.all(moves);
        cricketBowler.style.zIndex = "2250";
        cricketLincoln.style.zIndex = "2250";
        for (const duck of fielders)
            cricketFaceLincoln(duck);
        cricketFaceLincoln(cricketBowler);

        // Fixed right-handed batting stance. Do not inherit Lincoln's random
        // pond-facing direction from before the game.
        cricketLincoln.dataset.facing = "left";
        buildSwimVisual(cricketLincoln, cricketLincoln.dataset.idleFace || "neutral");
        cricketClearBatterSwing();
        setDuckFace(cricketLincoln,"neutral");
        cricketResetBall();
        cricketShowInnings("LINCOLN WONG", "PULL BACK & RELEASE");
    }
    function prewarmCricketPresentation() {
        if (!cricketGameLayer || !cricketBallLayer) return;
        cricketGameLayer.classList.add("cricket-prewarm");
        cricketBallLayer.classList.add("cricket-prewarm");
        void cricketGameLayer.offsetWidth;
        void cricketBallLayer.offsetWidth;
        requestAnimationFrame(() => {
            cricketGameLayer.classList.remove("cricket-prewarm");
            cricketBallLayer.classList.remove("cricket-prewarm");
        });
    }
    // Advisory only: never lock orientation or prevent portrait play.
    function hideCricketLandscapeNotice() {
        if (cricketLandscapeNotice) cricketLandscapeNotice.hidden = true;
    }
    function showCricketLandscapeNotice() {
        if (cricketLandscapeNotice) cricketLandscapeNotice.hidden = !portraitMobileMode();
    }
    function updateCricketLandscapeNotice() {
        if (!portraitMobileMode()) hideCricketLandscapeNotice();
    }
    if (closeCricketLandscapeNotice) {
        closeCricketLandscapeNotice.addEventListener("click", hideCricketLandscapeNotice);
    }
    function cricketBeginSelection() {
        if (TV_DISPLAY_BROWSER || cricketState!=="idle" || !ducks.size) return;
        cricketState="selecting";
        showCricketLandscapeNotice();
        cricketRefreshChallengeTrigger();
        world?.classList.add("cricket-choose-bowler");
        cricketScore("BOWLER'S NAME?", "CHOOSE BOWLER", "CLICK A DUCK IN THE POND");
    }
    duckLayer?.addEventListener("click", event=>{
        const duck=event.target.closest?.(".duck");
        if (!duck || !duckLayer.contains(duck)) return;

        // v1.2-dev.25: Lincoln and his attached speech bubble are both the cricket
        // invitation after the final weekly entrant splashes down.
        if (cricketState === "idle" && duck.classList.contains("cricket-challenge")) {
            event.preventDefault();
            event.stopPropagation();
            cricketBeginSelection();
            return;
        }

        if (cricketState === "selecting-next") {
            event.preventDefault(); event.stopPropagation();
            if (duck.classList.contains("cricket-next-eligible")) void cricketSwapBowler(duck);
            return;
        }
        if (cricketState!=="selecting") return;
        event.preventDefault(); event.stopPropagation();
        if (duck.dataset.playerId===CRICKET_LINCOLN_PLAYER_ID) {
            cricketScore("NICE TRY", "NOT LINCOLN", "CHOOSE SOMEONE TO BOWL TO HIM");
            return;
        }
        void cricketArrangeField(duck);
    }, true);
    cricketBall?.addEventListener("pointerdown", event=>{
        if (cricketState!=="ready") return;
        event.preventDefault();
        event.stopPropagation();
        cricketBall.setPointerCapture?.(event.pointerId);
        const x=Number(cricketBall.dataset.x||CRICKET_BOWLER_POS.x), y=Number(cricketBall.dataset.y||CRICKET_BOWLER_POS.y);
        cricketBallDrag={pointerId:event.pointerId,startX:event.clientX,startY:event.clientY,lastX:event.clientX,lastY:event.clientY,startBallX:x,startBallY:y,wingTracking:false};
        cricketBall.classList.add("is-dragging");
    });
    cricketBall?.addEventListener("pointermove", event=>{
        if (!cricketBallDrag || cricketBallDrag.pointerId!==event.pointerId) return;
        event.preventDefault();
        event.stopPropagation();

        const p = cricketWorldPointFromClient(event.clientX,event.clientY);
        cricketSetBallPosition(p.x,p.y);

        // Start tracking only once the ball has actually been pulled back.
        // From that moment the wing follows the ball around the fixed shoulder.
        if (!cricketBallDrag.wingTracking && p.y >= CRICKET_BALL_READY_POS.y + 1.5)
            cricketBallDrag.wingTracking = true;
        if (cricketBallDrag.wingTracking)
            cricketTrackBowlerWing(event.clientX, event.clientY);

        const rect=liveScoreboard.getBoundingClientRect();
        const insideScoreboard = event.clientX>=rect.left && event.clientX<=rect.right &&
            event.clientY>=rect.top && event.clientY<=rect.bottom;

        if (cricketClueActive && !cricketBallScuffed && insideScoreboard) {
            cricketRubDistance += Math.abs(event.clientX-cricketBallDrag.lastX);
            if (cricketRubDistance>=130) {
                cricketBallScuffed=true;
                cricketBall.classList.add("is-scuffed");
                cricketShowInnings("THAT'LL DO", "SCUFFED — PULL BACK & RELEASE");

                // Sandpapering is a complete interaction. End this pointer drag
                // immediately and return the scuffed ball to the ready position
                // so the next grab always begins from a clean input state.
                const activePointerId = cricketBallDrag?.pointerId;
                cricketBallDrag = null;
                cricketBall.classList.remove("is-dragging");
                cricketBowler?.classList.remove("cricket-wing-tracking");
                cricketBowler?.style.removeProperty("--cricket-wing-angle");
                cricketBowler?.style.removeProperty("--cricket-wing-reach");
                try {
                    if (activePointerId != null && cricketBall.hasPointerCapture?.(activePointerId))
                        cricketBall.releasePointerCapture(activePointerId);
                }
                catch (_error) {}
                cricketSetBallPosition(CRICKET_BALL_READY_POS.x, CRICKET_BALL_READY_POS.y);
                cricketGameLayer?.classList.add("is-ready");
                cricketBallLayer?.classList.add("is-active","is-ready");
                cricketState = "ready";
                return;
            }
        }

        cricketBallDrag.lastX=event.clientX;
        cricketBallDrag.lastY=event.clientY;
    });
    function cricketFinishBallDrag(event, cancelled = false) {
        if (!cricketBallDrag)
            return;
        if (event?.pointerId != null && cricketBallDrag.pointerId !== event.pointerId)
            return;

        event?.preventDefault?.();
        event?.stopPropagation?.();

        const drag = cricketBallDrag;
        const releasePoint = {
            x: Number(cricketBall?.dataset.x || CRICKET_BALL_READY_POS.x),
            y: Number(cricketBall?.dataset.y || CRICKET_BALL_READY_POS.y)
        };
        const ballY = releasePoint.y;
        cricketBallDrag = null;

        cricketBall?.classList.remove("is-dragging");
        cricketBowler?.style.removeProperty("--cricket-wing-reach");

        try {
            if (event?.pointerId != null && cricketBall?.hasPointerCapture?.(event.pointerId))
                cricketBall.releasePointerCapture(event.pointerId);
        }
        catch (_error) {}

        if (cancelled) {
            cricketResetBall();
            return;
        }

        // Judge the bowl from where the ball actually ended up in world space,
        // not raw screen pixels. This stays reliable through mobile zoom/scroll.
        const pulledBack = ballY >= CRICKET_BALL_READY_POS.y + 3.0;

        if (pulledBack) {
            // True slingshot: launch from the actual release point on the angle
            // created by pulling away from the original ready position.
            void cricketBowl(releasePoint);
            return;
        }

        cricketBowler?.classList.remove("cricket-wing-tracking");
        cricketBowler?.style.removeProperty("--cricket-wing-angle");
        cricketResetBall();
    }

    cricketBall?.addEventListener("pointerup", event=>{
        cricketFinishBallDrag(event, false);
    });
    cricketBall?.addEventListener("pointercancel", event=>{
        cricketFinishBallDrag(event, true);
    });
    cricketBall?.addEventListener("lostpointercapture", event=>{
        // On some mobile browsers capture can be lost without a clean pointerup.
        // If the drag is still active, treat it as a cancelled gesture and reset.
        if (cricketBallDrag)
            cricketFinishBallDrag(event, true);
    });

    function populateWeekSelect() {
        if (!weekSelect)
            return;
        weekSelect.replaceChildren();
        // The selector value remains the Thursday immediately AFTER the displayed
        // Thursday-Wednesday club week. Unlike the old implementation, the calendar
        // date is not used to extend the selector. The season starts with Round 1
        // (24-30 Sep 2026); later weeks are added only as event data reaches them.
        const seasonFirstMarker = addLocalDays(CLUB_SEASON_FIRST_WEEK_START, 7);
        const markerForEventDate = eventDate => addLocalDays(mostRecentThursday(localDateFromIso(eventDate)), 7);
        const earliestEvent = DUCK_EVENTS.reduce((earliest, event) => !earliest || event.date < earliest ? event.date : earliest, "");
        const latestEvent = DUCK_EVENTS.reduce((latest, event) => !latest || event.date > latest ? event.date : latest, "");
        const earliestDataMarker = earliestEvent ? markerForEventDate(earliestEvent) : "";
        const latestDataMarker = latestEvent ? markerForEventDate(latestEvent) : "";
        const lastMarker = latestDataMarker && latestDataMarker > seasonFirstMarker
            ? latestDataMarker
            : seasonFirstMarker;
        const firstMarker = earliestDataMarker && earliestDataMarker < seasonFirstMarker
            ? earliestDataMarker
            : seasonFirstMarker;
        const options = [];
        let thursday = lastMarker;
        for (let guard = 0; guard < 60; guard++) {
            options.push(weekContextForThursday(thursday));
            if (thursday <= firstMarker)
                break;
            thursday = addLocalDays(thursday, -7);
        }
        for (const context of options) {
            const option = document.createElement("option");
            option.value = context.thursday;
            option.textContent = formatClubWeekRange(context.start, context.end);
            weekSelect.appendChild(option);
        }
        // With no events this selects Round 1. Once event data appears, the latest
        // populated club week becomes the default while all intervening washout
        // weeks remain available as zero-entry weeks.
        weekSelect.value = lastMarker;
        updateWeekSummary();
    }
    function updateWeekSummary() {
        if (!weekSummary || !(weekSelect === null || weekSelect === void 0 ? void 0 : weekSelect.value))
            return;
        const context = weekContextForThursday(weekSelect.value);
        const earlier = DUCK_EVENTS.filter(event => event.date < context.start).length;
        const entering = DUCK_EVENTS.filter(event => event.date >= context.start && event.date <= context.end).length;
        const future = DUCK_EVENTS.filter(event => event.date > context.end).length;
        weekSummary.textContent = `${entering} new duck${entering === 1 ? "" : "s"} • ${earlier + entering} in pond`;
    }
    async function loadSelectedWeek({ assetsReady = false } = {}) {
        const thursday = (weekSelect === null || weekSelect === void 0 ? void 0 : weekSelect.value) || "";
        if (!thursday) {
            status.textContent = "Choose a week first.";
            return;
        }
        const context = weekContextForThursday(thursday);
        selectedWeekContext = context;
        if (!assetsReady) {
            const ready = await ensureAssetsForWeek(context, { showOverlay: true });
            if (!ready)
                return;
        }
        resetPond();
        // resetPond increments the cancellation token, so capture the fresh value afterwards.
        const loadToken = dateRangeLoadToken;
        selectedWeekContext = context;
        const events = [...DUCK_EVENTS].sort((a, b) => a.date.localeCompare(b.date) || a.id.localeCompare(b.id));
        const earlierEvents = events.filter(event => event.date < context.start);
        const weekEvents = events.filter(event => event.date >= context.start && event.date <= context.end);
        const pondEvents = events.filter(event => event.date <= context.end);
        const leaderboard = leaderboardForEvents(pondEvents);
        const activeLeader = leaderboardHasActiveLeader(leaderboard);
        currentLeaderPlayerIds = new Set(activeLeader
            ? leaderboard.filter(entry => entry.rank === 1).map(entry => entry.player.id)
            : []);
        for (const event of earlierEvents) {
            const player = playerById(event.playerId);
            if (!player)
                continue;
            makePlayerDuck(player, event, { instant: true, point: distributedPoint() });
        }
        showLeaderboardScoreboard();
        status.textContent = `${earlierEvents.length} earlier ducks are already in the pond. ${weekEvents.length} ducks from ${formatClubDate(context.start)}–${formatClubDate(context.end)} will enter via the pier.`;
        for (let index = 0; index < weekEvents.length; index++) {
            if (loadToken !== dateRangeLoadToken)
                return;
            const event = weekEvents[index];
            const player = playerById(event.playerId);
            if (!player)
                continue;
            const duck = makePlayerDuck(player, event, { instant: false });
            if (!duck)
                continue;
            showEntrantScoreboard(player, event, index + 1, weekEvents.length);
            status.textContent = `${displayPlayerName(player)} entering (${index + 1}/${weekEvents.length}) • ${formatClubDate(event.date)} • ${event.duckType}.`;
            await new Promise(resolveSplash => {
                let resolved = false;
                const finish = () => {
                    if (resolved)
                        return;
                    resolved = true;
                    resolveSplash();
                };
                animateEntry(duck, null, { onSplash: finish });
                // Defensive fallback only; normal progression is driven by the actual splash hook.
                setTimeout(finish, 6200);
            });
            if (loadToken !== dateRangeLoadToken)
                return;
            if (index < weekEvents.length - 1) {
                const nextEvent = weekEvents[index + 1];
                const nextPlayer = playerById(nextEvent.playerId);
                showEntrantScoreboard(nextPlayer, nextEvent, index + 2, weekEvents.length);
                await sleep(500);
            }
        }
        if (loadToken !== dateRangeLoadToken)
            return;
        showLeaderboardScoreboard();
        status.textContent = `${formatClubDate(context.start)}–${formatClubDate(context.end)} loaded. ${pondEvents.length} cumulative ducks are now represented in the pond.`;
        enableSnakeEvent();
        enableRandomFights();
        prewarmCricketPresentation();
        cricketChallengeReady = true;
        cricketRefreshChallengeTrigger();
    }
    function disposeDuck(duck) {
        if (!duck)
            return;
        clearTimeout(duck._roamTimer);
        clearTimeout(duck._moodTimer);
        clearTimeout(duck._blinkTimer);
        clearTimeout(duck._blinkReturnTimer);
        clearTimeout(duck._doubleBlinkTimer);
        clearTimeout(duck._doubleBlinkReturnTimer);
        clearTimeout(duck._idleWingTimer);
        clearTimeout(duck._idleWingEndTimer);
        if (duck._walkTimer)
            clearInterval(duck._walkTimer);
        if (duck._moveFrame)
            cancelAnimationFrame(duck._moveFrame);
        if (duck._entryFrame)
            cancelAnimationFrame(duck._entryFrame);
        duck.getAnimations().forEach(animation => animation.cancel());
        if (duck.dataset.motionState === "swimming") {
            activeSwimmers = Math.max(0, activeSwimmers - 1);
        }
        const id = Number(duck.dataset.duckId);
        ducks.delete(id);
        for (const key of [...collisionPairs.keys()]) {
            if (key.startsWith(`${id}:`) || key.endsWith(`:${id}`))
                collisionPairs.delete(key);
        }
        duck.remove();
    }
    function resetPond() {
        stopLeaderboardRotation();
        closeLeaderboardPanel(false);
        hideCricketLandscapeNotice();
        dateRangeLoadToken++;
        disableSnakeEvent();
        disableRandomFights();
        for (const duck of [...ducks.values()])
            disposeDuck(duck);
        duckLayer.replaceChildren();
        splashLayer.replaceChildren();
        ducks.clear();
        nextDuckId = 1;
        activeSwimmers = 0;
        collisionPairs.clear();
        hidePlayerStats();
        nextGlobalCollisionReactionAt = performance.now() + 3000 + Math.random() * 4000;
        nextGlobalIdleWingAt = 0;
        currentLeaderPlayerIds = new Set();
        cricketChallengeReady = false;
        updateCounts();
        destinationMarker.hidden = true;
        status.textContent = "Pond reset.";
    }
    if (weekSelect)
        weekSelect.addEventListener("change", () => {
            updateWeekSummary();
            loadSelectedWeek().then(() => enterTvDisplayMode());
        });
    liveScoreboard.addEventListener("click", () => {
        if (scoreboardMode === "cricket") return;
        renderScoreboardPanel();
        scoreboardPanel.hidden = false;
        liveScoreboard.setAttribute("aria-expanded", "true");
        panelLeaderboard.scrollTop = 0;
        closeScoreboard.focus();
    });
    closeScoreboard.addEventListener("click", () => closeLeaderboardPanel());
    document.addEventListener("keydown", event => {
        if (event.key === "Escape" && scoreboardPanel && !scoreboardPanel.hidden)
            closeLeaderboardPanel();
    });
    if (closePlayerStats) {
        closePlayerStats.addEventListener("click", event => {
            event.stopPropagation();
            hidePlayerStats();
        });
    }
    function gangnamSetPosition(xPct, yPct) {
        if (!gangnamPerformer)
            return;
        gangnamPerformer.style.left = `${xPct}%`;
        gangnamPerformer.style.top = `${yPct}%`;
    }
    function gangnamDanceImage(stack, className, src) {
        const img = document.createElement("img");
        img.className = `gangnam-dance-layer ${className}`;
        img.src = src;
        img.alt = "";
        stack.appendChild(img);
        return img;
    }
    function buildGangnamPerformer() {
        if (!gangnamPerformer)
            return;
        gangnamPerformer.replaceChildren();
        gangnamPerformer.className = "gangnam-performer";
        gangnamPerformer.dataset.presentation = "male";
        gangnamPerformer.dataset.featherTone = "yellow";
        gangnamPerformer.dataset.duckType = "standard";
        gangnamPerformer.dataset.idleFace = "neutral";
        gangnamPerformer.dataset.hair = "none";
        gangnamPerformer.dataset.headwear = "none";
        gangnamPerformer.dataset.clubRole = "player";
        gangnamPerformer.dataset.roles = "";
        gangnamPerformer.dataset.isLeader = "false";
        gangnamPerformer.dataset.swimAccessory = "none";
        gangnamPerformer.dataset.eyewear = "none";
        const travis = PLAYER_PROFILES.find(player => String(player.name || "").trim().toLowerCase() === "travis lee");
        if (travis) {
            gangnamPerformer.dataset.presentation = travis.presentation === "female" ? "female" : "male";
            gangnamPerformer.dataset.hair = travis.hair || "none";
        }
        const visual = document.createElement("span");
        visual.className = "duck-visual";
        gangnamPerformer.appendChild(visual);
        buildEntryVisual(gangnamPerformer, 2);
        const stack = gangnamPerformer.querySelector(".entry-stack");
        if (!stack)
            return;
        gangnamDanceImage(stack, "gangnam-leg-rear", "assets/gangnam/RearLegGangnam.png");
        gangnamDanceImage(stack, "gangnam-wing-rear", "assets/gangnam/RearWingGangnam.png");
        gangnamDanceImage(stack, "gangnam-leg-front", "assets/gangnam/FrontLegGangnam.png");
        gangnamDanceImage(stack, "gangnam-wing-front", "assets/gangnam/FrontWingGangnam.png");
        gangnamDanceImage(stack, "gangnam-wing-hip", "assets/gangnam/HipWingGangnam.png");
        gangnamDanceImage(stack, "gangnam-aviators", "assets/gangnam/GlassesWalkingAviators.png");
    }
    function applyGangnamPose(phase) {
        if (!gangnamPerformer)
            return;
        gangnamPerformer.classList.toggle("is-lasso", phase === 2);
        gangnamPerformer.classList.toggle("is-hip", phase === 1);
    }
    function gangnamTogglePoseLoop() {
        clearInterval(gangnamPoseTimer);
        gangnamPosePhase = 0;
        applyGangnamPose(gangnamPosePhase);
        const phases = [0, 1, 0, 2];
        gangnamPoseTimer = setInterval(() => {
            if (!gangnamActive || !gangnamPerformer || gangnamPerformer.hidden)
                return;
            gangnamPosePhase = (gangnamPosePhase + 1) % phases.length;
            applyGangnamPose(phases[gangnamPosePhase]);
        }, 1180);
    }
    function gangnamSetTravelLegs(enabled) {
        if (!gangnamPerformer)
            return;
        gangnamPerformer.classList.toggle("is-travelling", enabled);
        if (!enabled) {
            clearInterval(gangnamWalkTimer);
            gangnamWalkTimer = null;
            setWalkFrame(gangnamPerformer, 2);
            return;
        }
        clearInterval(gangnamWalkTimer);
        let step = 1;
        setWalkFrame(gangnamPerformer, step);
        gangnamWalkTimer = setInterval(() => {
            if (!gangnamActive || !gangnamPerformer || gangnamPerformer.hidden)
                return;
            step = step === 1 ? 2 : step === 2 ? 3 : 1;
            setWalkFrame(gangnamPerformer, step);
        }, 155);
    }
    function gangnamAnimateTo(xPct, yPct, duration) {
        if (!gangnamPerformer)
            return Promise.resolve();
        const fromLeft = gangnamPerformer.style.left || `${xPct}%`;
        const fromTop = gangnamPerformer.style.top || `${yPct}%`;
        const animation = gangnamPerformer.animate([
            { left: fromLeft, top: fromTop },
            { left: `${xPct}%`, top: `${yPct}%` }
        ], { duration, easing: "linear", fill: "forwards" });
        return animation.finished.catch(() => { }).then(() => gangnamSetPosition(xPct, yPct));
    }
    async function runGangnamEvent() {
        if (TV_BROWSER)
            return;
        const fallbackSongMs = 20500;
        const breakdownAtMs = 10450;
        const pierLassoHoldMs = 720;
        const pierHipShuffleMs = 1050;
        if (gangnamActive || !gangnamPerformer || !gangnamDoorCavity)
            return;
        gangnamActive = true;
        if (world)
            world.classList.add("gangnam-running");
        // v0.159: this is the only point where the heavy Gangnam stage enters rendering.
        if (gangnamStage)
            gangnamStage.classList.add("is-active");
        hidePlayerStats();
        cancelArmedFight({ resumeScoot: false });
        const oldMaster = pondAudioMaster ? pondAudioMaster.gain.value : null;
        if (pondAudioMaster)
            pondAudioMaster.gain.value = 0;
        buildGangnamPerformer();
        gangnamPerformer.hidden = false;
        gangnamPerformer.style.opacity = "0";
        gangnamPerformer.classList.remove("is-reversed", "is-lasso", "is-hip", "is-on-pier", "is-travelling");
        gangnamDoorCavity.classList.add("is-open");
        // v0.156: verandah performer keeps the v0.155 position, with corrected Gangnam assets and a synced rear-arm bounce. Under the verandah he now
        // uses normal walking legs by default, reserving the Gangnam legs for a single lasso beat.
        gangnamSetPosition(64.55, 38.09);
        try {
            gangnamMusic = new Audio("assets/sounds/gangam-style-avc.mp3");
            gangnamMusic.preload = "auto";
            gangnamMusic.volume = 0.92;
            gangnamMusic.currentTime = 0;
            await gangnamMusic.play().catch(() => { });
            // Verandah section: travel with the normal walking legs, briefly hit the
            // lasso using the Gangnam stance, then resume normal walking back and into the door.
            gangnamPerformer.style.opacity = "1";
            gangnamSetTravelLegs(true);
            await gangnamAnimateTo(71.7, 37.99, 2550);
            gangnamSetTravelLegs(false);
            applyGangnamPose(2);
            await sleep(720);
            applyGangnamPose(0);
            gangnamPerformer.classList.add("is-reversed");
            gangnamSetTravelLegs(true);
            await gangnamAnimateTo(57.2, 37.99, 3150);
            // Turn back towards the door and keep walking while returning to it.
            gangnamPerformer.classList.remove("is-reversed");
            const elapsedBeforeDoor = gangnamMusic && Number.isFinite(gangnamMusic.currentTime)
                ? gangnamMusic.currentTime * 1000
                : 5700;
            const returnToDoorMs = Math.max(1300, breakdownAtMs - elapsedBeforeDoor - 620);
            await gangnamAnimateTo(64.65, 38.09, returnToDoorMs);
            gangnamSetTravelLegs(false);
            gangnamPerformer.style.opacity = "0";
            // Stay in the doorway during the breakdown, then close it just before
            // the separate performance duck reappears on the pier.
            const elapsedAtDoor = gangnamMusic && Number.isFinite(gangnamMusic.currentTime)
                ? gangnamMusic.currentTime * 1000
                : breakdownAtMs - 350;
            const breakdownWaitMs = Math.max(260, breakdownAtMs - elapsedAtDoor);
            await sleep(breakdownWaitMs);
            gangnamDoorCavity.classList.remove("is-open");
            // Pier section: normal hero walking-duck size, facing right. Travel uses
            // the normal walking legs, with a slight move upward/away along the pier.
            gangnamPerformer.classList.remove("is-reversed", "is-lasso", "is-hip");
            gangnamPerformer.classList.add("is-on-pier");
            gangnamSetPosition(-8.5, 76.45);
            gangnamPerformer.style.opacity = "1";
            gangnamSetTravelLegs(true);
            const songDurationMs = gangnamMusic && Number.isFinite(gangnamMusic.duration)
                ? Math.round(gangnamMusic.duration * 1000)
                : fallbackSongMs;
            const elapsedOnPier = gangnamMusic && Number.isFinite(gangnamMusic.currentTime)
                ? gangnamMusic.currentTime * 1000
                : breakdownAtMs;
            const pierBudgetMs = Math.max(4600, songDurationMs - elapsedOnPier - 80);
            const performanceHoldMs = pierLassoHoldMs + pierHipShuffleMs;
            const travellingBudgetMs = Math.max(3000, pierBudgetMs - performanceHoldMs);
            const outwardMs = Math.round(travellingBudgetMs * 0.47);
            const returnMs = Math.max(1700, travellingBudgetMs - outwardMs);
            await gangnamAnimateTo(31.0, 72.0, outwardMs);
            // Stop at the far end: switch from walking legs to the corrected dance
            // stance, hit the lasso, then do the hands-on-hips sideways shuffle.
            gangnamSetTravelLegs(false);
            clearInterval(gangnamPoseTimer);
            gangnamPoseTimer = null;
            applyGangnamPose(2);
            await sleep(pierLassoHoldMs);
            applyGangnamPose(1);
            await gangnamAnimateTo(33.0, 71.7, Math.round(pierHipShuffleMs * .5));
            await gangnamAnimateTo(30.4, 72.05, Math.round(pierHipShuffleMs * .5));
            applyGangnamPose(0);
            // Turn around, restore normal walking legs and travel back down/out.
            gangnamPerformer.classList.add("is-reversed");
            gangnamSetTravelLegs(true);
            gangnamTogglePoseLoop();
            await gangnamAnimateTo(-11.5, 76.45, returnMs);
            gangnamSetTravelLegs(false);
            const remaining = gangnamMusic && Number.isFinite(gangnamMusic.duration)
                ? Math.max(0, (gangnamMusic.duration - gangnamMusic.currentTime) * 1000)
                : 0;
            if (remaining > 20)
                await sleep(Math.min(remaining, 700));
        }
        finally {
            clearInterval(gangnamPoseTimer);
            gangnamPoseTimer = null;
            clearInterval(gangnamWalkTimer);
            gangnamWalkTimer = null;
            if (gangnamMusic) {
                try {
                    gangnamMusic.pause();
                    gangnamMusic.currentTime = 0;
                }
                catch (_a) { }
            }
            gangnamMusic = null;
            gangnamDoorCavity.classList.remove("is-open");
            gangnamPerformer.hidden = true;
            gangnamPerformer.classList.remove("is-on-pier", "is-reversed", "is-lasso", "is-hip", "is-travelling");
            gangnamPerformer.replaceChildren();
            if (pondAudioMaster && oldMaster != null)
                pondAudioMaster.gain.value = oldMaster;
            if (world)
                world.classList.remove("gangnam-running");
            // Return normal pond play to a render tree with no Gangnam stage at all.
            if (gangnamStage)
                gangnamStage.classList.remove("is-active");
            gangnamActive = false;
        }
    }
    if (gangnamDoorHotspot) {
        gangnamDoorHotspot.addEventListener("click", event => {
            event.preventDefault();
            event.stopPropagation();
            if (TV_BROWSER)
                return;
            const now = performance.now();
            const doubleTap = now - gangnamDoorTapAt <= 420;
            gangnamDoorTapAt = now;
            if (doubleTap) {
                gangnamDoorTapAt = 0;
                void runGangnamEvent();
            }
        });
    }
    function touchDistance(a, b) {
        return Math.hypot(b.clientX - a.clientX, b.clientY - a.clientY);
    }
    function touchMidpoint(a, b) {
        return {
            x: (a.clientX + b.clientX) / 2,
            y: (a.clientY + b.clientY) / 2
        };
    }
    function startPondPinch(event) {
        if (!mobilePondEnabled() || event.touches.length !== 2)
            return;
        const rect = scene.getBoundingClientRect();
        const midpoint = touchMidpoint(event.touches[0], event.touches[1]);
        pinchState = {
            startDistance: Math.max(1, touchDistance(event.touches[0], event.touches[1])),
            startZoom: mobileUserZoom,
            worldX: (scene.scrollLeft + (midpoint.x - rect.left)) / worldScale,
            worldY: (scene.scrollTop + (midpoint.y - rect.top)) / worldScale,
            lastAppliedZoom: mobileUserZoom
        };
        event.preventDefault();
    }
    function movePondPinch(event) {
        if (!pinchState || event.touches.length !== 2 || !mobilePondEnabled())
            return;
        event.preventDefault();
        const distance = Math.max(1, touchDistance(event.touches[0], event.touches[1]));
        const requested = pinchState.startZoom * (distance / pinchState.startDistance);
        const nextZoom = Math.max(MOBILE_USER_ZOOM_MIN, Math.min(MOBILE_USER_ZOOM_MAX, requested));
        // Do not reflow for sub-pixel finger jitter. Each accepted update only
        // changes the transform/stage dimensions and scroll position; it never
        // rebuilds ducks, effects, timers, listeners or the preload queue.
        if (Math.abs(nextZoom - pinchState.lastAppliedZoom) < 0.015)
            return;
        mobileUserZoom = nextZoom;
        pinchState.lastAppliedZoom = nextZoom;
        const rect = scene.getBoundingClientRect();
        const midpoint = touchMidpoint(event.touches[0], event.touches[1]);
        applyWorldScale({
            preserveWorldPoint: {
                worldX: pinchState.worldX,
                worldY: pinchState.worldY,
                viewportX: midpoint.x - rect.left,
                viewportY: midpoint.y - rect.top
            }
        });
    }
    function endPondPinch(event) {
        if (!pinchState)
            return;
        if (event.touches.length < 2)
            pinchState = null;
    }
    // On mobile iPhone/iPad, two-finger gestures over the pond are handled
    // by the app rather than magnifying Safari's visual viewport. Native Safari
    // pinch was capable of multiplying compositor/tile memory for this already
    // transformed, animated scene until WebKit killed and reloaded the page.
    scene.addEventListener("touchstart", startPondPinch, { passive: false });
    scene.addEventListener("touchmove", movePondPinch, { passive: false });
    scene.addEventListener("touchend", endPondPinch, { passive: true });
    scene.addEventListener("touchcancel", endPondPinch, { passive: true });
    if (mobilePondToggle) {
        mobilePondToggle.addEventListener("click", () => {
            mobilePondExpanded = !mobilePondExpanded;
            document.body.classList.toggle("pond-focus-mode", mobilePondExpanded);
            mobilePondToggle.setAttribute("aria-pressed", String(mobilePondExpanded));
            mobilePondToggle.textContent = mobilePondExpanded ? "Normal View" : "Expand Pond";
            applyWorldScale();
        });
    }
    if (mobileZoomReset) {
        mobileZoomReset.addEventListener("click", () => {
            mobileUserZoom = 1;
            pinchState = null;
            applyWorldScale();
        });
    }
    scene.addEventListener("scroll", updateLandscapeScrollHints, { passive: true });
    if (closeFacebookBrowserNotice) {
        closeFacebookBrowserNotice.addEventListener("click", () => {
            sessionStorage.setItem("duckPondSocialBrowserNoticeDismissed", "1");
            facebookBrowserNotice.hidden = true;
        });
    }
    updateFacebookBrowserNotice();
    let resizeFrame = null;
    let orientationTimer = null;
    let lastLayoutWidth = document.documentElement.clientWidth;
    function handleViewportChange(force = false) {
        updateCricketLandscapeNotice();
        // Only layout-width changes are allowed to rescale the world. Safari's
        // visualViewport resize stream is intentionally ignored: browser chrome
        // motion and native pinch can emit dozens of events while the page layout
        // itself is unchanged.
        const layoutWidth = document.documentElement.clientWidth;
        if (!force && Math.abs(layoutWidth - lastLayoutWidth) < 2)
            return;
        lastLayoutWidth = layoutWidth;
        if (resizeFrame)
            cancelAnimationFrame(resizeFrame);
        resizeFrame = requestAnimationFrame(() => applyWorldScale());
    }
    window.addEventListener("resize", () => handleViewportChange(false), { passive: true });
    window.addEventListener("orientationchange", () => {
        if (orientationTimer)
            clearTimeout(orientationTimer);
        orientationTimer = setTimeout(() => {
            mobileUserZoom = 1;
            pinchState = null;
            handleViewportChange(true);
            updateLandscapeScrollHints();
            updateFacebookBrowserNotice();
        }, 180);
    }, { passive: true });
    function showStartupFailure(error) {
        console.error("Duck Pond startup failed", error);
        setWeekSelectEnabled(false);
        if (loadingOverlay) {
            loadingOverlay.hidden = false;
            loadingOverlay.classList.remove("loading-complete");
            loadingOverlay.classList.add("loading-failed");
        }
        if (loadingTitle)
            loadingTitle.textContent = "Pond failed to start";
        if (loadingProgress)
            loadingProgress.textContent = "Reload to retry";
        if (status)
            status.textContent = `Pond startup error: ${(error === null || error === void 0 ? void 0 : error.message) || error || "Unknown error"}`;
    }
    setInterval(prestigeTrailTick, 170);
    try {
        if (TV_DISPLAY_BROWSER) {
            enterTvDisplayMode();
            if (loadingOverlay) {
                loadingOverlay.hidden = false;
                loadingOverlay.classList.remove("loading-complete", "loading-failed");
            }
            if (loadingTitle)
                loadingTitle.textContent = "Loading pond…";
            if (loadingProgress)
                loadingProgress.textContent = "0%";
        }
        applyWorldScale();
        updateCounts();
        setWeekSelectEnabled(false);
        loadProductionData()
            .then(() => {
            populateWeekSelect();
            return initialiseProductionAssets();
        })
            .catch(showStartupFailure);
    }
    catch (error) {
        showStartupFailure(error);
    }
    window.addEventListener("load", applyWorldScale, { once: true });
})();
