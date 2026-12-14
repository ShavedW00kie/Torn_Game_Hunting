// ==UserScript==
// @name         Torn Game Hunting - Russian Roulette Monitor & Filter (FFScouter aware)
// @namespace    https://github.com/ShavedW00kie/
// @version      1.5.1
// @description  Event-driven Russian Roulette lobby filter and winner monitor for Torn.com. FFScouter-aware, TornPDA-friendly, no automated game actions.
// @author       ShavedW00kie (Torn: ThaWookie [2954173] )
// @license      BSD-3-Clause
// @homepageURL  https://github.com/ShavedW00kie
// @downloadURL  https://gist.githubusercontent.com/ShavedW00kie/fd414d7498a01308ef65a8f997a77301/raw/TornGameHunting.user.js
// @updateURL    https://gist.githubusercontent.com/ShavedW00kie/fd414d7498a01308ef65a8f997a77301/raw/TornGameHunting.user.js
// @match        https://www.torn.com/*
// @grant        GM_getValue
// @grant        GM_setValue
// @grant        GM_deleteValue
// @grant        GM_addStyle
// @grant        GM_registerMenuCommand
// @grant        GM_info
// @run-at       document-start
// @noframes
// ==/UserScript==

/*
 * Torn Game Hunting - Russian Roulette Monitor & Filter
 * Version 1.5.1
 *
 * BSD-3-Clause License
 *
 * Copyright (c) 2026 ShavedW00kie
 * All rights reserved.
 *
 * Redistribution and use in source and binary forms, with or without
 * modification, are permitted provided that the following conditions are met:
 *
 * 1. Redistributions of source code must retain the above copyright notice,
 *    this list of conditions and the following disclaimer.
 *
 * 2. Redistributions in binary form must reproduce the above copyright notice,
 *    this list of conditions and the following disclaimer in the documentation
 *    and/or other materials provided with the distribution.
 *
 * 3. Neither the name of the copyright holder nor the names of its
 *    contributors may be used to endorse or promote products derived from
 *    this software without specific prior written permission.
 *
 * THIS SOFTWARE IS PROVIDED BY THE COPYRIGHT HOLDERS AND CONTRIBUTORS "AS IS"
 * AND ANY EXPRESS OR IMPLIED WARRANTIES, INCLUDING, BUT NOT LIMITED TO, THE
 * IMPLIED WARRANTIES OF MERCHANTABILITY AND FITNESS FOR A PARTICULAR PURPOSE
 * ARE DISCLAIMED. IN NO EVENT SHALL THE COPYRIGHT HOLDER OR CONTRIBUTORS BE
 * LIABLE FOR ANY DIRECT, INDIRECT, INCIDENTAL, SPECIAL, EXEMPLARY, OR
 * CONSEQUENTIAL DAMAGES (INCLUDING, BUT NOT LIMITED TO, PROCUREMENT OF
 * SUBSTITUTE GOODS OR SERVICES; LOSS OF USE, DATA, OR PROFITS; OR BUSINESS
 * INTERRUPTION) HOWEVER CAUSED AND ON ANY THEORY OF LIABILITY, WHETHER IN
 * CONTRACT, STRICT LIABILITY, OR TORT (INCLUDING NEGLIGENCE OR OTHERWISE)
 * ARISING IN ANY WAY OUT OF THE USE OF THIS SOFTWARE, EVEN IF ADVISED OF THE
 * POSSIBILITY OF SUCH DAMAGE.
 */

(async function (GM_info) {
    "use strict";
if (window.top!==window.self || !/^https:\/\/(www\.)?torn\.com$/.test(location.origin) || !(location.hostname==='www.torn.com')) return;

    /* ============================================================
     * 1. CORE CONSTANTS / DEBUGGER
     * ============================================================ */

    const SCRIPT_NAME = "Torn Game Hunting - Russian Roulette Monitor & Filter (FFScouter aware)";
    const SCRIPT_VERSION = "1.5.1";
    const STORAGE_KEY = "tgh_settings_v2";
    const STYLE_ID = "tgh-style-v150";
    const PROFILE_SELECTOR = 'a[href*="XID="], a[href*="profiles.php"], a[href*="profile.php"]';
    const OWN_UI_SELECTOR = '[data-tgh-ui="1"]';
    const MAX_SAFE_FILTER = 999_999_999_999_999;

    const MyDebug = initializeModularDebugger(GM_info.script.name);
/* W00kie Command Deck 1.0.0 | Client 1.0.0 | Debugger 1.0.5 | Donation UI 1.4 (inline tip) | API Master Codex 1.0.1 | Usage Guide 1.0.1 | OpenAPI 6.24.1 */
/* Local lifecycle for the host. Only public capabilities cross the DOM. */
let wd=null, wdShared=false, wdSlot=null, wdTip=null;
function wdLocal(target) {
    if (target) wdSlot = target;
    if (wdShared || !wdSlot) {wdTip?.remove();return;}
    if (!wdTip) wdTip = deckSupport('rr');
    if (wdTip.parentNode!==wdSlot) wdSlot.append(wdTip);
    return wdTip;
}
function wdJoin(render, info, change) {
    if(wd){wd.refresh();return;}
    wd=createDeckClient('rr', MyDebug, render, joined=>{
        wdShared=joined;wdLocal();change?.(joined);
    },info);
}
function wdRemove(){
    wd?.destroy();wd=null;wdShared=false;wdTip?.remove();wdSlot=null;
}
function wdReport(ok) {
    if(!wd?.mounted)return;
    const msg=document.querySelector('#wdc-host .wdc-status');
    if(msg){msg.textContent=ok?'Settings saved':'Could not save. Check storage.';msg.classList.toggle('wdc-warn',!ok);}
}
function wdActive(){
    return !document.hidden && (typeof document.hasFocus!=='function'||document.hasFocus());
}

/* W00kie Command Deck client 1.0.0 | BSD-3-Clause | ShavedW00kie
 * An owner offers its existing settings element on the current route.
 * Events have no payload. No settings, authentication or network operations via events. */
function createDeckClient(id, debug, provide, after, describe) {
    "use strict";
    if(!/^[a-z][a-z0-9-]{0,23}$/.test(id))throw TypeError('Invalid Deck client ID');
    const doc = document, marker = doc.createElement("span");
    const findHub = () => doc.getElementById("wdc-host");
    marker.hidden = true;
    marker.dataset.wdcClient = id;
    marker.dataset.wdcProtocol = "1";
    let node, origin, restore, host, claimed = false, ownDebug, opened = false, busy = false;
    const send = name => marker.dispatchEvent(new Event("wdc:" + name, {bubbles:true}));
    function release() {
        if (!node) return;
        const old = node;
        node = null;
        try {
            delete old.dataset.wdcPanel;
            if (origin?.parentNode?.isConnected) origin.replaceWith(old);
            else if (!old.isConnected || old.closest("#wdc-host")) doc.body.append(old);
            origin?.remove();
            restore?.();
        } finally {
            origin = restore = null;
            ownDebug?.remove();
            ownDebug = null;
            delete marker.dataset.wdcMounted;
            opened = false;
        }
    }
    function attach() {
        if (busy) return;
        const hub = findHub();
        const slot = hub?.querySelector('[data-wdc-slot="' + id + '"]');
        const valid = hub?.dataset.wdcHub === "1" && hub.parentNode === doc.body && marker.isConnected &&
            marker.dataset.wdcProtocol==='1' && !!hub.querySelector('[data-wdc-owner-tools]');
        if (!valid || !slot || node && !slot.contains(node)) release();
        if (claimed !== valid || host !== hub) {
            host = hub; claimed = !!valid;
            marker.toggleAttribute('data-wdc-joined', claimed);
            after?.(claimed);
        }
        if (!valid || !slot || node) return;
        busy = true;
        try {
            const item = provide();
            if (!item || !item.panel || item.panel.ownerDocument !== doc || item.panel.contains(hub)) return;
            node = item.panel;
            restore = item.restore;
            if (node.parentNode) {
                origin = doc.createComment('Settings return point');
                node.before(origin);
            }
            node.dataset.wdcPanel = id;
            slot.append(node);
            item.show?.();
            const bar = hub.querySelector('[data-wdc-owner-tools]');
            if (bar) {
                ownDebug = deckDebugControls(debug);
                bar.append(ownDebug);
            }
            marker.dataset.wdcMounted = '1';
            opened = true;
        } catch (_) {
            release();
            debug.log({event:'Settings mount failed'},'WARN');
        } finally { busy = false; }
    }
    function publish() {
        if (!doc.body) return;
        if (!marker.isConnected) doc.body.append(marker);
        if (describe) {
            let state;
            try { state = describe(); } catch (_) {}
            if (['session','configured','missing','partial','ready','paused','external'].includes(state) && marker.dataset.wdcAccess !== state)
                marker.dataset.wdcAccess = state;
        }
        attach();
        send("ready");
    }
    function select() {
        if (busy || !findHub() || !marker.isConnected) return false;
        send('select');
        return !!node && opened && node.isConnected;
    }
    function close() { if (!node || busy) return false; send('close'); return !node; }
    const observer = new MutationObserver(records=>{
        if (!marker.isConnected || host !== findHub() || (node && !node.isConnected)) publish();
    });
    function start(){
        if (!doc.body) return;
        if (doc.querySelector('[data-wdc-client="'+id+'"]')) return;
        marker.addEventListener('wdc:layout', attach);
        marker.addEventListener('wdc:query', publish);
        observer.observe(doc.body,{childList:true});
        publish();
    }
    function destroy(){
        doc.removeEventListener('DOMContentLoaded',start);
        observer.disconnect();
        release();
        marker.removeEventListener('wdc:layout',attach);
        marker.removeEventListener('wdc:query',publish);
        marker.remove();
        doc.dispatchEvent(new Event('wdc:removed'));
    }
    if(doc.body) start(); else doc.addEventListener('DOMContentLoaded',start,{once:true});
    return {select,close,refresh:publish,destroy,get active(){return claimed},get mounted(){return !!node}};
}
function deckDebugControls(debug) {
    const group=document.createElement('span');
    group.className='wdc-diag';
    function action(label,call){
        const b=document.createElement('button');
        b.type='button';
        b.textContent=label;
        b.addEventListener('click',function(event){
            if(event.isTrusted) call.call(this);
        });
        group.append(b);
        return b;
    }
    action('View logs',()=>debug.toggleView());
    action('📋 Copy Logs to Clipboard',function(){ void debug.copy(this); });
    return group;
}
function deckPanel(panel, extra) {
    if(!panel) return null;
    const before = [panel.hidden,panel.getAttribute("aria-hidden"),panel.classList.contains('open'),panel.open];
    return {panel,show(){
        panel.hidden=false;
        panel.removeAttribute("aria-hidden");
        if(panel.tagName==='DETAILS')panel.open=true;
        panel.classList.add('open');
        extra?.(true);
    },restore(){
        panel.hidden=before[0];
        if(before[1]!==null)panel.setAttribute('aria-hidden',before[1]);
        if(panel.tagName==='DETAILS')panel.open=before[3];
        panel.classList.toggle('open',before[2]);
        extra?.(false);
    }};
}

// Donation UI Module 1.4, inline in-game option. Real-money control omitted pending permission.
function deckSupport(owner) {
    const tornUserId='2954173';
const tipLink =
    document.createElement("a");

tipLink.href =
    "https://www.torn.com/item.php";

tipLink.target =
    "_blank";

tipLink.rel =
    "noopener noreferrer";

tipLink.className =
    "tw-support-btn tw-torn-tip";

tipLink.title =
    `Opens Items - search "Xanax", ` +
    `tap Send, enter ThaWookie ` +
    `[${tornUserId}]`;

tipLink.setAttribute(
    "aria-label",
    `Send a Xanax tip to ThaWookie ` +
    `[${tornUserId}]`
);

tipLink.textContent =
    "💊 Send a Xanax Tip";
    tipLink.classList.add('wd-tip');
    tipLink.dataset.wdSupport=owner;
    tipLink.style.cssText='display:inline-flex;align-items:center;min-height:36px;color:#a4f1f2;background:#12303a;border:1px solid #366675;border-radius:7px;padding:5px 10px;font:600 13px system-ui;text-decoration:none';
    return tipLink;
}


    function debugLog(level, message, meta = null) {
        MyDebug.log({
            level: String(level || "INFO").toUpperCase(),
            message: String(message || ""),
            meta
        });
    }

    /* ============================================================
     * 2. GM / TORN PDA COMPATIBILITY WRAPPER
     * ============================================================ */

    let mainStyleInjected = false;

    const nativePrefs=typeof PDA_storage!=='undefined'&&PDA_storage?.get&&PDA_storage?.set?PDA_storage:null;
    let nativePrior, nativeQueue=Promise.resolve();
    try{nativePrior=await nativePrefs?.get(STORAGE_KEY,null);}catch{MyDebug.warn({event:'Native storage read failed'});}
    const GMCompat = Object.freeze({
        get(key, fallback) {
            if(key===STORAGE_KEY && nativePrior!=null)return nativePrior;
            try {
                if (typeof GM_getValue === "function") {
                    return GM_getValue(key, fallback);
                }
            } catch (error) {
                debugLog("WARN", "GM_getValue failed; using localStorage fallback.", {
                    key,
                    error: serializeError(error)
                });
            }

            try {
                const raw = localStorage.getItem(`tgh:${key}`);
                return raw === null ? fallback : JSON.parse(raw);
            } catch (error) {
                debugLog("WARN", "localStorage read failed.", {
                    key,
                    error: serializeError(error)
                });
                return fallback;
            }
        },

        set(key, value) {
            if(nativePrefs&&key===STORAGE_KEY){
                const copy={...value};nativePrior=copy;
                nativeQueue=nativeQueue.then(()=>nativePrefs.set(key,copy)).then(ok=>{if(ok===false)throw Error();wdReport(true);}).catch(()=>{
                    wdReport(false);MyDebug.warn({event:'Native save failed'});
                });
                return true;
            }
            try {
                if (typeof GM_setValue === "function") {
                    if(GM_setValue(key,value)===false)throw Error("Storage denied");wdReport(true);
                    return true;
                }
            } catch (error) {
                debugLog("WARN", "GM_setValue failed.", {
                    key,
                    error: serializeError(error)
                });
            }

            try {
                if(typeof GM_setValue==='function'){wdReport(false);return false;}
                localStorage.setItem(`tgh:${key}`, JSON.stringify(value));
                return true;
            } catch (error) {
                debugLog("ERROR", "Unable to persist setting.", {
                    key,
                    error: serializeError(error)
                });
                return false;
            }
        },

        remove(key) {
            try {
                if (typeof GM_deleteValue === "function") {
                    GM_deleteValue(key);
                }
            } catch (error) {
                debugLog("WARN", "GM_deleteValue failed.", {
                    key,
                    error: serializeError(error)
                });
            }

            try {
                localStorage.removeItem(`tgh:${key}`);
            } catch (_) {
                // Storage cleanup is best-effort only.
            }
        },

        addStyle(cssText) {
            if (mainStyleInjected || document.getElementById(STYLE_ID)) {
                mainStyleInjected = true;
                return;
            }

            if (typeof GM_addStyle === "function") {
                try {
                    const styleNode = GM_addStyle(cssText);
                    if (styleNode && styleNode.nodeType === Node.ELEMENT_NODE) {
                        styleNode.id = STYLE_ID;
                    }
                    mainStyleInjected = true;
                    return;
                } catch (error) {
                    debugLog("WARN", "GM_addStyle failed; using style element fallback.", {
                        error: serializeError(error)
                    });
                }
            }

            const style = document.createElement("style");
            style.id = STYLE_ID;
            style.textContent = cssText;
            (document.head || document.documentElement).appendChild(style);
            mainStyleInjected = true;
        },

        registerMenu(label, handler) {
            try {
                if (typeof GM_registerMenuCommand === "function") {
                    GM_registerMenuCommand(label, handler);
                }
            } catch (error) {
                debugLog("WARN", "GM_registerMenuCommand failed.", {
                    label,
                    error: serializeError(error)
                });
            }
        }
    });

    /* ============================================================
     * 3. SETTINGS / LEGACY MIGRATION
     * ============================================================ */

    const DEFAULTS = Object.freeze({
        minFF: 0,
        maxFF: MAX_SAFE_FILTER,
        minStat: 0,
        maxStat: MAX_SAFE_FILTER,
        minBet: 0,
        monitorOn: false,
        requireKnownFF: false,
        requireKnownStats: false,
        showRecentWinners: true,
        testExtractionCount: 8,
        includeFullRowHTML: false
    });

    function coerceBoolean(value, fallback = false) {
        if (typeof value === "boolean") return value;
        if (value === "true" || value === 1 || value === "1") return true;
        if (value === "false" || value === 0 || value === "0") return false;
        return fallback;
    }

    function finiteNumber(value, fallback, min = 0, max = MAX_SAFE_FILTER) {
        const number = Number(value);
        if (!Number.isFinite(number)) return fallback;
        return Math.min(max, Math.max(min, number));
    }

    function sanitizeSettings(raw = {}) {
        const sanitized = {
            minFF: finiteNumber(raw.minFF, DEFAULTS.minFF),
            maxFF: finiteNumber(raw.maxFF, DEFAULTS.maxFF),
            minStat: finiteNumber(raw.minStat, DEFAULTS.minStat),
            maxStat: finiteNumber(raw.maxStat, DEFAULTS.maxStat),
            minBet: finiteNumber(raw.minBet, DEFAULTS.minBet),
            monitorOn: coerceBoolean(raw.monitorOn, DEFAULTS.monitorOn),
            requireKnownFF: coerceBoolean(raw.requireKnownFF, DEFAULTS.requireKnownFF),
            requireKnownStats: coerceBoolean(raw.requireKnownStats, DEFAULTS.requireKnownStats),
            showRecentWinners: coerceBoolean(raw.showRecentWinners, DEFAULTS.showRecentWinners),
            testExtractionCount: finiteNumber(raw.testExtractionCount, DEFAULTS.testExtractionCount, 1, 50),
            includeFullRowHTML: coerceBoolean(raw.includeFullRowHTML, DEFAULTS.includeFullRowHTML)
        };

        if (sanitized.minFF > sanitized.maxFF) {
            [sanitized.minFF, sanitized.maxFF] = [sanitized.maxFF, sanitized.minFF];
        }

        if (sanitized.minStat > sanitized.maxStat) {
            [sanitized.minStat, sanitized.maxStat] = [sanitized.maxStat, sanitized.minStat];
        }

        return sanitized;
    }

    function migrateLegacySettings() {
        const missing = `__tgh_missing_${Date.now()}__`;
        const legacyMap = {
            minFF: "gh_minFF",
            maxFF: "gh_maxFF",
            minStat: "gh_minStat",
            maxStat: "gh_maxStat",
            minBet: "gh_minBet",
            monitorOn: "gh_monitorOn",
            requireKnownFF: "gh_requireKnownFF",
            testExtractionCount: "gh_testExtractionCount",
            includeFullRowHTML: "gh_includeFullRowHTML"
        };

        const migrated = {};
        let foundLegacy = false;

        for (const [newKey, oldKey] of Object.entries(legacyMap)) {
            const value = GMCompat.get(oldKey, missing);
            if (value !== missing) {
                migrated[newKey] = value;
                foundLegacy = true;
            }
        }

        // Legacy fields are untouched for rollback. The previous key is never read.
        if (!foundLegacy) {
            return null;
        }

        const result = sanitizeSettings({ ...DEFAULTS, ...migrated });
        GMCompat.set(STORAGE_KEY, result);

        for (const oldKey of Object.values(legacyMap)) {
            void oldKey; // Retain previous settings for rollback.
        }

        debugLog("INFO", "Migrated legacy Game Hunting settings to v2 storage.");
        return result;
    }

    function loadSettings() {
        const stored = GMCompat.get(STORAGE_KEY, null);
        if (stored && typeof stored === "object") {
            return sanitizeSettings(stored);
        }

        return migrateLegacySettings() || { ...DEFAULTS };
    }

    function saveSettings(nextSettings) {
        settings = sanitizeSettings(nextSettings);
        if(!GMCompat.set(STORAGE_KEY, settings)){wdReport(false);return null;}
        return settings;
    }

    let settings = loadSettings();

    /* ============================================================
     * 4. GENERIC HELPERS
     * ============================================================ */

    function serializeError(error) {
        if (!error) return null;
        return {
            name: error.name || "Error",
            message: error.message || String(error),
            stack: error.stack || ""
        };
    }

    function normalizeText(value) {
        return String(value || "")
            .replace(/\u00a0/g, " ")
            .replace(/\s+/g, " ")
            .trim();
    }

    function parseCompactNumber(value) {
        if (value === null || typeof value === "undefined") return Number.NaN;

        let text = normalizeText(value)
            .toLowerCase()
            .replace(/[$€£¥\s,]/g, "");

        if (!text) return Number.NaN;

        const exact = text.match(/^(-?(?:\d+(?:\.\d+)?|\.\d+))([kmbtq]?)$/i);
        if (!exact) return Number.NaN;

        let number = Number(exact[1]);
        const suffix = exact[2].toLowerCase();
        const multipliers = {
            "": 1,
            k: 1e3,
            m: 1e6,
            b: 1e9,
            t: 1e12,
            q: 1e15
        };

        number *= multipliers[suffix] || 1;
        return Number.isFinite(number) ? number : Number.NaN;
    }

    const NUMBER_TOKEN_SOURCE = "([0-9][0-9,]*(?:\\.[0-9]+)?\\s*[kKmMbBtTqQ]?)";

    function extractLabeledNumber(text, labels) {
        const clean = normalizeText(text);
        if (!clean) return Number.NaN;

        for (const label of labels) {
            const escaped = label.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
            const after = new RegExp(`(?:^|\\b)${escaped}\\s*[:=\\-]?\\s*${NUMBER_TOKEN_SOURCE}`, "i");
            const before = new RegExp(`${NUMBER_TOKEN_SOURCE}\\s*${escaped}(?:\\b|$)`, "i");
            const match = clean.match(after) || clean.match(before);
            if (match) {
                const candidate = match[1] || match[0];
                const numberToken = String(candidate).match(/[0-9][0-9,]*(?:\.[0-9]+)?\s*[kKmMbBtTqQ]?/);
                if (numberToken) {
                    const parsed = parseCompactNumber(numberToken[0]);
                    if (Number.isFinite(parsed)) return parsed;
                }
            }
        }

        return Number.NaN;
    }

    function formatCompactNumber(value) {
        if (!Number.isFinite(value)) return "unknown";
        const abs = Math.abs(value);
        const scales = [
            [1e15, "Q"],
            [1e12, "T"],
            [1e9, "B"],
            [1e6, "M"],
            [1e3, "K"]
        ];

        for (const [size, suffix] of scales) {
            if (abs >= size) {
                const scaled = value / size;
                return `${scaled >= 100 ? scaled.toFixed(0) : scaled.toFixed(2).replace(/0+$/, "").replace(/\.$/, "")}${suffix}`;
            }
        }

        return Math.round(value).toLocaleString();
    }

    function isTargetRoute() {
        return /(?:[?&#])sid=russianroulette(?:[&#]|$)/i.test(window.location.href);
    }

    function getContentRoot() {
        return (
            document.querySelector("#mainContainer") ||
            document.querySelector("#content") ||
            document.querySelector('[role="main"]') ||
            document.querySelector("main") ||
            document.body
        );
    }

    function isOwnUi(node) {
        return Boolean(
            node &&
            node.nodeType === Node.ELEMENT_NODE &&
            (node.matches(OWN_UI_SELECTOR) || node.closest(OWN_UI_SELECTOR))
        );
    }

    function extractUserIdFromHref(href = "") {
        if (!href) return null;

        try {
            const url = new URL(href, window.location.origin);
            const xid = url.searchParams.get("XID") || url.searchParams.get("xid");
            if (xid && /^\d+$/.test(xid)) return xid;
        } catch (_) {
            // Continue into regex compatibility path.
        }

        const match = String(href).match(/[?&]XID=(\d+)/i) || String(href).match(/profile(?:s)?\.php[^\d]*(\d+)/i);
        return match ? match[1] : null;
    }

    function isUsableProfileAnchor(anchor) {
        return Boolean(
            anchor &&
            anchor.nodeType === Node.ELEMENT_NODE &&
            anchor.matches(PROFILE_SELECTOR) &&
            !isOwnUi(anchor) &&
            extractUserIdFromHref(anchor.getAttribute("href") || "")
        );
    }

    function findProfileAnchorsInRegion(root) {
        if (!root) return [];

        const result = [];
        if (root.nodeType === Node.ELEMENT_NODE && root.matches(PROFILE_SELECTOR) && isUsableProfileAnchor(root)) {
            result.push(root);
        }

        if (typeof root.querySelectorAll === "function") {
            for (const anchor of root.querySelectorAll(PROFILE_SELECTOR)) {
                if (isUsableProfileAnchor(anchor)) result.push(anchor);
            }
        }

        return result;
    }

    function getDisplayNameFromAnchor(anchor) {
        if (!anchor) return "Unknown";

        const directText = normalizeText(anchor.textContent);
        if (
            directText.length >= 2 &&
            directText.length <= 60 &&
            !/^(?:view\s+)?profile|details|click here$/i.test(directText)
        ) {
            return directText;
        }

        const attributeCandidates = [
            anchor.getAttribute("data-player-name"),
            anchor.getAttribute("data-username"),
            anchor.getAttribute("data-name"),
            anchor.getAttribute("aria-label"),
            anchor.getAttribute("title"),
            anchor.getAttribute("data-original-title")
        ];

        for (const candidate of attributeCandidates) {
            const text = normalizeText(candidate);
            if (text && text.length <= 60 && !/profile|details/i.test(text)) {
                return text;
            }
        }

        const namedChild = anchor.querySelector(".name, .player-name, .username, strong, b, img[alt]");
        if (namedChild) {
            const text = normalizeText(namedChild.alt || namedChild.textContent);
            if (text && text.length <= 60 && !/avatar|profile/i.test(text)) {
                return text;
            }
        }

        let sibling = anchor.previousSibling;
        for (let depth = 0; depth < 4 && sibling; depth += 1) {
            const text = normalizeText(sibling.textContent);
            if (text) {
                const match = text.match(/([A-Za-z0-9_\-\[\] ]{2,40}):?$/);
                if (match && !/bet|pot|wager|stake|profile/i.test(match[1])) {
                    return normalizeText(match[1]);
                }
            }
            sibling = sibling.previousSibling;
        }

        return "Unknown";
    }

    /* ============================================================
     * 5. ROW DISCOVERY
     * ============================================================ */

    function rowCandidateScore(element) {
        if (!element || element === document.body || isOwnUi(element)) return -1;

        const text = normalizeText(element.textContent);
        if (!text || text.length > 1800) return -1;

        const profileCount = findProfileAnchorsInRegion(element).length;
        if (profileCount === 0 || profileCount > 4) return -1;

        let score = 0;
        if (profileCount === 1) score += 3;
        else score += 1;

        if (/\b(?:bet|pot|wager|stake|playing|player|winner|roulette|game)\b/i.test(text)) score += 2;
        if (/[$£€]?\s*\d[\d,.]*\s*[kKmMbBtTqQ]?/.test(text)) score += 1;
        if (/^(?:LI|TR)$/i.test(element.tagName) || element.getAttribute("role") === "row") score += 2;
        if (/game|roulette|player|row|item|entry|match/i.test(element.className || "")) score += 1;

        return score;
    }

    function findRowForAnchor(anchor) {
        if (!anchor || !anchor.isConnected) return null;

        const contentRoot = getContentRoot();
        let element = anchor.parentElement;
        let best = null;
        let bestScore = -1;

        for (let depth = 0; depth < 10 && element && element !== document.body; depth += 1) {
            const score = rowCandidateScore(element);
            if (score > bestScore) {
                best = element;
                bestScore = score;
            }

            if (score >= 6) {
                return element;
            }

            if (element === contentRoot) break;
            element = element.parentElement;
        }

        return best || anchor.closest("li, tr, [role='row']") || anchor.parentElement;
    }

    function collectRowsFromRegion(region) {
        const rows = new Set();
        for (const anchor of findProfileAnchorsInRegion(region)) {
            const row = findRowForAnchor(anchor);
            if (row && !isOwnUi(row)) rows.add(row);
        }
        return rows;
    }

    function getPrimaryAnchor(row) {
        return findProfileAnchorsInRegion(row)[0] || null;
    }

    /* ============================================================
     * 6. FFSCOUTER / STAT / BET EXTRACTION
     * ============================================================ */

    function readDatasetNumber(element, keys) {
        if (!element || !element.dataset) return Number.NaN;
        for (const key of keys) {
            if (Object.prototype.hasOwnProperty.call(element.dataset, key)) {
                const parsed = parseCompactNumber(element.dataset[key]);
                if (Number.isFinite(parsed)) return parsed;
            }
        }
        return Number.NaN;
    }

    function heuristicExtractFFAndStats(container) {
        const result = {
            ff: Number.NaN,
            stats: Number.NaN,
            sources: []
        };

        if (!container) return result;

        try {
            const dataNodes = container.querySelectorAll(
                "[data-ff], [data-ffscore], [data-ff-score], [data-ffscouter], [data-ff-scouter], " +
                "[data-stats], [data-stat], [data-statestimate], [data-stat-estimate]"
            );

            for (const node of dataNodes) {
                if (!Number.isFinite(result.ff)) {
                    const value = readDatasetNumber(node, ["ff", "ffscore", "ffScore", "ffscouter", "ffScouter"]);
                    if (Number.isFinite(value)) {
                        result.ff = value;
                        result.sources.push({ type: "data", field: "ff", value });
                    }
                }

                if (!Number.isFinite(result.stats)) {
                    const value = readDatasetNumber(node, ["stats", "stat", "statestimate", "statEstimate"]);
                    if (Number.isFinite(value)) {
                        result.stats = value;
                        result.sources.push({ type: "data", field: "stats", value });
                    }
                }

                if (Number.isFinite(result.ff) && Number.isFinite(result.stats)) break;
            }

            if (!Number.isFinite(result.ff) || !Number.isFinite(result.stats)) {
                const likelyNodes = container.querySelectorAll(
                    '[class*="ff" i], [class*="stat" i], [title], [aria-label], [data-original-title]'
                );

                for (const node of likelyNodes) {
                    const samples = [
                        normalizeText(node.textContent),
                        normalizeText(node.getAttribute("title")),
                        normalizeText(node.getAttribute("aria-label")),
                        normalizeText(node.getAttribute("data-original-title"))
                    ].filter(Boolean);

                    for (const sample of samples) {
                        if (!Number.isFinite(result.ff)) {
                            const value = extractLabeledNumber(sample, ["FF", "FFScouter", "FF score"]);
                            if (Number.isFinite(value)) {
                                result.ff = value;
                                result.sources.push({ type: "dom", field: "ff", sample: sample.slice(0, 120) });
                            }
                        }

                        if (!Number.isFinite(result.stats)) {
                            const value = extractLabeledNumber(sample, ["stats", "stat", "estimate", "estimated stats", "battle stats"]);
                            if (Number.isFinite(value)) {
                                result.stats = value;
                                result.sources.push({ type: "dom", field: "stats", sample: sample.slice(0, 120) });
                            }
                        }

                        if (Number.isFinite(result.ff) && Number.isFinite(result.stats)) break;
                    }

                    if (Number.isFinite(result.ff) && Number.isFinite(result.stats)) break;
                }
            }

            const rowText = normalizeText(container.textContent);
            if (!Number.isFinite(result.ff)) {
                const value = extractLabeledNumber(rowText, ["FF", "FFScouter", "FF score"]);
                if (Number.isFinite(value)) {
                    result.ff = value;
                    result.sources.push({ type: "row-text", field: "ff" });
                }
            }

            if (!Number.isFinite(result.stats)) {
                const value = extractLabeledNumber(rowText, ["stats", "stat", "estimate", "estimated stats", "battle stats"]);
                if (Number.isFinite(value)) {
                    result.stats = value;
                    result.sources.push({ type: "row-text", field: "stats" });
                }
            }
        } catch (error) {
            debugLog("ERROR", "FF/stat extraction failed.", {
                error: serializeError(error)
            });
        }

        return result;
    }

    function findPotOrBetInRow(row) {
        if (!row) return Number.NaN;

        try {
            const explicitDataNodes = row.querySelectorAll(
                "[data-bet], [data-pot], [data-wager], [data-stake], [data-amount]"
            );

            for (const node of explicitDataNodes) {
                const value = readDatasetNumber(node, ["bet", "pot", "wager", "stake", "amount"]);
                if (Number.isFinite(value)) return value;
            }

            const likelyNodes = row.querySelectorAll(
                '[class*="pot" i], [class*="bet" i], [class*="wager" i], [class*="stake" i], [aria-label], [title]'
            );

            for (const node of likelyNodes) {
                const samples = [
                    normalizeText(node.textContent),
                    normalizeText(node.getAttribute("aria-label")),
                    normalizeText(node.getAttribute("title"))
                ].filter(Boolean);

                for (const sample of samples) {
                    const value = extractLabeledNumber(sample, ["pot", "bet", "wager", "stake", "stakes"]);
                    if (Number.isFinite(value)) return value;
                }
            }

            return extractLabeledNumber(normalizeText(row.textContent), ["pot", "bet", "wager", "stake", "stakes"]);
        } catch (error) {
            debugLog("ERROR", "Bet/pot extraction failed.", {
                error: serializeError(error)
            });
            return Number.NaN;
        }
    }

    /* ============================================================
     * 7. FILTER EVALUATION
     * ============================================================ */

    function evaluateRange(value, minimum, maximum, requireKnown) {
        if (!Number.isFinite(value)) return !requireKnown;
        return value >= minimum && value <= maximum;
    }

    function evaluateRow(row) {
        const anchor = getPrimaryAnchor(row);
        const uid = anchor ? extractUserIdFromHref(anchor.getAttribute("href") || "") : null;
        const displayName = anchor ? getDisplayNameFromAnchor(anchor) : "Unknown";
        const heuristics = heuristicExtractFFAndStats(row);
        const pot = findPotOrBetInRow(row);

        const passFF = evaluateRange(
            heuristics.ff,
            settings.minFF,
            settings.maxFF,
            settings.requireKnownFF
        );

        const passStats = evaluateRange(
            heuristics.stats,
            settings.minStat,
            settings.maxStat,
            settings.requireKnownStats
        );

        const passBet = Number.isFinite(pot)
            ? pot >= settings.minBet
            : settings.minBet <= 0;

        return {
            uid,
            displayName,
            anchor,
            ff: heuristics.ff,
            stats: heuristics.stats,
            pot,
            sources: heuristics.sources,
            passes: passFF && passStats && passBet,
            passFF,
            passStats,
            passBet
        };
    }

    const rowState = new WeakMap();

    function restoreRowDisplay(row, state) {
        if (!row || !state) return;
        if (state.originalInlineDisplay) {
            row.style.display = state.originalInlineDisplay;
        } else {
            row.style.removeProperty("display");
        }
    }

    function applyFilterAppearance(row, meta, state) {
        row.classList.toggle("tgh-filter-miss", !meta.passes);
        row.classList.toggle("tgh-filter-pass", meta.passes);

        if (settings.monitorOn && !meta.passes) {
            row.style.setProperty("display", "none", "important");
        } else {
            restoreRowDisplay(row, state);
        }
    }

    /* ============================================================
     * 8. CONSERVATIVE OUTCOME DETECTION
     * ============================================================ */

    const LOSS_PATTERN = /\b(?:sent to (?:the )?hospital|hospitali[sz]ed|lost(?: the game)?|loser|died|dead|skull|0\s*(?:hp|health))\b/i;
    const WIN_PATTERN = /\b(?:winner|won(?: the game)?|collected|survived|took the pot|wins? the pot)\b/i;

    function detectGameOutcomeForRow(row) {
        if (!row) return null;

        try {
            const signalNodes = row.querySelectorAll(
                '[class*="winner" i], [class*="loser" i], [class*="result" i], [class*="outcome" i], [class*="status" i], img[alt], [title], [aria-label]'
            );

            for (const node of signalNodes) {
                const className = normalizeText(node.className);
                if (/\bwinner\b/i.test(className)) return "won";
                if (/\bloser\b|\blost\b/i.test(className)) return "lost";

                const signal = [
                    node.textContent,
                    node.getAttribute && node.getAttribute("alt"),
                    node.getAttribute && node.getAttribute("title"),
                    node.getAttribute && node.getAttribute("aria-label")
                ]
                    .map(normalizeText)
                    .filter(Boolean)
                    .join(" ");

                const loss = LOSS_PATTERN.test(signal);
                const win = WIN_PATTERN.test(signal);
                if (loss && !win) return "lost";
                if (win && !loss) return "won";
            }

            const text = normalizeText(row.textContent);
            const loss = LOSS_PATTERN.test(text);
            const win = WIN_PATTERN.test(text);

            if (loss && !win) return "lost";
            if (win && !loss) return "won";
        } catch (error) {
            debugLog("ERROR", "Outcome detection failed.", {
                error: serializeError(error)
            });
        }

        return null;
    }

    function makeProfileLink(uid) {
        return `https://www.torn.com/profiles.php?XID=${encodeURIComponent(uid)}`;
    }

    function removeAttackLink(row) {
        const existing = row && row.querySelector(".tgh-attack");
        if (existing) existing.remove();
    }

    function ensureAttackLink(row, meta) {
        if (!row || !meta.uid || !meta.passes) return;
        if (row.querySelector(".tgh-attack")) return;

        const link = document.createElement("a");
        link.className = "tgh-attack";
        link.dataset.tghUi = "1";
        link.href = makeProfileLink(meta.uid);
        link.target = "_blank";
        link.rel = "noopener noreferrer";
        link.title = "Open target profile. Any attack remains a manual action.";
        link.setAttribute("aria-label", `Open ${meta.displayName || "target"} profile for a manual action`);

        const crosshair = document.createElement("span");
        crosshair.className = "tgh-crosshair";
        crosshair.setAttribute("aria-hidden", "true");

        const label = document.createElement("span");
        label.textContent = "ATTACK";

        link.append(crosshair, label);

        if (meta.anchor && meta.anchor.parentElement) {
            meta.anchor.parentElement.insertBefore(link, meta.anchor.nextSibling);
        } else {
            row.appendChild(link);
        }
    }

    /* ============================================================
     * 9. RECENT MATCHING WINNERS - NO TIMERS
     * ============================================================ */

    const recentWinnerNodes = new Map();

    function ensureRecentWinnersPanel() {
        let panel = document.getElementById("tgh-recent-winners");
        if (panel) {
            panel.style.display = settings.showRecentWinners ? "" : "none";
            return panel;
        }

        panel = document.createElement("section");
        panel.id = "tgh-recent-winners";
        panel.dataset.tghUi = "1";
        panel.setAttribute("aria-label", "Recent matching Russian Roulette winners");

        const header = document.createElement("div");
        header.className = "tgh-recent-header";

        const title = document.createElement("strong");
        title.textContent = "Recent Matching Winners";

        const note = document.createElement("span");
        note.textContent = "60s";
        note.title = "Entries expire after 60 seconds";

        header.append(title, note);

        const list = document.createElement("div");
        list.id = "tgh-recent-list";

        panel.append(header, list);
        document.body.appendChild(panel);
        panel.style.display = settings.showRecentWinners ? "" : "none";
        return panel;
    }

    function addRecentWinner(meta) {
        if (!settings.showRecentWinners || !meta.uid || !meta.passes) return;

        ensureRecentWinnersPanel();
        const list = document.getElementById("tgh-recent-list");
        if (!list) return;

        const existing = recentWinnerNodes.get(meta.uid);
        if (existing && existing.isConnected) {
            return;
        }

        const entry = document.createElement("div");
        entry.className = "tgh-recent-entry";
        entry.dataset.tghUi = "1";
        entry.dataset.uid = meta.uid;

        const details = document.createElement("div");
        details.className = "tgh-recent-details";

        const name = document.createElement("div");
        name.className = "tgh-recent-name";
        name.textContent = meta.displayName || `XID ${meta.uid}`;

        const stats = document.createElement("div");
        stats.className = "tgh-recent-meta";
        stats.textContent = [
            Number.isFinite(meta.ff) ? `FF ${formatCompactNumber(meta.ff)}` : null,
            Number.isFinite(meta.stats) ? `Stats ${formatCompactNumber(meta.stats)}` : null,
            Number.isFinite(meta.pot) ? `Pot ${formatCompactNumber(meta.pot)}` : null
        ].filter(Boolean).join(" • ") || "matching target";

        details.append(name, stats);

        const link = document.createElement("a");
        link.className = "tgh-recent-open";
        link.dataset.tghUi = "1";
        link.href = makeProfileLink(meta.uid);
        link.target = "_blank";
        link.rel = "noopener noreferrer";
        link.title = "Open target profile";
        link.setAttribute("aria-label", `Open ${meta.displayName || "target"} profile`);
        link.textContent = "◎";

        entry.append(details, link);

        entry.addEventListener("animationend", (event) => {
            if (event.animationName !== "tgh-recent-lifetime") return;
            entry.remove();
            if (recentWinnerNodes.get(meta.uid) === entry) {
                recentWinnerNodes.delete(meta.uid);
            }
        });

        recentWinnerNodes.set(meta.uid, entry);
        list.prepend(entry);
    }

    function clearRecentWinners() {
        recentWinnerNodes.clear();
        const list = document.getElementById("tgh-recent-list");
        if (list) list.replaceChildren();
    }

    /* ============================================================
     * 10. SINGLE-PASS ROW PROCESSOR
     * ============================================================ */

    function processRow(row, reason = "mutation") {
        if (!row || !row.isConnected || isOwnUi(row)) return;

        const anchor = getPrimaryAnchor(row);
        if (!anchor) return;

        const previous = rowState.get(row) || {
            originalInlineDisplay: row.style.display || "",
            outcome: null,
            passes: null,
            uid: null
        };

        const meta = evaluateRow(row);
        const outcome = detectGameOutcomeForRow(row);

        applyFilterAppearance(row, meta, previous);
        row.classList.toggle("tgh-winner", outcome === "won");
        row.classList.toggle("tgh-loser", outcome === "lost");

        if (outcome === "won" && meta.passes) {
            ensureAttackLink(row, meta);
            addRecentWinner(meta);
        } else {
            removeAttackLink(row);
        }

        const state = {
            ...previous,
            uid: meta.uid,
            displayName: meta.displayName,
            ff: meta.ff,
            stats: meta.stats,
            pot: meta.pot,
            passes: meta.passes,
            outcome,
            lastProcessedAt: Date.now()
        };

        rowState.set(row, state);

        if (previous.outcome !== outcome && outcome) {
            debugLog("INFO", "Russian Roulette outcome transition detected.", {
                reason,
                uid: meta.uid,
                name: meta.displayName,
                outcome,
                passesFilters: meta.passes
            });
        }
    }

    function processRows(rows, reason) {
        for (const row of rows) {
            try {
                processRow(row, reason);
            } catch (error) {
                debugLog("ERROR", "Row processing failed.", {
                    reason,
                    error: serializeError(error)
                });
            }
        }
        updateMonitorButton();
    }

    function processInitialRows() {
        const root = getContentRoot();
        const rows = collectRowsFromRegion(root);
        processRows(rows, "initial-scan");
        debugLog("INFO", "Initial Russian Roulette scan complete.", {
            rowsFound: rows.size
        });
    }

    /* ============================================================
     * 11. EVENT-DRIVEN MUTATION PROCESSING
     * ============================================================ */

    let pageObserver = null;
    let active = false;

    function classMutationIsOnlyOurs(mutation) {
        if (mutation.type !== "attributes" || mutation.attributeName !== "class") return false;
        const target = mutation.target;
        if (!target || target.nodeType !== Node.ELEMENT_NODE) return false;

        const strip = (value) => normalizeText(value)
            .split(" ")
            .filter(Boolean)
            .filter((token) => !token.startsWith("tgh-"))
            .sort()
            .join(" ");

        return strip(mutation.oldValue || "") === strip(target.className || "");
    }

    function collectRowsFromMutation(mutation, rows) {
        if (!mutation || !rows) return;

        if (mutation.type === "attributes") {
            if (classMutationIsOnlyOurs(mutation) || isOwnUi(mutation.target)) return;

            const anchor = mutation.target.matches && mutation.target.matches(PROFILE_SELECTOR)
                ? mutation.target
                : mutation.target.closest && mutation.target.closest(PROFILE_SELECTOR);

            if (anchor && isUsableProfileAnchor(anchor)) {
                const row = findRowForAnchor(anchor);
                if (row) rows.add(row);
                return;
            }

            for (const candidate of collectRowsFromRegion(mutation.target)) {
                rows.add(candidate);
            }
            return;
        }

        if (mutation.type === "characterData") {
            const parent = mutation.target.parentElement;
            if (!parent || isOwnUi(parent)) return;

            const anchor = parent.closest(PROFILE_SELECTOR) || (parent.querySelector && parent.querySelector(PROFILE_SELECTOR));
            if (anchor && isUsableProfileAnchor(anchor)) {
                const row = findRowForAnchor(anchor);
                if (row) rows.add(row);
            } else {
                const nearestProfile = parent.parentElement && parent.parentElement.querySelector(PROFILE_SELECTOR);
                if (nearestProfile && isUsableProfileAnchor(nearestProfile)) {
                    const row = findRowForAnchor(nearestProfile);
                    if (row) rows.add(row);
                }
            }
            return;
        }

        if (mutation.type === "childList") {
            const target = mutation.target;
            if (
                target &&
                target.nodeType === Node.ELEMENT_NODE &&
                target !== document.body &&
                target !== getContentRoot() &&
                !isOwnUi(target) &&
                normalizeText(target.textContent).length <= 1800
            ) {
                const targetRows = collectRowsFromRegion(target);
                for (const row of targetRows) rows.add(row);
            }

            for (const node of mutation.addedNodes) {
                if (node.nodeType !== Node.ELEMENT_NODE || isOwnUi(node)) continue;
                const addedRows = collectRowsFromRegion(node);
                for (const row of addedRows) rows.add(row);
            }
        }
    }

    function startPageObserver() {
        if (pageObserver || !document.body) return;

        pageObserver = new MutationObserver((mutations) => {
            if (!active) return;

            if (!isTargetRoute()) {
                handleRouteChange("observer-route-check");
                return;
            }

            ensureToolbar();
            ensureRecentWinnersPanel();

            const rows = new Set();
            for (const mutation of mutations) {
                collectRowsFromMutation(mutation, rows);
            }

            if (rows.size) {
                processRows(rows, "mutation");
            }
        });

        pageObserver.observe(document.body, {
            childList: true,
            subtree: true,
            characterData: true,
            attributes: true,
            attributeOldValue: true,
            attributeFilter: [
                "class",
                "title",
                "aria-label",
                "data-original-title",
                "data-ff",
                "data-ffscore",
                "data-ff-score",
                "data-ffscouter",
                "data-ff-scouter",
                "data-stats",
                "data-stat",
                "data-statestimate",
                "data-stat-estimate",
                "data-bet",
                "data-pot",
                "data-wager",
                "data-stake",
                "data-amount"
            ]
        });

        debugLog("INFO", "Targeted MutationObserver attached.");
    }

    function stopPageObserver() {
        if (!pageObserver) return;
        pageObserver.disconnect();
        pageObserver = null;
        debugLog("INFO", "Targeted MutationObserver detached.");
    }

    /* ============================================================
     * 12. MAIN UI STYLES
     * ============================================================ */

    function injectMainStyles() {
        GMCompat.addStyle(`
            #tgh-toolbar[data-tgh-ui="1"] {
                display: flex;
                flex-wrap: wrap;
                align-items: center;
                gap: 8px;
                margin: 8px 0 10px;
                padding: 8px;
                border: 1px solid rgba(255,255,255,.08);
                border-radius: 7px;
                background: rgba(0,0,0,.12);
                box-sizing: border-box;
            }

            .tgh-btn {
                min-height: 34px;
                padding: 7px 10px;
                border: 1px solid rgba(255,255,255,.12);
                border-radius: 5px;
                background: rgba(0,0,0,.2);
                color: inherit;
                font: inherit;
                font-size: 12px;
                line-height: 1.2;
                cursor: pointer;
                touch-action: manipulation;
                -webkit-tap-highlight-color: transparent;
            }

            .tgh-btn:hover { background: rgba(255,255,255,.08); }
            .tgh-btn:active { transform: scale(.98); }
            .tgh-btn:focus-visible { outline: 2px solid #8ab63d; outline-offset: 2px; }

            .tgh-btn.tgh-primary {
                background: #8ab63d;
                border-color: #6a8c2f;
                color: #fff;
                font-weight: 700;
            }

            .tgh-btn.tgh-monitor-active {
                background: #1f7a45;
                border-color: #2ecc71;
                color: #fff;
                font-weight: 700;
            }

            .tgh-filter-miss:not(.tgh-winner):not(.tgh-loser) {
                opacity: .28 !important;
                filter: grayscale(60%);
            }

            .tgh-winner {
                box-shadow: inset 3px 0 0 #2ecc71;
                background-image: linear-gradient(90deg, rgba(46,204,113,.09), transparent) !important;
            }

            .tgh-loser {
                box-shadow: inset 3px 0 0 #e74c3c;
                background-image: linear-gradient(90deg, rgba(231,76,60,.07), transparent) !important;
            }

            .tgh-attack {
                display: inline-flex;
                align-items: center;
                gap: 5px;
                margin-left: 8px;
                padding: 3px 6px;
                border: 1px solid rgba(255,255,255,.12);
                border-radius: 4px;
                color: inherit !important;
                background: rgba(0,0,0,.16);
                text-decoration: none !important;
                font-size: 11px;
                font-weight: 700;
                vertical-align: middle;
                touch-action: manipulation;
            }

            .tgh-crosshair {
                width: 14px;
                height: 14px;
                border: 2px solid currentColor;
                border-radius: 50%;
                box-sizing: border-box;
                position: relative;
            }

            .tgh-crosshair::before,
            .tgh-crosshair::after {
                content: "";
                position: absolute;
                background: currentColor;
            }

            .tgh-crosshair::before { width: 2px; height: 18px; left: 4px; top: -4px; }
            .tgh-crosshair::after { height: 2px; width: 18px; top: 4px; left: -4px; }

            #tgh-recent-winners {
                position: fixed;
                right: 12px;
                top: 120px;
                z-index: 2147483000;
                width: min(300px, calc(100vw - 24px));
                max-height: 58vh;
                overflow: auto;
                padding: 8px;
                border: 1px solid rgba(255,255,255,.08);
                border-radius: 8px;
                background: rgba(16,16,16,.9);
                color: var(--default-color, #eee);
                box-shadow: 0 8px 24px rgba(0,0,0,.35);
                box-sizing: border-box;
                font-size: 12px;
                backdrop-filter: blur(4px);
            }

            .tgh-recent-header {
                display: flex;
                justify-content: space-between;
                align-items: center;
                gap: 8px;
                padding: 2px 3px 8px;
            }

            .tgh-recent-header span { opacity: .7; font-size: 11px; }

            @keyframes tgh-recent-lifetime {
                from { outline-color: transparent; }
                to { outline-color: transparent; }
            }

            @keyframes tgh-recent-progress {
                from { transform: scaleX(1); }
                to { transform: scaleX(0); }
            }

            .tgh-recent-entry {
                position: relative;
                display: flex;
                align-items: center;
                justify-content: space-between;
                gap: 8px;
                margin-bottom: 6px;
                padding: 8px 8px 10px;
                overflow: hidden;
                border-radius: 6px;
                background: rgba(46,204,113,.08);
                animation: tgh-recent-lifetime 60s linear 1;
            }

            .tgh-recent-entry::after {
                content: "";
                position: absolute;
                left: 0;
                right: 0;
                bottom: 0;
                height: 2px;
                background: #2ecc71;
                transform-origin: 0 50%;
                animation: tgh-recent-progress 60s linear 1;
            }

            .tgh-recent-details { min-width: 0; }
            .tgh-recent-name { font-weight: 700; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
            .tgh-recent-meta { margin-top: 2px; opacity: .72; font-size: 10px; overflow-wrap: anywhere; }

            .tgh-recent-open {
                flex: 0 0 auto;
                display: inline-flex;
                width: 30px;
                height: 30px;
                align-items: center;
                justify-content: center;
                border: 1px solid rgba(255,255,255,.12);
                border-radius: 50%;
                color: inherit !important;
                text-decoration: none !important;
                font-size: 21px;
                touch-action: manipulation;
            }

            #tgh-modal-backdrop {
                position: fixed;
                inset: 0;
                z-index: 2147483100;
                display: flex;
                align-items: center;
                justify-content: center;
                padding: 12px;
                background: rgba(0,0,0,.68);
                box-sizing: border-box;
            }

            #tgh-modal {
                width: min(720px, 100%);
                max-height: min(90vh, 900px);
                overflow: auto;
                padding: 16px;
                border: 1px solid rgba(255,255,255,.1);
                border-radius: 10px;
                background: #181818;
                color: #eee;
                box-shadow: 0 14px 50px rgba(0,0,0,.6);
                box-sizing: border-box;
                font-family: Arial, sans-serif;
                font-size: 13px;
            }

            #tgh-modal h2 { margin: 0 0 4px; font-size: 20px; }
            #tgh-modal .tgh-version { margin-bottom: 14px; opacity: .65; font-size: 11px; }
            #tgh-modal h3 { margin: 18px 0 8px; font-size: 14px; }

            .tgh-setting-grid {
                display: grid;
                grid-template-columns: minmax(150px, 220px) minmax(0, 1fr);
                gap: 9px 12px;
                align-items: center;
            }

            .tgh-setting-grid label { line-height: 1.3; }

            .tgh-setting-grid input[type="number"] {
                width: 100%;
                min-height: 34px;
                padding: 6px 8px;
                border: 1px solid rgba(255,255,255,.12);
                border-radius: 5px;
                background: #0f0f0f;
                color: #fff;
                box-sizing: border-box;
            }

            .tgh-check {
                display: inline-flex;
                align-items: center;
                gap: 7px;
                min-height: 30px;
            }

            .tgh-actions,
            .tgh-diagnostics {
                display: flex;
                flex-wrap: wrap;
                gap: 8px;
                margin-top: 12px;
            }

            #tgh-test-output {
                margin-top: 10px;
                max-height: 320px;
                overflow: auto;
                padding: 8px;
                border-radius: 6px;
                background: #0e0e0e;
                white-space: pre-wrap;
                overflow-wrap: anywhere;
                font: 11px/1.45 monospace;
            }

            .tgh-note {
                margin-top: 10px;
                padding: 8px;
                border-left: 3px solid #8ab63d;
                background: rgba(138,182,61,.08);
                font-size: 11px;
                line-height: 1.45;
            }

            .tgh-support-slot {
                margin-top: 8px;
                padding: 10px;
                border: 1px solid rgba(255,255,255,.08);
                border-radius: 8px;
                background: rgba(255,255,255,.025);
            }

            @media (max-width: 640px) {
                .tgh-setting-grid { grid-template-columns: 1fr; gap: 5px; }
                #tgh-recent-winners { top: auto; bottom: 10px; right: 10px; width: min(320px, calc(100vw - 20px)); max-height: 42vh; }
                #tgh-modal { padding: 13px; }
                .tgh-btn { min-height: 40px; }
            }

            @media (prefers-reduced-motion: reduce) {
                .tgh-btn:active { transform: none; }
                .tgh-recent-entry::after { display: none; }
            }
        `);
    }

    /* ============================================================
     * 13. TOOLBAR
     * ============================================================ */

    function findToolbarHost() {
        const selectors = [
            ".submenu",
            ".subtabs",
            ".page-tabs",
            ".tabBar",
            ".contentHeader",
            ".header-links",
            ".breadcrumbs",
            "#mainContainer",
            "#content",
            '[role="main"]',
            "main"
        ];

        for (const selector of selectors) {
            const node = document.querySelector(selector);
            if (node && !isOwnUi(node)) return node;
        }

        return document.body;
    }

    function updateMonitorButton() {
        const button = document.getElementById("tgh-monitor-toggle");
        if (!button) return;

        button.classList.toggle("tgh-monitor-active", settings.monitorOn);
        button.textContent = settings.monitorOn
            ? "Monitor: ON - hiding non-matches"
            : "Monitor: OFF - dim only";
        button.setAttribute("aria-pressed", settings.monitorOn ? "true" : "false");
    }

    function ensureToolbar() {
        if (!active || !document.body || document.getElementById("tgh-toolbar")) {
            updateMonitorButton();
            return;
        }

        const host = findToolbarHost();
        if (!host) return;

        const toolbar = document.createElement("div");
        toolbar.id = "tgh-toolbar";
        toolbar.dataset.tghUi = "1";

        const settingsButton = document.createElement("button");
        settingsButton.type = "button";
        settingsButton.className = "tgh-btn tgh-primary";
        settingsButton.textContent = "Game Hunting Settings";
        settingsButton.addEventListener("click", openSettingsModal);

        const monitorButton = document.createElement("button");
        monitorButton.type = "button";
        monitorButton.id = "tgh-monitor-toggle";
        monitorButton.className = "tgh-btn";
        monitorButton.addEventListener("click", () => {
            saveSettings({ ...settings, monitorOn: !settings.monitorOn });
            updateMonitorButton();
            reprocessAllRows("monitor-toggle");
        });

        toolbar.append(settingsButton, monitorButton);

        if (host === document.body) {
            host.prepend(toolbar);
        } else {
            host.insertBefore(toolbar, host.firstChild);
        }

        updateMonitorButton();
    }



    /* ============================================================
     * 15. SETTINGS MODAL / TEST EXTRACTION
     * ============================================================ */

    let modalKeyHandler = null;

    function closeSettingsModal() {
        if(wd?.mounted&&wd.close())return;
        if (modalKeyHandler) {
            document.removeEventListener("keydown", modalKeyHandler);
            modalKeyHandler = null;
        }
        const backdrop = document.getElementById("tgh-modal-backdrop");
        if (backdrop) backdrop.remove();
    }

    function createCheckboxRow(id, labelText) {
        const label = document.createElement("label");
        label.setAttribute("for", id);
        label.textContent = labelText;

        const wrapper = document.createElement("div");
        wrapper.className = "tgh-check";

        const input = document.createElement("input");
        input.type = "checkbox";
        input.id = id;

        wrapper.appendChild(input);
        return { label, wrapper, input };
    }

    function addNumberSetting(grid, id, labelText, value) {
        const label = document.createElement("label");
        label.setAttribute("for", id);
        label.textContent = labelText;

        const input = document.createElement("input");
        input.type = "number";
        input.id = id;
        input.min = "0";
        input.step = "1";
        input.value = String(value);

        grid.append(label, input);
        return input;
    }

    function openSettingsModal(fromDeck=false) {
        if(fromDeck!==true&&wd?.select())return;
        if (!document.body || document.getElementById("tgh-modal-backdrop")) return;
        injectMainStyles();

        const backdrop = document.createElement("div");
        backdrop.id = "tgh-modal-backdrop";
        backdrop.dataset.tghUi = "1";

        const modal = document.createElement("section");
        modal.id = "tgh-modal";
        modal.dataset.tghUi = "1";
        modal.setAttribute("role", "dialog");
        modal.setAttribute("aria-modal", "true");
        modal.setAttribute("aria-labelledby", "tgh-modal-title");

        const title = document.createElement("h2");
        title.id = "tgh-modal-title";
        title.textContent = "Game Hunting Settings";

        const version = document.createElement("div");
        version.className = "tgh-version";
        version.textContent = `${SCRIPT_NAME} v${SCRIPT_VERSION}`;

        const filterHeading = document.createElement("h3");
        filterHeading.textContent = "Target Filters";

        const grid = document.createElement("div");
        grid.className = "tgh-setting-grid";

        const minFF = addNumberSetting(grid, "tgh-min-ff", "Minimum FF score", settings.minFF);
        const maxFF = addNumberSetting(grid, "tgh-max-ff", "Maximum FF score", settings.maxFF);
        const minStat = addNumberSetting(grid, "tgh-min-stat", "Minimum stat estimate", settings.minStat);
        const maxStat = addNumberSetting(grid, "tgh-max-stat", "Maximum stat estimate", settings.maxStat);
        const minBet = addNumberSetting(grid, "tgh-min-bet", "Minimum bet / pot", settings.minBet);

        const knownFF = createCheckboxRow("tgh-known-ff", "Require a known FF score");
        knownFF.input.checked = settings.requireKnownFF;
        grid.append(knownFF.label, knownFF.wrapper);

        const knownStats = createCheckboxRow("tgh-known-stats", "Require a known stat estimate");
        knownStats.input.checked = settings.requireKnownStats;
        grid.append(knownStats.label, knownStats.wrapper);

        const monitor = createCheckboxRow("tgh-monitor-on", "Hide non-matching rows");
        monitor.input.checked = settings.monitorOn;
        grid.append(monitor.label, monitor.wrapper);

        const recent = createCheckboxRow("tgh-show-recent", "Show recent matching winners panel");
        recent.input.checked = settings.showRecentWinners;
        grid.append(recent.label, recent.wrapper);

        const testCount = addNumberSetting(grid, "tgh-test-count", "Test extraction row count", settings.testExtractionCount);
        testCount.max = "50";

        const includeHtml = createCheckboxRow("tgh-include-html", "Include full row HTML in test output");
        includeHtml.input.checked = settings.includeFullRowHTML;
        grid.append(includeHtml.label, includeHtml.wrapper);

        const diagnosticsHeading = document.createElement("h3");
        diagnosticsHeading.textContent = "Diagnostics";

        const diagnostics = document.createElement("div");
        diagnostics.className = "tgh-diagnostics";

        const testButton = document.createElement("button");
        testButton.type = "button";
        testButton.className = "tgh-btn";
        testButton.textContent = "Run Test Extraction";

        const debugButton = document.createElement("button");
        debugButton.type = "button";
        debugButton.className = "tgh-btn";
        debugButton.textContent = "🪲";
        debugButton.title = "Toggle debugger";
        debugButton.setAttribute("aria-label", "Toggle debugger");
        debugButton.addEventListener("click", () => MyDebug.toggleView());

        const copyButton = document.createElement("button");
        copyButton.type = "button";
        copyButton.className = "tgh-btn";
        copyButton.textContent = "📋 Copy Logs to Clipboard";
        copyButton.addEventListener("click", function () {
            void MyDebug.copy(this);
        });

        diagnostics.append(testButton, debugButton, copyButton);

        const output = document.createElement("pre");
        output.id = "tgh-test-output";
        output.textContent = "Run Test Extraction to inspect the currently detected rows.";

        const architectureNote = document.createElement("div");
        architectureNote.className = "tgh-note";
        architectureNote.textContent = "v1.5.1 is DOM-only: no Torn API key, no polling, no automated attack or game action. It reacts to Torn/FFScouter DOM changes and only opens a profile for manual action.";

        const supportHeading = document.createElement("h3");
        supportHeading.textContent = "Support Development";

        const supportSlot = document.createElement("div");
        supportSlot.className = "tgh-support-slot";
        wdLocal(supportSlot); debugButton.dataset.wdDiagnostics='';copyButton.dataset.wdDiagnostics='';

        const actions = document.createElement("div");
        actions.className = "tgh-actions";

        const resetButton = document.createElement("button");
        resetButton.type = "button";
        resetButton.className = "tgh-btn";
        resetButton.textContent = "Reset Defaults";

        const saveButton = document.createElement("button");
        saveButton.type = "button";
        saveButton.className = "tgh-btn tgh-primary";
        saveButton.textContent = "Save";

        const closeButton = document.createElement("button");
        closeButton.type = "button";
        closeButton.className = "tgh-btn";
        closeButton.textContent = "Close";

        actions.append(resetButton, saveButton, closeButton);

        modal.append(
            title,
            version,
            filterHeading,
            grid,
            diagnosticsHeading,
            diagnostics,
            output,
            architectureNote,
            supportHeading,
            supportSlot,
            actions
        );
        backdrop.appendChild(modal);
        document.body.appendChild(backdrop);

        backdrop.addEventListener("click", (event) => {
            if (event.target === backdrop) closeSettingsModal();
        });

        modalKeyHandler = (event) => {
            if (event.key === "Escape") {
                closeSettingsModal();
            }
        };
        document.addEventListener("keydown", modalKeyHandler);

        testButton.addEventListener("click", () => {
            runTestExtraction(output, {
                count: finiteNumber(testCount.value, settings.testExtractionCount, 1, 50),
                includeHTML: includeHtml.input.checked
            });
        });

        resetButton.addEventListener("click", () => {
            minFF.value = String(DEFAULTS.minFF);
            maxFF.value = String(DEFAULTS.maxFF);
            minStat.value = String(DEFAULTS.minStat);
            maxStat.value = String(DEFAULTS.maxStat);
            minBet.value = String(DEFAULTS.minBet);
            knownFF.input.checked = DEFAULTS.requireKnownFF;
            knownStats.input.checked = DEFAULTS.requireKnownStats;
            monitor.input.checked = DEFAULTS.monitorOn;
            recent.input.checked = DEFAULTS.showRecentWinners;
            testCount.value = String(DEFAULTS.testExtractionCount);
            includeHtml.input.checked = DEFAULTS.includeFullRowHTML;
        });

        saveButton.addEventListener("click", () => {
            const committed=saveSettings({
                minFF: minFF.value,
                maxFF: maxFF.value,
                minStat: minStat.value,
                maxStat: maxStat.value,
                minBet: minBet.value,
                requireKnownFF: knownFF.input.checked,
                requireKnownStats: knownStats.input.checked,
                monitorOn: monitor.input.checked,
                showRecentWinners: recent.input.checked,
                testExtractionCount: testCount.value,
                includeFullRowHTML: includeHtml.input.checked
            });

            if(!committed){output.textContent="Could not save settings.";return;}
            if (active) ensureRecentWinnersPanel();
            updateMonitorButton();
            reprocessAllRows("settings-save");
            debugLog("INFO", "Settings saved.", settings);
            closeSettingsModal();
        });

        closeButton.addEventListener("click", () => {
            closeSettingsModal();
        });

        saveButton.focus();
    }

    function runTestExtraction(output, options = {}) {
        if (!output) return;

        const root = getContentRoot();
        const rows = Array.from(collectRowsFromRegion(root)).slice(0, options.count || settings.testExtractionCount);

        if (!rows.length) {
            output.textContent = "No candidate Russian Roulette rows were found. Keep the lobby visible, then run the test again.";
            debugLog("WARN", "Test extraction found no rows.");
            return;
        }

        const report = rows.map((row, index) => {
            const meta = evaluateRow(row);
            const outcome = detectGameOutcomeForRow(row);
            const record = {
                index: index + 1,
                xid: meta.uid,
                displayName: meta.displayName,
                ff: Number.isFinite(meta.ff) ? meta.ff : "unknown",
                stats: Number.isFinite(meta.stats) ? meta.stats : "unknown",
                potOrBet: Number.isFinite(meta.pot) ? meta.pot : "unknown",
                passesFilters: meta.passes,
                filterParts: {
                    ff: meta.passFF,
                    stats: meta.passStats,
                    bet: meta.passBet
                },
                outcome: outcome || "unknown",
                sources: meta.sources.slice(0, 8),
                textSnippet: normalizeText(row.textContent).slice(0, 300)
            };

            if (options.includeHTML) {
                const sanitized=row.cloneNode(true);
                for(const el of sanitized.querySelectorAll('input,textarea,script,style,iframe,form'))el.remove();
                for(const el of sanitized.querySelectorAll('*'))for(const a of Array.from(el.attributes))if(!['class','role','type'].includes(a.name))el.removeAttribute(a.name);
                record.rowHTML = sanitized.innerHTML.slice(0,5000).replace(/\b[a-zA-Z0-9]{16}\b/g,'[redacted]');
            }

            return record;
        });

        output.textContent = JSON.stringify(report, null, 2);
        debugLog("INFO", "Test extraction complete.", {
            rows: report.length,
            includeHTML: Boolean(options.includeHTML)
        });
    }

    /* ============================================================
     * 16. REPROCESS / CLEANUP
     * ============================================================ */

    function reprocessAllRows(reason = "manual") {
        if (!active) return;
        const rows = collectRowsFromRegion(getContentRoot());
        processRows(rows, reason);
    }

    function removeInjectedUi() {
        for (const selector of ["#tgh-toolbar", "#tgh-recent-winners", "#tgh-modal-backdrop"]) {
            const node = document.querySelector(selector);
            if (node) node.remove();
        }
        recentWinnerNodes.clear();
    }

    function restoreProcessedRows() {
        const root = getContentRoot();
        if (!root || !root.querySelectorAll) return;

        for (const row of root.querySelectorAll(".tgh-filter-miss, .tgh-filter-pass, .tgh-winner, .tgh-loser")) {
            const state = rowState.get(row);
            if (state) restoreRowDisplay(row, state);
            row.classList.remove("tgh-filter-miss", "tgh-filter-pass", "tgh-winner", "tgh-loser");
            removeAttackLink(row);
        }
    }

    /* ============================================================
     * 17. ROUTE LIFECYCLE
     * ============================================================ */

    function activate(reason = "route") {
        if (active || !document.body || !isTargetRoute()) return;

        active = true;
        injectMainStyles();
        ensureToolbar();
        ensureRecentWinnersPanel();
        processInitialRows();
        startPageObserver();

        debugLog("INFO", "Game Hunting activated.", {
            reason,
            url: window.location.href,
            version: SCRIPT_VERSION
        });
    }

    function deactivate(reason = "route") {
        if (!active) return;

        stopPageObserver();
        restoreProcessedRows();
        removeInjectedUi();
        active = false;

        debugLog("INFO", "Game Hunting deactivated.", {
            reason,
            url: window.location.href
        });
    }

    function handleRouteChange(reason = "history") {
        if (!document.body) return;
        if (isTargetRoute()) activate(reason);
        else deactivate(reason);
    }

    function installHistoryHooks() {
        for (const method of ["pushState", "replaceState"]) {
            const original = history[method];
            if (typeof original !== "function" || original.__tghWrapped) continue;

            const wrapped = function (...args) {
                const before = window.location.href;
                const result = original.apply(this, args);
                if (window.location.href !== before) {
                    handleRouteChange(`history.${method}`);
                }
                return result;
            };

            Object.defineProperty(wrapped, "__tghWrapped", {
                value: true,
                configurable: false,
                enumerable: false,
                writable: false
            });

            history[method] = wrapped;
        }

        window.addEventListener("popstate", () => handleRouteChange("popstate"));
        window.addEventListener("hashchange", () => handleRouteChange("hashchange"));
    }

    function bootstrap() {
        installHistoryHooks();
        wdJoin(()=>{
            openSettingsModal(true);
            const modal=document.getElementById('tgh-modal');
            if(!modal)return null;
            const bg=modal.parentElement;bg.hidden=true;bg.style.display='none';
            return {panel:modal,restore(){closeSettingsModal();}};
        });
        GMCompat.registerMenu("Game Hunting Settings", openSettingsModal);
        GMCompat.registerMenu("Toggle Game Hunting Debugger", () => MyDebug.toggleView());

        if (document.body) {
            handleRouteChange("bootstrap");
            return;
        }

        if (document.readyState === "loading") {
            document.addEventListener("DOMContentLoaded", () => handleRouteChange("DOMContentLoaded"), { once: true });
        }
    }

    bootstrap();
/**
 * File: userscript-debugger-module.js
 * Version: 1.0.5
 * Module ID: userscript-debugger-module
 * 2026-12-12: preserve named counters, filter private fields before clipping,
 * stop on focus loss or detach, batch watch paints and isolate debugger UI.
 * In-memory only. No network, storage, interception or independent matches.
 * Send reviewed event names, numeric counts/statuses and route templates only.
 * Never supply page text, raw responses, secrets, proxies or personal data.
 * Filters cannot identify arbitrary prose or private application identifiers.
 * Structural selectors are best effort. Review reports before sharing.
 * Limits below count UTF-16 units. Copy includes all retained entries.
 * Sample up to 8 changes per delivery, retain 40. Re-pick after replacement.
 * Host owns settings, donations and teardown. If GM_info.script.name is
 * unavailable use the literal host name. Bind once per mounted settings row.
 * Keep the toggle and Copy Logs to Clipboard beside the support controls.
 * Frozen API. log(message, level="INFO"), info/warn/error(message), clear(),
 * stopInspection() and destroy() return undefined. toggleView() returns
 * visibility. inspect(), inspectElement(node) and watchElement(node=selection)
 * return success booleans. getInspectionReport() returns plain text.
 * copy(button=null) and copyInspection(button=null) resolve to booleans.
 * Only use inspection on the page the user opened and is actively viewing.
 * Blur ends selection. Stop watch retains only selection lifecycle tracking.
 * Clipboard fallback briefly creates a read-only textarea in the page.
 * Reserved count labels are literal only as keys. Other ambiguous credential-
 * shaped names get distinct masked labels. No raw headers or stack traces.
 * Advanced Modular Userscript Debugger with optional DOM Inspector
 * Author: ShavedW00kie (Torn: ThaWookie [2954173] )
 * Namespace: https://github.com/ShavedW00kie/
 * Target: Embedded inside a Torn.com userscript IIFE (desktop and TornPDA).
 * License: BSD-3-Clause
 *
 * Copyright (c) 2026 ShavedW00kie
 * Redistribution and use in source and binary forms, with or without
 * modification, are permitted provided that the following conditions are met:
 * 1. Redistributions of source code must retain the above copyright notice,
 *    this list of conditions and the following disclaimer.
 * 2. Redistributions in binary form must reproduce the above copyright notice,
 *    this list of conditions and the following disclaimer in the documentation
 *    and/or other materials provided with the distribution.
 * 3. Neither the name of the copyright holder nor the names of its contributors
 *    may be used to endorse or promote products derived from this software
 *    without specific prior written permission.
 * THIS SOFTWARE IS PROVIDED BY THE COPYRIGHT HOLDERS AND CONTRIBUTORS "AS IS"
 * AND ANY EXPRESS OR IMPLIED WARRANTIES, INCLUDING, BUT NOT LIMITED TO, THE
 * IMPLIED WARRANTIES OF MERCHANTABILITY AND FITNESS FOR A PARTICULAR PURPOSE
 * ARE DISCLAIMED. IN NO EVENT SHALL THE COPYRIGHT HOLDER OR CONTRIBUTORS BE
 * LIABLE FOR ANY DIRECT, INDIRECT, INCIDENTAL, SPECIAL, EXEMPLARY, OR
 * CONSEQUENTIAL DAMAGES (INCLUDING, BUT NOT LIMITED TO, PROCUREMENT OF
 * SUBSTITUTE GOODS OR SERVICES; LOSS OF USE, DATA, OR PROFITS; OR BUSINESS
 * INTERRUPTION) HOWEVER CAUSED AND ON ANY THEORY OF LIABILITY, WHETHER IN
 * CONTRACT, STRICT LIABILITY, OR TORT (INCLUDING NEGLIGENCE OR OTHERWISE)
 * ARISING IN ANY WAY OUT OF THE USE OF THIS SOFTWARE, EVEN IF ADVISED OF THE
 * POSSIBILITY OF SUCH DAMAGE.
 *
 * Integration inside the host userscript's IIFE, AFTER this function definition:
 *   const MyDebug = initializeModularDebugger(GM_info.script.name);
 *   MyDebug.log("Ready");
 *   bugButton.addEventListener("click", () => MyDebug.toggleView());
 *   copyButton.addEventListener("click", function () { void MyDebug.copy(this); });
 *   // Optional: MyDebug.inspect(), MyDebug.inspectElement(element),
 *   // MyDebug.watchElement(element), MyDebug.stopInspection(), MyDebug.destroy().
 *
 * This file is a source module, not an independently installable userscript.
 * The host userscript supplies its own ==UserScript== metadata and IIFE.
 */
function initializeModularDebugger(scriptNamespace) {
    "use strict";
    if (scriptNamespace === undefined) scriptNamespace = "App";


    const randomId = (() => {
        try {
            if (typeof crypto !== "undefined" && crypto.randomUUID) {
                return crypto.randomUUID().replace(/-/g, "");
            }
        } catch (_) { /* WebView fallback. */ }
        return Math.random().toString(36).slice(2) + Date.now().toString(36);
    })();
    const id = `tw-debug-${randomId}`;
    const LIMITS = Object.freeze({
        buffer: (10 * 1024 * 1024) - (900 * 1024),
        entry: 64 * 1024,
        renderEntries: 180,
        renderChars: 128 * 1024,
        report: 15000,
        html: 6000,
        parents: 6,
        children: 12,
        nodes: 65,
        mutations: 40
    });
    const state = {
        logs: [], head: 0, length: 0, destroyed: false, 
        controls: new Map(), frames: new Set(), statuses: new Map(), resizeObserver: null,
        root: null, logArea: null, inspector: null, inspectorText: null,
        style: null, statusBar: null, highlight: null,
        panelMode: "logs", selected: null, picking: false,
        watching: false, changeLog: [],
        observer: null, parentObserver: null, uiObserver: null,
        observedBody: null, renderPending: false,
        pendingMutations: 0, mutationLogPending: false,
        viewportListeners: false, highlightPending: false
    };
    const SENSITIVE = /(?:key$|headers?|payload|postdata|requestbody|response(?!Status|Time|Code|Count)|body$|private|^form|formData|value$|^text$|pageText|innerText|textContent|html|stack|url|href|query|^data$|api[_-]?key|apikey|token|auth|authorization|cookie|secret|passwd|password|csrf|session|bearer|credential|client[_-]?secret|refresh[_-]?token|access[_-]?token)/i;
    const SAFE_ATTRIBUTES = new Set([
        "id", "class", "role", "type", "aria-expanded",
        "aria-hidden", "data-testid", "data-test", "data-role", "data-state"
    ]);

    /* ---------- Redacted, bounded logging ---------- */
    const counters = new Set(["outsideContainer", "comparisonErrors"]);
    const namespace = typeof scriptNamespace === "string" ? redact(scriptNamespace) : "App";
    function redact(value) {
        const text = String(value);
        // Drop whole credential-bearing lines, including multi-cookie tails.
        // Match each assignment name once even on long repeated input.
        const clean = /[:=]|\b(?:bearer|basic|apikey)\s/i.test(text) ?
            text.split(/\r?\n/).map(line => {
                if (/\b(?:bearer|basic|apikey)\s/i.test(line)) return "[REDACTED]";
                const assignment = /(?:^|[^\w-])([\w-]+)["']?\s*[:=]/g;
                let match;
                while ((match = assignment.exec(line))) {
                    if (SENSITIVE.test(match[1])) return "[REDACTED]";
                    assignment.lastIndex--; // Reuse the delimiter for chained assignments.
                }
                return line;
            }).join("\n") : text;
        return clean
            .replace(/(?:[a-z][\w+.-]{0,20}:\/\/|\/\/|(?:^|\s)\/[^\s?]*[?#]|\?\w+=|\b(?:data|javascript|mailto):)[^\s]*/gi, "[URL OMITTED]")
            .replace(/(^|[^A-Za-z0-9])[A-Za-z0-9]{16}(?![A-Za-z0-9])/g, "$1[POSSIBLE KEY REDACTED]");
    }
    function fieldName(result, key) {
        const base = counters.has(key) ? key : trim(redact(key), 160);
        let name = base;
        for (let i = 2; Object.prototype.hasOwnProperty.call(result, name); i++) name = base + "#" + i;
        return name;
    }

    // Does not call getters or toJSON. Proxies can still execute traps; never
    // deliberately pass hostile proxies to an in-process diagnostic function.
    function safeSerialize(value) {
        let remaining = 240;
        const path = new WeakSet();
        function visit(item, depth) {
            if (--remaining < 0) return "[Traversal limit]";
            if (typeof item === "string") return trim(redact(item), 8192);
            if (typeof item === "number" && /^\d{16}$/.test(String(item))) return "[POSSIBLE KEY REDACTED]";
            if (item === null || typeof item === "boolean" || typeof item === "number") return item;
            if (typeof item === "undefined") return "[undefined]";
            if (typeof item === "bigint" || typeof item === "symbol") return redact(item);
            if (typeof item === "function") return "[Function]";
            if (path.has(item)) return "[Circular]";
            if (depth >= 5) return "[Depth limit]";
            path.add(item);
            try {
                const result = Object.create(null);
                let count = 0;
                // Lazy stack formatting can invoke custom message/name getters.
                if (item instanceof Error) {
                    for (const key of ["name", "message"]) {
                        const d = Object.getOwnPropertyDescriptor(item, key);
                        result[key] = d && "value" in d ? visit(d.value, depth + 1) : "[Unavailable/accessor]";
                    }
                    result.stack = "[REDACTED]";
                }
                if (typeof Node === "function" && item instanceof Node) return "[DOM omitted]";
                // for-in permits early exit without allocating Object.keys for
                // every property. Reflection itself is not a hard time limit.
                for (const key in item) {
                    if (!Object.prototype.hasOwnProperty.call(item, key)) continue;
                    if (++count > 40 || remaining <= 0) { result["[Truncated]"] = true; break; }
                    const descriptor = Object.getOwnPropertyDescriptor(item, key);
                    if (item instanceof Error && ["name", "message", "stack"].includes(key)) continue;
                    result[fieldName(result, key)] = SENSITIVE.test(key) ? "[REDACTED]"
                        : descriptor && "value" in descriptor ? visit(descriptor.value, depth + 1) : "[Accessor omitted]";
                }
                return result;
            } catch (_) { return "[Unserializable]"; }
            finally { path.delete(item); }
        }
        try {
            if (typeof value === "string") return trim(redact(value), LIMITS.entry);
            return JSON.stringify(visit(value, 0));
        } catch (_) { return "[Unserializable]"; }
    }
    function scheduleFrame(callback) {
        if (state.destroyed) return;
        if (typeof requestAnimationFrame !== "function") { callback(); return; }
        const handle = requestAnimationFrame(() => {
            state.frames.delete(handle);
            if (!state.destroyed) callback();
        });
        state.frames.add(handle);
    }
    function trim(text, max) {
        text = String(text);
        return text.length > max ? `${text.slice(0, Math.max(0, max - 17))}[TRUNCATED]` : text;
    }
    function log(message, level = "INFO") {
        if (state.destroyed) return;
        const label = typeof level === "string" && /^(INFO|WARN|ERROR|DEBUG)$/i.test(level) ? level.toUpperCase() : "INFO";
        const timestamp = new Date().toISOString();
        const entry = trim(`[${timestamp}] [${label}] ${safeSerialize(message)}`, LIMITS.entry);
        const size = entry.length + 1;
        while (state.head < state.logs.length && state.length + size > LIMITS.buffer) {
            state.length -= state.logs[state.head].length + 1;
            state.logs[state.head++] = null; // Release pruned strings immediately.
        }
        if (state.head > 2048) { state.logs = state.logs.slice(state.head); state.head = 0; }
        state.logs.push(entry);
        state.length += size;
        queueRender();
    }
    const info = message => log(message, "INFO");
    const warn = message => log(message, "WARN");
    const error = message => log(message, "ERROR");
    function clear() {
        state.logs.length = 0;
        state.head = 0;
        state.length = 0;
        renderLogs();
    }
    function queueRender() {
        if (!state.logArea || !state.root || state.root.hidden || state.panelMode !== "logs") return;
        if (state.renderPending) return;
        state.renderPending = true;
        scheduleFrame(() => { state.renderPending = false; renderLogs(); });
    }
    function renderLogs() {
        if (state.destroyed || !state.root || state.root.hidden || !state.logArea || !state.logArea.isConnected || state.panelMode !== "logs") return;
        const subset = [];
        let chars = 0;
        for (let i = state.logs.length - 1; i >= state.head && subset.length < LIMITS.renderEntries; i--) {
            if (chars + state.logs[i].length + 1 > LIMITS.renderChars) break;
            subset.unshift(state.logs[i]); chars += state.logs[i].length + 1;
        }
        const skipped = state.logs.length - state.head - subset.length;
        state.logArea.textContent = (skipped ? `[${skipped} earlier entries retained for copying]\n` : "") + subset.join("\n");
        state.logArea.scrollTop = state.logArea.scrollHeight;
    }

    /* ---------- Clipboard (Tampermonkey, TornPDA, browser) ---------- */
    function copyFallback(text) {
        if (!document.body) return false;
        const input = document.createElement("textarea");
        const previousFocus = document.activeElement;
        const selection = typeof window.getSelection === "function" ? window.getSelection() : null;
        const ranges = [];
        if (selection) for (let i = 0; i < selection.rangeCount; i++) ranges.push(selection.getRangeAt(i).cloneRange());
        let caret = null;
        try { if (previousFocus && typeof previousFocus.selectionStart === "number") caret = [previousFocus.selectionStart, previousFocus.selectionEnd, previousFocus.selectionDirection]; } catch (_) {}
        markUI(input);
        input.value = text;
        input.readOnly = true;
        input.style.cssText = "position:fixed;left:0;top:0;width:1px;height:1px;opacity:0;z-index:-1";
        try {
            document.body.appendChild(input);
            input.focus();
            input.select();
            input.setSelectionRange(0, text.length);
            return Boolean(document.execCommand("copy"));
        } catch (_) { return false; }
        finally {
            input.remove();
            try { if (previousFocus && previousFocus.isConnected) previousFocus.focus({ preventScroll: true });
                if (caret) previousFocus.setSelectionRange(...caret);
                else if (selection) { selection.removeAllRanges(); ranges.forEach(range => selection.addRange(range)); } } catch (_) { /* Non-focusable element. */ }
        }
    }
    async function writeClipboard(text) {
        try {
            if (typeof GM_setClipboard === "function") {
                if (await Promise.resolve(GM_setClipboard(text, "text")) !== false) return true;
            }
        } catch (_) { /* Try modern manager. */ }
        try {
            if (typeof GM !== "undefined" && typeof GM.setClipboard === "function") {
                if (await GM.setClipboard(text, "text") !== false) return true;
            }
        } catch (_) { /* Try browser APIs. */ }
        try {
            if (typeof navigator !== "undefined" && navigator.clipboard && navigator.clipboard.writeText) {
                await navigator.clipboard.writeText(text);
                return true;
            }
        } catch (_) { /* Restricted WebView. */ }
        return copyFallback(text);
    }
    function showCopyResult(button, result) {
        if (state.destroyed || !button || !button.isConnected) return;
        let saved = state.statuses.get(button);
        if (saved) clearTimeout(saved.timer);
        else saved = { nodes: Array.from(button.childNodes), timer: null };
        button.textContent = result;
        // This timer is only UI feedback, never element discovery or polling.
        saved.timer = setTimeout(() => {
            button.replaceChildren(...saved.nodes);
            state.statuses.delete(button);
        }, 1300);
        state.statuses.set(button, saved);
    }
    async function copy(button = null) {
        if (!active()) return false;
        const text = state.logs.slice(state.head).join("\n");
        if (!text) { showCopyResult(button, "Empty"); return false; }
        const success = await writeClipboard(text);
        showCopyResult(button, success ? "Copied!" : "Failed");
        if (!success) warn("Clipboard unavailable. Open debugger to select and copy manually.");
        return success;
    }

    /* ---------- Safe DOM descriptions ---------- */
    function isElement(node) { return Boolean(node && node.nodeType === 1 && node.tagName); }
    function tag(node) { return isElement(node) ? redact(node.tagName.toLowerCase()) : "(none)"; }
    function safeToken(name) {
        return /^[\w-]+$/.test(name) && !SENSITIVE.test(name) && redact(name) === name;
    }
    function firstChildren(element) {
        const list = [];
        for (let child = element.firstElementChild; child && list.length < LIMITS.children; child = child.nextElementSibling) {
            if (!isOurUI(child)) list.push(child);
        }
        return list;
    }
    function describe(node) {
        if (!isElement(node) || isOurUI(node)) return "(none)";
        let text = tag(node);
        const nodeId = node.getAttribute("id");
        if (nodeId && safeToken(nodeId)) text += `#${trim(redact(nodeId), 50)}`;
        const classes = Array.from(node.classList || []).filter(name => safeToken(name)).slice(0, 3);
        if (classes.length) text += "." + classes.map(name => trim(redact(name), 48)).join(".");
        return trim(text, 180);
    }
    function selectorSegment(node) {
        if (!isElement(node)) return "";
        const nodeId = node.getAttribute("id");
        if (nodeId && /^[A-Za-z_][\w-]{0,60}$/.test(nodeId) && safeToken(nodeId)) {
            return `#${nodeId}`;
        }
        let part = tag(node);
        const classNames = Array.from(node.classList || [])
            .filter(name => /^[A-Za-z_][\w-]{0,45}$/.test(name) && safeToken(name))
            .slice(0, 2);
        part += classNames.map(name => `.${name}`).join("");
        if (node.parentElement) {
            const same = Array.from(node.parentElement.children).filter(sibling => sibling.tagName === node.tagName);
            if (same.length > 1) part += `:nth-of-type(${same.indexOf(node) + 1})`;
        }
        return part;
    }
    function makeSelector(element) {
        const segments = [];
        let current = element;
        for (let step = 0; step < LIMITS.parents && isElement(current); step++) {
            const segment = selectorSegment(current);
            segments.unshift(segment);
            if (segment.startsWith("#")) break;
            current = current.parentElement;
        }
        const selector = segments.join(" > ");
        if (selector.length > 500) return "(selector exceeds safe length)";
        if (redact(selector) !== selector) return "(selector omitted: possible credential)";
        return selector;
    }
    function safeAttributeText(element) {
        const result = [];
        if (!isElement(element)) return "";
        for (const attr of Array.from(element.attributes || [])) {
            if (!SAFE_ATTRIBUTES.has(attr.name) || SENSITIVE.test(attr.name)) continue;
            if (!attr.value.split(/\s+/).every(safeToken)) continue;
            if (attr.name !== "class" && /\s/.test(attr.value)) continue;
            result.push(`${attr.name}="${escapeHTML(trim(redact(attr.value), 90))}"`);
            if (result.length >= 8) break;
        }
        return result.length ? ` ${result.join(" ")}` : "";
    }
    function escapeHTML(value) {
        return String(value).replace(/[&<>"']/g, character => ({
            "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
        })[character]);
    }
    function structuralHTML(element) {
        let budget = LIMITS.nodes;
        const skip = /^(script|style|noscript|template|iframe|object|embed)$/i;
        function recurse(node, depth) {
            if (!isElement(node) || budget-- <= 0) return "";
            const name = tag(node);
            const open = `<${name}${safeAttributeText(node)}>`;
            if (skip.test(name)) return `${open}[contents omitted]</${name}>`;
            if (depth >= 2) return `${open}[descendants omitted]</${name}>`;
            const kids = firstChildren(node);
            const nested = kids.map(child => recurse(child, depth + 1)).join("\n");
            const note = node.children.length > LIMITS.children ? "\n[additional children omitted]" : "";
            return `${open}${nested ? `\n${nested}${note}\n` : "[text omitted]"}</${name}>`;
        }
        return trim(recurse(element, 0), LIMITS.html);
    }
    function reactRootHint(element) {
        let node = element;
        for (let i = 0; i < LIMITS.parents && isElement(node); i++, node = node.parentElement) {
            const candidateId = node.getAttribute("id") || "";
            if (/^(?:react-root|root|__next)$/i.test(candidateId) || node.hasAttribute("data-reactroot")) {
                return `${describe(node)} (heuristic only)`;
            }
        }
        return "Not detected (does not rule out React)";
    }
    function getInspectionReport() {
        const element = state.selected;
        if (!active() || !isElement(element) || !element.isConnected) return "No element selected.";
        const ancestors = [];
        let ancestor = element.parentElement;
        for (let i = 0; i < LIMITS.parents && isElement(ancestor); i++, ancestor = ancestor.parentElement) {
            ancestors.push(`  ${i + 1}. ${describe(ancestor)}`);
        }
        const children = firstChildren(element)
            .map((child, index) => `  ${index + 1}. ${describe(child)}`);
        const page = typeof location !== "undefined" && location.hostname === "www.torn.com"
            ? "www.torn.com" : "(origin omitted)";
        return trim([
            `DOM INSPECTION | ${redact(namespace)}`,
            `Time: ${new Date().toISOString()}`,
            `Page (path and query omitted): ${redact(page)}`,
            `Selected: ${describe(element)}`,
            `Connected: ${element.isConnected}`,
            `Selector (best effort): ${makeSelector(element)}`,
            `React container hint: ${reactRootHint(element)}`,
            `Parent chain:\n${ancestors.join("\n") || "  (none)"}`,
            `Immediate children (${element.children.length}):\n${children.join("\n") || "  (none)"}`,
            `Sibling context: previous=${describe(element.previousElementSibling)}, next=${describe(element.nextElementSibling)}`,
            `Structural preview (text nodes, form values, URLs and scripts omitted; review attributes before sharing):\n${structuralHTML(element)}`,
            `Recent observed mutations (${state.changeLog.length}):\n${state.changeLog.join("\n") || "  (none)"}`
        ].join("\n\n"), LIMITS.report);
    }

    /* ---------- On-demand DOM selection and mutation watch ---------- */
    function active() {
        return !state.destroyed && typeof document !== "undefined" && !document.hidden &&
            (typeof document.hasFocus !== "function" || document.hasFocus());
    }
    function markUI(node) { node.setAttribute("data-tw-debug-ui", ""); }
    function isOurUI(node) {
        return Boolean(isElement(node) && ((node.closest && node.closest("[data-tw-debug-ui]")) ||
            (state.root && state.root.contains(node)) || node === state.highlight));
    }
    function leavePage() {
        if (state.selected || state.picking || state.panelMode === "inspect") stopInspection();
    }
    function onVisibility() { if (!active()) leavePage(); }
    function ensureHighlight() {
        if (state.destroyed || !state.selected || !state.root || state.root.hidden || state.panelMode !== "inspect") return null;
        if (state.highlight && state.highlight.isConnected) return state.highlight;
        if (!document.body) return null;
        const node = document.createElement("div");
        markUI(node);
        node.setAttribute("aria-hidden", "true");
        node.style.cssText = "position:fixed;pointer-events:none;z-index:2147483646;border:2px solid #00dbff;box-shadow:0 0 0 1px #001e28;box-sizing:border-box;display:none";
        document.body.appendChild(node);
        state.highlight = node;
        return node;
    }
    function updateHighlight() {
        if (!active()) return;
        const marker = ensureHighlight();
        if (!marker) return;
        const node = state.selected;
        if (!isElement(node) || !node.isConnected || !state.root || state.root.hidden || state.panelMode !== "inspect") {
            marker.style.display = "none";
            return;
        }
        const rect = node.getBoundingClientRect();
        marker.style.display = "block";
        marker.style.top = `${rect.top}px`;
        marker.style.left = `${rect.left}px`;
        marker.style.width = `${rect.width}px`;
        marker.style.height = `${rect.height}px`;
    }
    function onViewportChanged() {
        if (state.destroyed || !state.selected || state.highlightPending || state.panelMode !== "inspect") return;
        state.highlightPending = true;
        scheduleFrame(() => {
            state.highlightPending = false;
            updateHighlight();
        });
    }
    function setViewportListeners(enable) {
        if (typeof window === "undefined" || enable === state.viewportListeners) return;
        state.viewportListeners = enable;
        const method = enable ? "addEventListener" : "removeEventListener";
        window[method]("blur", leavePage);
        window[method]("pagehide", leavePage);
        document[method]("visibilitychange", onVisibility);
        window[method]("scroll", onViewportChanged, true);
        window[method]("resize", onViewportChanged);
    }
    function removeHighlight() {
        if (state.highlight) { state.highlight.remove(); state.highlight = null; }
    }
    function updateInspector() {
        if (!state.inspectorText || !active() || state.panelMode !== "inspect") return;
        state.inspectorText.textContent = state.selected ? trim([
            `Selected: ${describe(state.selected)}`,
            `Parent: ${describe(state.selected.parentElement)}`,
            `Children: ${state.selected.children.length}`,
            `Selector: ${makeSelector(state.selected)}`,
            `Connected: ${state.selected.isConnected}`,
            `Watch: ${state.watching ? "ON" : "OFF"} | Changes: ${state.changeLog.length}`
        ].join("\n"), 1100) : "Tap Pick, then tap a Torn page element.\nNo page data is collected until inspection is used.";
        if (state.statusBar) state.statusBar.textContent = state.picking ? "PICK MODE: tap a page element or press Esc" : "Inspector idle";
        updateHighlight();
    }
    function suppressPickAction(event) {
        if (isOurUI(event.target)) return;
        event.stopImmediatePropagation();
        // Preserve the browser synthetic click needed for tap selection.
    }
    function onPickClick(event) {
        if (isOurUI(event.target)) return;
        // Capture before Torn/React click handlers so selecting a link does not navigate.
        event.preventDefault();
        event.stopImmediatePropagation();
        if (isElement(event.target)) inspectElement(event.target);
        stopPicker();
    }
    function onPickKey(event) {
        if (event.key === "Escape") {
            event.stopImmediatePropagation();
            event.preventDefault();
            stopPicker();
            updateInspector();
        }
    }
    function startPicker() {
        if (!active() || !state.root || !state.root.isConnected || state.root.hidden || state.picking) return;
        state.picking = true;
        document.addEventListener("click", onPickClick, true);
        ["pointerdown", "pointerup", "touchstart", "touchend", "mousedown", "mouseup"].forEach(type => document.addEventListener(type, suppressPickAction, { capture: true, passive: false }));
        document.addEventListener("keydown", onPickKey, true);
        updateInspector();
    }
    function stopPicker() {
        if (!state.picking) return;
        state.picking = false;
        document.removeEventListener("click", onPickClick, true);
        ["pointerdown", "pointerup", "touchstart", "touchend", "mousedown", "mouseup"].forEach(type => document.removeEventListener(type, suppressPickAction, true));
        document.removeEventListener("keydown", onPickKey, true);
        updateInspector();
    }
    function stopWatch() {
        if (state.observer) state.observer.disconnect();
        state.observer = null;
        state.watching = false;
        state.pendingMutations = 0;
        updateInspector();
    }
    function handleMutations(mutations) {
        if (!active()) { leavePage(); return; }
        if (!state.watching || !state.selected) return;
        const stamp = new Date().toISOString();
        let changed = 0;
        for (const mutation of mutations) {
            if (changed >= 8) break;
            if (isOurUI(mutation.target)) continue;
            if (mutation.type === "childList" &&
                Array.prototype.every.call(mutation.addedNodes, isOurUI) &&
                Array.prototype.every.call(mutation.removedNodes, isOurUI)) continue;
            const detail = mutation.type === "characterData" ? "text node changed (content omitted)" : mutation.type === "attributes"
                ? `attribute ${mutation.attributeName} on ${describe(mutation.target)}`
                : `childList (+${mutation.addedNodes.length}/-${mutation.removedNodes.length}) on ${describe(mutation.target)}`;
            state.changeLog.push(`[${stamp}] ${detail}`);
            changed++;
        }
        while (state.changeLog.length > LIMITS.mutations) state.changeLog.shift();
        if (changed) {
            state.pendingMutations += changed;
            if (!state.mutationLogPending) {
                state.mutationLogPending = true;
                scheduleFrame(() => {
                    state.mutationLogPending = false;
                    const count = state.pendingMutations;
                    state.pendingMutations = 0;
                    if (!active()) { leavePage(); return; }
                    if (count && state.watching) updateInspector();
                    if (count && state.watching) log(`DOM watch: ${count} sampled change(s) near ${describe(state.selected)}`, "DEBUG");
                });
            }
        }
        checkSelection();
    }
    function parentOf(node) {
        return node.parentNode || (node.nodeType === 11 ? node.host : null);
    }
    function checkSelection() {
        if (!state.selected) return;
        if (!active()) { leavePage(); return; }
        if (!state.selected.isConnected || isOurUI(state.selected)) {
            warn("DOM selection detached or replaced. Pick again.");
            stopInspection();
        } else if (state.ancestors.some((node, i) => node !==
            parentOf(i ? state.ancestors[i - 1] : state.selected))) {
            observeParents();
        }
    }
    function observeParents() {
        if (state.parentObserver) state.parentObserver.disconnect();
        state.ancestors = [];
        if (!state.selected || typeof MutationObserver === "undefined") return;
        state.parentObserver = new MutationObserver(records => {
            if (state.watching) handleMutations(records);
            else checkSelection();
        });
        for (let node = state.selected.parentNode; node; node = parentOf(node)) {
            state.ancestors.push(node);
            state.parentObserver.observe(node, { childList: true });
        }
    }
    function watchElement(element = state.selected) {
        if (!active() || !isElement(element) || isOurUI(element) || !element.isConnected || element === document.documentElement || element === document.body) {
            warn("DOM watch requires a specific element, not the document root/body.");
            return false;
        }
        if (typeof MutationObserver === "undefined") {
            warn("MutationObserver is unavailable in this WebView.");
            return false;
        }
        stopWatch();
        if (element !== state.selected && !inspectElement(element)) return false;
        state.changeLog.length = 0;
        // Observe the chosen subtree and direct child lists along its ancestor chain.
        state.observer = new MutationObserver(handleMutations);
        state.observer.observe(element, {
            attributes: true, childList: true, characterData: true, subtree: true,
            attributeFilter: ["class", "id", "role", "aria-expanded", "hidden", "disabled", "data-state"]
        });
        state.watching = true;
        info(`DOM watch enabled: ${describe(element)}`);
        updateInspector();
        return true;
    }
    function moveSelection(direction) {
        const selected = state.selected;
        if (!isElement(selected)) return;
        const next = direction === "parent" ? selected.parentElement : selected.firstElementChild;
        if (next && next !== document.body && next !== document.documentElement) inspectElement(next);
    }
    function inspectElement(element) {
        if (!active() || !isElement(element) || !element.isConnected || (element.ownerDocument && element.ownerDocument !== document) || isOurUI(element) || !ensureUI()) return false;
        if (state.watching && state.selected !== element) stopWatch();
        state.selected = element;
        observeParents();
        if (state.resizeObserver) state.resizeObserver.disconnect();
        if (typeof ResizeObserver === "function") {
            state.resizeObserver = new ResizeObserver(onViewportChanged);
            state.resizeObserver.observe(element);
        }
        state.changeLog.length = 0;
        showPanel("inspect");
        info(`DOM selected: ${describe(element)} | ${makeSelector(element)}`);
        return true;
    }
    function inspect() {
        if (!active() || !showPanel("inspect")) return false;
        startPicker();
        return true;
    }
    function stopInspection() {
        stopPicker();
        stopWatch();
        state.selected = null;
        if (state.parentObserver) state.parentObserver.disconnect();
        state.parentObserver = null;
        state.ancestors = [];
        if (state.resizeObserver) state.resizeObserver.disconnect();
        state.resizeObserver = null;
        state.changeLog.length = 0;
        removeHighlight();
        setViewportListeners(false);
        if (!state.destroyed && state.root && state.root.isConnected && !state.root.hidden) showPanel("logs");
        state.panelMode = "logs";
        if (state.inspectorText) state.inspectorText.textContent = "";
    }
    async function copyInspection(button = null) {
        if (state.destroyed) return false;
        if (!active() || !state.selected || !state.selected.isConnected) { showCopyResult(button, "No selection"); return false; }
        const result = await writeClipboard(getInspectionReport());
        showCopyResult(button, result ? "Copied!" : "Failed");
        return result;
    }

    /* ---------- Compact UI, created on first use ---------- */
    function createButton(text, label, handler) {
        const button = document.createElement("button");
        button.type = "button";
        button.textContent = text;
        button.title = label;
        button.setAttribute("aria-label", label);
        button.className = `${id}-btn`;
        button.addEventListener("click", handler);
        state.controls.set(button, handler);
        return button;
    }
    function ensureStyles() {
        if (state.destroyed) return;
        if (state.style && state.style.isConnected) return;
        if (!document.head && !document.body) return;
        const style = document.createElement("style");
        markUI(style);
        style.id = `${id}-styles`;
        style.textContent = `
          @keyframes ${id}-reset {from{opacity:.7}to{opacity:1}}
          .${id}-flash{animation:${id}-reset 1.3s ease 1}
          #${id}{position:fixed;right:12px;bottom:12px;width:min(430px,calc(100vw - 24px));
            height:320px;max-height:70vh;display:flex;flex-direction:column;gap:8px;padding:10px;
            background:#191919;color:#e2ffe7;border:1px solid #46db85;border-radius:8px;
            box-shadow:0 6px 25px #0009;box-sizing:border-box;font:12px/1.45 monospace;
            z-index:2147483647;touch-action:manipulation}
          #${id}[hidden],#${id} [hidden]{display:none!important}
          #${id} button{font:11px/1.2 sans-serif;min-height:30px;cursor:pointer}
          #${id} .${id}-btn{border:1px solid #616161;border-radius:4px;background:#292929;
            color:#fff;padding:6px;touch-action:manipulation}
          #${id} .${id}-toolbar{display:flex;flex-wrap:wrap;align-items:center;gap:4px}
          #${id} .${id}-title{font-weight:bold;flex:1 1 120px;min-width:0;overflow:hidden;text-overflow:ellipsis}
          #${id} .${id}-body{flex:1;min-height:0;overflow:auto;white-space:pre-wrap;
            overflow-wrap:anywhere;user-select:text}
          #${id} .${id}-actions{display:flex;flex-wrap:wrap;gap:5px;margin-bottom:5px}
          #${id} .${id}-status{font-size:11px;color:#ace3fc}
          #${id} button:focus-visible{outline:2px solid #91dfff;outline-offset:2px}
          @media(max-width:480px){#${id}{right:8px;bottom:8px;width:calc(100vw - 16px);
            height:290px;font-size:11px}}
          @media(prefers-reduced-motion:reduce){.${id}-flash{animation:none}}
        `;
        (document.head || document.body).appendChild(style);
        state.style = style;
    }
    function ensureUI() {
        if (state.destroyed || typeof document === "undefined") return false;
        if (state.root && state.root.isConnected && state.observedBody === document.body) { ensureStyles(); return true; }
        if (state.root && !state.uiObserver && state.root.isConnected) { ensureStyles(); return true; }
        if (state.root) releasePanel();
        if (!document.body) return false;
        ensureStyles();
        const root = document.createElement("section");
        markUI(root);
        root.id = id;
        root.hidden = true;
        root.setAttribute("aria-label", `Debug console: ${namespace}`);
        const toolbar = document.createElement("div");
        toolbar.className = `${id}-toolbar`;
        const title = document.createElement("span");
        title.className = `${id}-title`;
        title.textContent = `🪲 ${namespace}`;
        toolbar.append(title,
            createButton("Copy", "Copy logs", function () { void copy(this); }),
            createButton("Clear", "Clear logs", clear),
            createButton("🔍", "Inspect Torn DOM element", inspect),
            createButton("Hide", "Hide debugger", () => toggleView()));
        const logArea = document.createElement("pre");
        logArea.className = `${id}-body`;
        logArea.style.margin = "0";
        const inspector = document.createElement("div");
        inspector.className = `${id}-body`;
        inspector.hidden = true;
        const actions = document.createElement("div");
        actions.className = `${id}-actions`;
        actions.append(
            createButton("Pick", "Pick element by tapping it", startPicker),
            createButton("↑ Parent", "Inspect parent element", () => moveSelection("parent")),
            createButton("↓ Child", "Inspect first child element", () => moveSelection("child")),
            createButton("Watch", "Watch selected element for DOM mutations", () => { watchElement(); }),
            createButton("Stop watch", "Stop recording changes", stopWatch),
            createButton("Copy DOM", "Copy sanitized DOM report", function () { void copyInspection(this); }),
            createButton("Exit", "Close inspector", stopInspection));
        const status = document.createElement("div");
        status.className = `${id}-status`;
        const details = document.createElement("pre");
        details.style.cssText = "white-space:pre-wrap;overflow-wrap:anywhere;margin:5px 0;font:inherit";
        inspector.append(actions, status, details);
        root.append(toolbar, logArea, inspector);
        document.body.appendChild(root);
        Object.assign(state, { root, logArea, inspector, inspectorText: details, statusBar: status });
        attachUIObserver();
        return true;
    }
    function releasePanel() {
        if (state.uiObserver) state.uiObserver.disconnect();
        state.uiObserver = state.observedBody = null;
        for (const [button, handler] of state.controls) {
            button.removeEventListener("click", handler);
            const saved = state.statuses.get(button);
            if (saved) {
                clearTimeout(saved.timer);
                button.replaceChildren(...saved.nodes);
                state.statuses.delete(button);
            }
        }
        state.controls.clear();
        stopInspection();
        if (state.root) state.root.remove();
        state.root = state.logArea = state.inspector = state.inspectorText = state.statusBar = null;
    }
    function attachUIObserver() {
        if (typeof MutationObserver === "undefined" || !document.body) return;
        if (state.uiObserver) state.uiObserver.disconnect();
        // Only direct children of body, not the constantly changing React subtree.
        state.uiObserver = new MutationObserver(() => {
            if (state.root && (!state.root.isConnected || state.observedBody !== document.body)) {
                releasePanel();
            }
        });
        state.uiObserver.observe(document.body, { childList: true });
        if (document.documentElement) state.uiObserver.observe(document.documentElement, { childList: true });
        state.observedBody = document.body;
    }
    function showPanel(panel) {
        if (!ensureUI()) return false;
        state.root.hidden = false;
        state.panelMode = panel;
        setViewportListeners(panel === "inspect");
        state.logArea.hidden = panel !== "logs";
        state.inspector.hidden = panel !== "inspect";
        if (panel === "logs") renderLogs();
        else updateInspector();
        return true;
    }
    function toggleView() {
        if (!ensureUI()) return false;
        if (!state.root.hidden) {
            // A hidden debugger must not keep an active DOM picker or watch.
            stopInspection();
            state.root.hidden = true;
            return false;
        }
        showPanel("logs");
        return true;
    }

    function destroy() {
        if (state.destroyed) return;
        state.destroyed = true;
        releasePanel();

        for (const handle of state.frames) {
            if (typeof cancelAnimationFrame === "function") cancelAnimationFrame(handle);
        }
        state.frames.clear();
        for (const [button, saved] of state.statuses) {
            clearTimeout(saved.timer);
            button.replaceChildren(...saved.nodes);
        }
        state.statuses.clear();
        if (state.style) state.style.remove();
        removeHighlight();
        state.root = state.logArea = state.inspector = state.inspectorText = state.statusBar = state.style = null;
        clear();
    }

    return Object.freeze({
        log, info, warn, error, copy, clear, toggleView,
        inspect, inspectElement, watchElement, stopInspection,
        getInspectionReport, copyInspection, destroy
    });
}

})(typeof GM_info!=='undefined'&&GM_info?.script?.name?GM_info:{script:{name:'Torn Game Hunting - Russian Roulette Monitor & Filter (FFScouter aware)'}});
