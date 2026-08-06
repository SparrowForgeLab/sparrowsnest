// --- State Management ---
const DEFAULT_STATE = {
    profiles: {
        personal: {
            name: 'Personal',
            columns: [
                { id: 'col-p-1', name: 'General', bookmarks: [{ id: 1, name: 'Google', url: 'https://google.com', icon: '🔍' }] },
                { id: 'col-p-2', name: 'Social', bookmarks: [{ id: 2, name: 'Twitter', url: 'https://twitter.com', icon: '🐦' }] },
                { id: 'col-p-3', name: 'Resources', bookmarks: [] },
                { id: 'col-p-4', name: 'Inbox', bookmarks: [] }
            ]
        },
        work: {
            name: 'Work',
            columns: [
                { id: 'col-w-1', name: 'Dev', bookmarks: [{ id: 3, name: 'GitHub', url: 'https://github.com', icon: '🐙' }] },
                { id: 'col-w-2', name: 'Docs', bookmarks: [] },
                { id: 'col-w-3', name: 'Tools', bookmarks: [] },
                { id: 'col-w-4', name: 'Admin', bookmarks: [] }
            ]
        },
        entertainment: {
            name: 'Entertainment',
            columns: [
                { id: 'col-e-1', name: 'Streaming', bookmarks: [{ id: 4, name: 'YouTube', url: 'https://youtube.com', icon: '📺' }] },
                { id: 'col-e-2', name: 'Gaming', bookmarks: [] },
                { id: 'col-e-3', name: 'Music', bookmarks: [] },
                { id: 'col-e-4', name: 'Feed', bookmarks: [] }
            ]
        },
        private: {
            name: 'Private',
            columns: [
                { id: 'col-pr-1', name: 'Hidden', bookmarks: [] },
                { id: 'col-pr-2', name: 'Vault', bookmarks: [] },
                { id: 'col-pr-3', name: 'Finance', bookmarks: [] },
                { id: 'col-pr-4', name: 'Misc', bookmarks: [] }
            ],
            password: 'nest'
        }
    },
    currentProfile: 'personal',
    settings: {
        searchEngine: 'google',
        columnCount: 4,
        fontSize: 16,
        layoutStyle: 'normal',
        showDaily: true,
        showDock: true
    },
    daily: {
        left: [{ name: 'Mail', url: 'https://mail.google.com', icon: '📧' }],
        right: [{ name: 'Calendar', url: 'https://calendar.google.com', icon: '📅' }]
    },
    dock: [
        { name: 'SparrowForge', url: 'https://sparrowforgelab.com', icon: '🪶' },
        { name: 'ChatGPT', url: 'https://chat.openai.com', icon: '🤖' }
    ]
};

let state = JSON.parse(localStorage.getItem('sparrow_state')) || DEFAULT_STATE;

// Migration for new fields
if (!state.profileOrder) {
    state.profileOrder = ['personal', 'work', 'entertainment', 'private'].filter(k => state.profiles[k]);
    Object.keys(state.profiles).forEach(k => { if (!state.profileOrder.includes(k)) state.profileOrder.push(k); });
    
    const defaultColors = ['#38bdf8', '#fbbf24', '#34d399', '#f87171', '#a78bfa'];
    state.profileOrder.forEach((key, i) => {
        if (!state.profiles[key].color) {
            state.profiles[key].color = defaultColors[i % defaultColors.length];
        }
    });
}
if (state.settings.showDaily === undefined) state.settings.showDaily = true;
if (state.settings.showDock === undefined) state.settings.showDock = true;
if (state.settings.showClock === undefined) state.settings.showClock = false;
if (state.settings.showScratchpad === undefined) state.settings.showScratchpad = false;
if (state.settings.backgroundImage === undefined) state.settings.backgroundImage = '';
if (state.scratchpadText === undefined) state.scratchpadText = '';
if (state.dock === undefined) state.dock = DEFAULT_STATE.dock;

// Clear corrupted scratchpad positions from previous NaN bug
if (state.settings.scratchpadPos && (isNaN(state.settings.scratchpadPos.x) || isNaN(state.settings.scratchpadPos.y))) {
    delete state.settings.scratchpadPos;
    saveState();
}

const searchEngines = {
    google: 'https://www.google.com/search?q=',
    bing: 'https://www.bing.com/search?q=',
    duckduckgo: 'https://duckduckgo.com/?q=',
    brave: 'https://search.brave.com/search?q='
};

// --- DOM Elements ---
const profileTabs = document.getElementById('profile-tabs');
const columnsContainer = document.getElementById('columns-container');
const columnsOuterContainer = document.getElementById('columns-outer-container');
const dailyLeft = document.getElementById('daily-left');
const dailyRight = document.getElementById('daily-right');
const searchInput = document.getElementById('search-input');
const searchEngineSelect = document.getElementById('search-engine-select');
const openSettingsBtn = document.getElementById('open-settings-btn');
const addBookmarkBtn = document.getElementById('add-bookmark-btn');
const closeSettingsBtn = document.getElementById('close-settings-btn');
const settingsOverlay = document.getElementById('settings-overlay');
const addTabContainer = document.getElementById('add-tab-container');
const addTabTrigger = document.getElementById('add-tab-trigger');
const addAnotherBtn = document.getElementById('add-another-btn');
const addBookmarkForm = document.getElementById('add-bookmark-form');
const modalOverlay = document.getElementById('modal-overlay');
const tutorialOverlay = document.getElementById('tutorial-overlay');
const mobileProfileSwitcher = document.getElementById('mobile-profile-switcher');

// Tutorial buttons
const launchTutorialBtn = document.getElementById('launch-tutorial-btn');
const launchTutorialBtnDesktop = document.getElementById('launch-tutorial-btn-desktop');
const closeTutorialBtn = document.getElementById('close-tutorial-btn');
const hamburgerMenuBtn = document.getElementById('hamburger-menu-btn');

// Action Menu Elements
const actionMenuOverlay = document.getElementById('action-menu-overlay');
const actionMenu = document.getElementById('action-menu');
const menuMoveTopBtn = document.getElementById('menu-move-top-btn');
const menuEditBtn = document.getElementById('menu-edit-btn');
const menuDeleteBtn = document.getElementById('menu-delete-btn');
let activeMenuContext = null; // { colIndex, bmIndex }

// Dock Elements
const dockContainer = document.getElementById('dock-container');
const dockInner = document.getElementById('dock-inner');
const dockLinksList = document.getElementById('dock-links-list');
const addDockLinkBtn = document.getElementById('add-dock-link');

// Settings inputs
const setEngine = document.getElementById('setting-search-engine');
const setColumns = document.getElementById('setting-columns');
const setLayout = document.getElementById('setting-layout-style');
const setFont = document.getElementById('setting-font-size');
const setFontMobile = document.getElementById('setting-font-size-mobile');
const setShowDaily = document.getElementById('setting-show-daily');
const setShowDock = document.getElementById('setting-show-dock');
const setSplitRows = document.getElementById('setting-split-rows');
const clockWidget = document.getElementById('clock-widget');
const clockTime = document.getElementById('clock-time');
const clockDate = document.getElementById('clock-date');
const scratchpadToggle = document.getElementById('scratchpad-toggle');
const scratchpadWidget = document.getElementById('scratchpad-widget');
const scratchpadTextarea = document.getElementById('scratchpad-textarea');
const scratchpadCloseBtn = document.getElementById('scratchpad-close-btn');
const setBgImage = document.getElementById('setting-bg-image');
const setShowClock = document.getElementById('setting-show-clock');
const setShowScratchpad = document.getElementById('setting-show-scratchpad');
const glassBackground = document.querySelector('.glass-background');

// Daily editor
const dailyLeftList = document.getElementById('daily-left-list');
const dailyRightList = document.getElementById('daily-right-list');
const addDailyLeftBtn = document.getElementById('add-daily-left');
const addDailyRightBtn = document.getElementById('add-daily-right');

// --- Helper Functions ---

function saveState() {
    localStorage.setItem('sparrow_state', JSON.stringify(state));
}

function applySettings() {
    const root = document.documentElement;
    const accentHex = state.profiles[state.currentProfile]?.color || '#38bdf8';
    root.style.setProperty('--accent-color', accentHex);

    // Convert hex to RGB for transparent glow effects
    const r = parseInt(accentHex.slice(1, 3), 16);
    const g = parseInt(accentHex.slice(3, 5), 16);
    const b = parseInt(accentHex.slice(5, 7), 16);
    root.style.setProperty('--accent-rgb', `${r}, ${g}, ${b}`);

    root.style.setProperty('--base-font-size', `${state.settings.fontSize}px`);

    searchEngineSelect.value = state.settings.searchEngine;
    columnsOuterContainer.dataset.cols = state.settings.columnCount;
    document.body.dataset.layout = state.settings.layoutStyle || 'normal';

    // Toggles
    dailyLeft.classList.toggle('hidden', !state.settings.showDaily);
    dailyRight.classList.toggle('hidden', !state.settings.showDaily);
    dockContainer.classList.toggle('hidden', !state.settings.showDock);

    if (clockWidget) clockWidget.classList.toggle('hidden', !state.settings.showClock);
    if (scratchpadToggle) scratchpadToggle.style.display = state.settings.showScratchpad ? 'flex' : 'none';
    if (!state.settings.showScratchpad && scratchpadWidget) {
        scratchpadWidget.classList.add('hidden');
    } else if (state.settings.showScratchpad && scratchpadWidget) {
        // Restore position if explicitly opened or left open before reload
        if (state.settings.scratchpadPos) {
            scratchpadWidget.style.left = state.settings.scratchpadPos.x + 'px';
            scratchpadWidget.style.top = state.settings.scratchpadPos.y + 'px';
        }
    }

    if (glassBackground) {
        if (state.settings.backgroundImage) {
            glassBackground.style.backgroundImage = `url('${state.settings.backgroundImage}')`;
            glassBackground.style.backgroundSize = 'cover';
            glassBackground.style.backgroundPosition = 'center';
            glassBackground.style.backgroundRepeat = 'no-repeat';
        } else {
            glassBackground.style.backgroundImage = ''; // fallback
        }
    }

    // Sync settings modal inputs
    if (setEngine) setEngine.value = state.settings.searchEngine;
    if (setColumns) setColumns.value = state.settings.columnCount;
    if (setLayout) setLayout.value = state.settings.layoutStyle || 'normal';
    if (setFont) setFont.value = state.settings.fontSize;
    if (setFontMobile) setFontMobile.value = state.settings.fontSize;
    if (setShowDaily) setShowDaily.checked = state.settings.showDaily;
    if (setShowDock) setShowDock.checked = state.settings.showDock;
    if (setBgImage) setBgImage.value = state.settings.backgroundImage || '';
    if (setShowClock) setShowClock.checked = state.settings.showClock;
    if (setShowScratchpad) setShowScratchpad.checked = state.settings.showScratchpad;

    if (state.settings.splitRows !== undefined) {
        if(setSplitRows) setSplitRows.checked = state.settings.splitRows;
        if(columnsContainer) columnsContainer.classList.toggle('split-rows', state.settings.splitRows);
    }

    renderDock(); // Ensure dock reflects state
}

function getFavicon(url) {
    try {
        const domain = new URL(url).hostname;
        return `https://www.google.com/s2/favicons?domain=${domain}&sz=32`;
    } catch (e) {
        return null;
    }
}

function parseNameFromUrl(url) {
    try {
        const hostname = new URL(url).hostname;
        const parts = hostname.replace('www.', '').split('.');
        if (parts.length > 1) {
            return parts[0].charAt(0).toUpperCase() + parts[0].slice(1);
        }
        return hostname;
    } catch (e) {
        return url;
    }
}

function renderIconHTML(item) {
    const icon = item.icon ? item.icon.trim() : '';

    // 1. If user provided a specific icon URL
    if (icon.startsWith('http') || icon.startsWith('/') || icon.startsWith('data:')) {
        return `<img src="${icon}" alt="" style="width:100%;height:100%;object-fit:contain;" onerror="this.outerHTML='<span>🌐</span>'">`;
    }

    // 2. If user provided an emoji/string
    if (icon.length > 0) {
        return `<span>${icon}</span>`;
    }

    // 3. Fallback to Favicon
    const favicon = getFavicon(item.url);
    if (favicon) {
        return `<img src="${favicon}" alt="" style="width:100%;height:100%;object-fit:contain;" onerror="this.outerHTML='<span>🌐</span>'">`;
    }

    // 4. Ultimate fallback
    return `<span>🌐</span>`;
}

// --- Rendering Logic ---

function renderDaily() {
    const renderSide = (side, container) => {
        container.innerHTML = '';
        state.daily[side].forEach((item) => {
            const btn = document.createElement('a');
            btn.href = item.url;
            btn.className = 'daily-icon-btn';
            btn.target = '_blank';
            btn.title = item.name;
            btn.innerHTML = renderIconHTML(item);
            container.appendChild(btn);
        });
    };
    renderSide('left', dailyLeft);
    renderSide('right', dailyRight);
}

function renderDock() {
    if (!state.settings.showDock) return;
    dockInner.innerHTML = '';
    state.dock.forEach((item) => {
        const btn = document.createElement('a');
        btn.href = item.url;
        btn.className = 'dock-item';
        btn.target = '_blank';
        btn.title = item.name;

        const faviconHTML = renderIconHTML(item);
        btn.innerHTML = faviconHTML;

        dockInner.appendChild(btn);
    });
}

function renderProfiles() {
    const profileTabs = document.getElementById('profile-tabs');
    if(profileTabs) profileTabs.innerHTML = '';
    
    const topTabsContainer = document.getElementById('top-tabs-container');
    if(topTabsContainer) topTabsContainer.innerHTML = '';
    
    const mobileSwitcher = document.getElementById('mobile-profile-switcher');
    if (mobileSwitcher) mobileSwitcher.innerHTML = '';

    state.profileOrder.forEach(key => {
        const profile = state.profiles[key];

        // Desktop Tabs
        if(topTabsContainer) {
            const btn = document.createElement('div');
            btn.className = `tab-folder ${state.currentProfile === key ? 'active' : ''}`;
            btn.dataset.profile = key;
            btn.innerHTML = (profile.password ? '🔒 ' : '') + profile.name;
            btn.style.setProperty('--tab-color', profile.color || '#38bdf8');
            btn.addEventListener('click', () => switchProfile(key));
            topTabsContainer.appendChild(btn);
        }

        // Mobile Dropdown
        if (mobileSwitcher) {
            const opt = document.createElement('option');
            opt.value = key;
            opt.textContent = (profile.password ? '🔒 ' : '') + profile.name;
            if (state.currentProfile === key) opt.selected = true;
            mobileSwitcher.appendChild(opt);
        }
    });
}

function switchProfile(profileKey) {
    const profile = state.profiles[profileKey];
    if (profile.password && state.currentProfile !== profileKey) {
        const password = prompt(`Enter password for ${profile.name} profile:`);
        if (password !== profile.password) {
            alert('Incorrect password.');
            return;
        }
    }
    state.currentProfile = profileKey;
    saveState();
    renderProfiles();
    renderColumns();
    applySettings(); // Update accent color
}

function renderColumns() {
    columnsContainer.innerHTML = '';
    const profile = state.profiles[state.currentProfile];
    const columnCount = state.settings.columnCount || 4;

    profile.columns.slice(0, columnCount).forEach((column, colIndex) => {
        const colEl = document.createElement('div');
        colEl.className = 'column';
        colEl.draggable = true;
        colEl.dataset.index = colIndex;
        colEl.dataset.count = column.bookmarks.length;

        colEl.innerHTML = `
            <div class="column-header">
                <span class="column-title" contenteditable="true">${column.name}</span>
            </div>
            <div class="column-bookmarks" id="${column.id}"></div>
        `;

        const titleEl = colEl.querySelector('.column-title');
        titleEl.addEventListener('blur', () => {
            const newName = titleEl.textContent.trim() || 'Untitled Column';
            column.name = newName;
            titleEl.textContent = newName;
            saveState();
        });

        titleEl.addEventListener('keydown', (e) => {
            if (e.key === 'Enter') {
                e.preventDefault();
                titleEl.blur();
            }
        });

        const bookmarksEl = colEl.querySelector('.column-bookmarks');
        column.bookmarks.forEach((bm, bmIndex) => {
            const bmEl = document.createElement('div');
            bmEl.className = 'bookmark-card';
            bmEl.draggable = true;
            bmEl.dataset.index = bmIndex;
            bmEl.dataset.colIndex = colIndex;

            bmEl.innerHTML = `
                <button class="delete-btn" title="Delete">×</button>
                <div class="bookmark-icon-small">
                    ${renderIconHTML(bm)}
                </div>
                <a href="${bm.url}" target="_blank" class="bookmark-name">${bm.name}</a>
            `;

            // Long Press / Right Click to show Action Menu
            let pressTimer;
            const startPress = (e) => {
                if (e.type === 'mousedown' && e.button !== 0) return; // Only left click
                bmEl.classList.add('long-pressing');
                pressTimer = setTimeout(() => {
                    bmEl.classList.remove('long-pressing');
                    showActionMenu(colIndex, bmIndex, e);
                }, 600);
            };

            const cancelPress = () => {
                clearTimeout(pressTimer);
                bmEl.classList.remove('long-pressing');
            };

            // bmEl.addEventListener('mousedown', startPress); // Disabled on desktop to prevent drag conflicts
            bmEl.addEventListener('touchstart', startPress, { passive: true });
            bmEl.addEventListener('mouseup', cancelPress);
            bmEl.addEventListener('mouseleave', cancelPress);
            bmEl.addEventListener('touchend', cancelPress);
            bmEl.addEventListener('touchcancel', cancelPress);

            // Context menu override for edit
            bmEl.addEventListener('contextmenu', (e) => {
                e.preventDefault();
                showActionMenu(colIndex, bmIndex, e);
            });

            // Make the entire card act as a link
            bmEl.addEventListener('click', (e) => {
                // Ignore clicks on action buttons
                if (e.target.closest('.delete-btn') || e.target.closest('.menu-trigger')) return;
                // Native links handle themselves
                if (e.target.closest('.bookmark-name')) return;
                
                window.open(bm.url, '_blank');
            });

            bmEl.addEventListener('dragstart', (e) => {
                e.stopPropagation();
                e.dataTransfer.setData('text/plain', JSON.stringify({ type: 'bookmark', colIndex, bmIndex }));
                bmEl.classList.add('dragging');
            });
            bmEl.addEventListener('dragend', () => bmEl.classList.remove('dragging'));

            bookmarksEl.appendChild(bmEl);
        });

        colEl.addEventListener('dragstart', (e) => {
            if (e.target.className === 'column') {
                e.dataTransfer.setData('text/plain', JSON.stringify({ type: 'column', colIndex }));
            }
        });

        colEl.addEventListener('dragover', (e) => {
            e.preventDefault();
            colEl.classList.add('drag-over');
        });

        colEl.addEventListener('dragleave', () => colEl.classList.remove('drag-over'));

        colEl.addEventListener('drop', (e) => {
            e.preventDefault();
            colEl.classList.remove('drag-over');
            const data = JSON.parse(e.dataTransfer.getData('text/plain'));

            if (data.type === 'bookmark') {
                moveBookmark(data.colIndex, data.bmIndex, colIndex);
            } else if (data.type === 'column') {
                moveColumn(data.colIndex, colIndex);
            }
        });

        columnsContainer.appendChild(colEl);
    });
}

// --- Data Operations ---

function deleteBookmark(colIndex, bmIndex) {
    state.profiles[state.currentProfile].columns[colIndex].bookmarks.splice(bmIndex, 1);
    saveState();
    renderColumns();
}

function moveBookmark(fromCol, fromIdx, toCol) {
    const bookmark = state.profiles[state.currentProfile].columns[fromCol].bookmarks.splice(fromIdx, 1)[0];
    state.profiles[state.currentProfile].columns[toCol].bookmarks.push(bookmark);
    saveState();
    renderColumns();
}

function moveColumn(fromIdx, toIdx) {
    const columns = state.profiles[state.currentProfile].columns;
    const col = columns.splice(fromIdx, 1)[0];
    columns.splice(toIdx, 0, col);
    saveState();
    renderColumns();
}

// --- Search Logic ---

function handleSearch(query) {
    if (!query) return;
    const q = query.trim();
    if (q.startsWith('!')) {
        const parts = q.split(' ');
        const bang = parts[0].toLowerCase();
        const searchTerms = encodeURIComponent(parts.slice(1).join(' '));
        
        const bangs = {
            '!g': 'https://www.google.com/search?q=',
            '!b': 'https://www.bing.com/search?q=',
            '!d': 'https://duckduckgo.com/?q=',
            '!w': 'https://en.wikipedia.org/wiki/Special:Search?search=',
            '!yt': 'https://www.youtube.com/results?search_query='
        };

        if (bangs[bang]) {
            window.open(bangs[bang] + searchTerms, '_blank');
            return;
        }
    }
    const engineUrl = searchEngines[state.settings.searchEngine] || searchEngines.google;
    window.open(engineUrl + encodeURIComponent(query), '_blank');
}

searchInput.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') handleSearch(searchInput.value);
});

searchEngineSelect.addEventListener('change', (e) => {
    state.settings.searchEngine = e.target.value;
    saveState();
    applySettings();
});

// --- Settings Editor Logic ---

function renderDailyEditor() {
    const renderList = (side, container) => {
        container.innerHTML = '';
        state.daily[side].forEach((item, index) => {
            const div = document.createElement('div');
            div.className = 'daily-item';
            div.innerHTML = `
                <input type="text" value="${item.name}" placeholder="Name" class="daily-name">
                <input type="text" value="${item.url}" placeholder="URL" class="daily-url">
                <input type="text" value="${item.icon}" placeholder="Icon" class="daily-icon">
                <button class="btn-secondary remove-daily" style="padding: 0 0.5rem">×</button>
            `;

            div.querySelectorAll('input').forEach(input => {
                input.addEventListener('change', () => {
                    state.daily[side][index] = {
                        name: div.querySelector('.daily-name').value,
                        url: div.querySelector('.daily-url').value,
                        icon: div.querySelector('.daily-icon').value
                    };
                    saveState();
                    renderDaily();
                });
            });

            div.querySelector('.remove-daily').addEventListener('click', () => {
                state.daily[side].splice(index, 1);
                saveState();
                renderDaily();
                renderDailyEditor();
            });

            container.appendChild(div);
        });
    };
    renderList('left', dailyLeftList);
    renderList('right', dailyRightList);
}

function renderDockEditor() {
    dockLinksList.innerHTML = '';
    state.dock.forEach((item, index) => {
        const div = document.createElement('div');
        div.className = 'daily-item';
        div.innerHTML = `
            <input type="text" value="${item.name}" placeholder="Name" class="dock-name">
            <input type="text" value="${item.url}" placeholder="URL" class="dock-url">
            <input type="text" value="${item.icon}" placeholder="Icon" class="dock-icon">
            <button class="btn-secondary remove-dock" style="padding: 0 0.5rem">×</button>
        `;

        div.querySelectorAll('input').forEach(input => {
            input.addEventListener('change', () => {
                state.dock[index] = {
                    name: div.querySelector('.dock-name').value,
                    url: div.querySelector('.dock-url').value,
                    icon: div.querySelector('.dock-icon').value
                };
                saveState();
                renderDock();
            });
        });

        div.querySelector('.remove-dock').addEventListener('click', () => {
            state.dock.splice(index, 1);
            saveState();
            renderDock();
            renderDockEditor();
        });

        dockLinksList.appendChild(div);
    });
}

function renderTabsManager() {
    const list = document.getElementById('tabs-manager-list');
    if(!list) return;
    list.innerHTML = '';
    state.profileOrder.forEach((key, index) => {
        const profile = state.profiles[key];
        const div = document.createElement('div');
        div.className = 'daily-item'; // Reuse styling
        div.innerHTML = `
            <input type="text" value="${profile.name}" placeholder="Name" class="tab-name-input">
            <input type="color" value="${profile.color || '#38bdf8'}" class="tab-color-input" style="width: 50px; padding: 0.2rem; cursor: pointer;">
            <input type="password" value="${profile.password || ''}" placeholder="Password (Optional)" class="tab-pwd-input">
            <button class="btn-secondary remove-tab-btn" style="padding: 0 0.5rem" ${state.profileOrder.length === 1 ? 'disabled' : ''}>×</button>
        `;

        const saveChanges = () => {
            profile.name = div.querySelector('.tab-name-input').value;
            profile.color = div.querySelector('.tab-color-input').value;
            profile.password = div.querySelector('.tab-pwd-input').value;
            saveState(); renderProfiles(); applySettings();
        };

        div.querySelector('.tab-name-input').addEventListener('change', saveChanges);
        div.querySelector('.tab-color-input').addEventListener('input', saveChanges);
        div.querySelector('.tab-pwd-input').addEventListener('change', saveChanges);

        div.querySelector('.remove-tab-btn').addEventListener('click', () => {
            if(state.profileOrder.length === 1) return;
            if(confirm(`Delete the tab "${profile.name}" and all its bookmarks?`)) {
                state.profileOrder.splice(index, 1);
                delete state.profiles[key];
                if(state.currentProfile === key) {
                    state.currentProfile = state.profileOrder[0];
                }
                saveState(); renderProfiles(); applySettings(); renderTabsManager(); renderColumns();
            }
        });

        list.appendChild(div);
    });
}

const addNewTabBtn = document.getElementById('add-new-tab-btn');
if(addNewTabBtn) {
    addNewTabBtn.addEventListener('click', () => {
        const newKey = 'profile-' + Date.now();
        state.profiles[newKey] = {
            name: 'New Tab',
            color: '#34d399',
            columns: [ { id: 'col-'+newKey+'-1', name: 'General', bookmarks: [] } ],
            password: ''
        };
        state.profileOrder.push(newKey);
        saveState(); renderTabsManager(); renderProfiles();
    });
}

addDailyLeftBtn.addEventListener('click', () => {
    state.daily.left.push({ name: '', url: '', icon: '🌐' });
    renderDailyEditor();
});

addDailyRightBtn.addEventListener('click', () => {
    state.daily.right.push({ name: '', url: '', icon: '🌐' });
    renderDailyEditor();
});

addDockLinkBtn.addEventListener('click', () => {
    state.dock.push({ name: '', url: '', icon: '🌐' });
    renderDockEditor();
});

// --- Setting Listeners ---

setEngine.addEventListener('change', (e) => {
    state.settings.searchEngine = e.target.value;
    saveState(); applySettings();
});

if (setLayout) {
    setLayout.addEventListener('change', (e) => {
        state.settings.layoutStyle = e.target.value;
        saveState(); applySettings(); renderColumns();
    });
}

setColumns.addEventListener('change', (e) => {
    const newCount = parseInt(e.target.value);
    state.settings.columnCount = newCount;

    // Provision new columns if needed for ALL profiles (to avoid inconsistency)
    const MAX_COLS = 12;
    Object.keys(state.profiles).forEach(key => {
        const profile = state.profiles[key];
        while (profile.columns.length < newCount && profile.columns.length < MAX_COLS) {
            profile.columns.push({
                id: `col-${key}-${profile.columns.length + 1}`,
                name: `New Column ${profile.columns.length + 1}`,
                bookmarks: []
            });
        }
    });

    saveState(); applySettings(); renderColumns();
});

setSplitRows.addEventListener('change', (e) => {
    state.settings.splitRows = e.target.checked;
    saveState(); applySettings();
});

if (setFontMobile) {
    setFontMobile.addEventListener('change', (e) => {
        state.settings.fontSize = parseInt(e.target.value);
        saveState(); applySettings();
    });
}

setShowDaily.addEventListener('change', (e) => {
    state.settings.showDaily = e.target.checked;
    saveState(); applySettings();
});

setShowDock.addEventListener('change', (e) => {
    state.settings.showDock = e.target.checked;
    saveState(); applySettings();
});

if(setBgImage) {
    setBgImage.addEventListener('change', (e) => {
        state.settings.backgroundImage = e.target.value.trim();
        saveState(); applySettings();
    });
}

if(setShowClock) {
    setShowClock.addEventListener('change', (e) => {
        state.settings.showClock = e.target.checked;
        saveState(); applySettings();
    });
}

if(setShowScratchpad) {
    setShowScratchpad.addEventListener('change', (e) => {
        state.settings.showScratchpad = e.target.checked;
        saveState(); applySettings();
    });
}

// --- Modal & Data Ops ---

// Dock Drag and Drop
dockContainer.addEventListener('dragover', (e) => {
    e.preventDefault();
    dockContainer.classList.add('active'); // Slide up on drag over
});

dockContainer.addEventListener('dragleave', () => {
    dockContainer.classList.remove('active');
});

dockContainer.addEventListener('drop', (e) => {
    e.preventDefault();
    dockContainer.classList.remove('active');
    const data = JSON.parse(e.dataTransfer.getData('text/plain'));

    if (data.type === 'bookmark') {
        const bookmark = state.profiles[state.currentProfile].columns[data.colIndex].bookmarks.splice(data.bmIndex, 1)[0];
        state.dock.push(bookmark);
        saveState();
        renderColumns();
        renderDock();
    }
});

openSettingsBtn.addEventListener('click', () => {
    settingsOverlay.classList.remove('hidden');
    renderTabsManager();
    renderDailyEditor();
    renderDockEditor();
});

// Bulk Add Logic
document.getElementById('bulk-add-btn').addEventListener('click', () => {
    const input = document.getElementById('bulk-urls-input').value;
    const urls = input.split('\n').map(u => u.trim()).filter(u => u.length > 0);
    if (urls.length === 0) return;
    urls.forEach(url => {
        const name = parseNameFromUrl(url);
        state.profiles[state.currentProfile].columns[0].bookmarks.push({ id: Date.now() + Math.random(), name, url, icon: '🌐' });
    });
    saveState(); renderColumns();
    document.getElementById('bulk-urls-input').value = '';
    alert(`Added ${urls.length} bookmarks.`);
});

// Export/Import
document.getElementById('export-data-btn').addEventListener('click', () => {
    const dataStr = JSON.stringify(state, null, 2);
    const blob = new Blob([dataStr], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'sparrows_nest_backup.json';
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 100);
});

document.getElementById('import-data-trigger-btn').addEventListener('click', () => document.getElementById('import-data-input').click());
document.getElementById('import-data-input').addEventListener('change', (e) => {
    const file = e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
        try {
            const imported = JSON.parse(ev.target.result);
            if (imported.profiles && confirm('Restore backup and overwrite current setup?')) {
                state = imported; saveState(); location.reload();
            }
        } catch (err) { alert('Invalid file.'); }
    };
    reader.readAsText(file);
});

document.getElementById('import-html-trigger-btn').addEventListener('click', () => document.getElementById('import-html-input').click());
document.getElementById('import-html-input').addEventListener('change', (e) => {
    const file = e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
        const text = ev.target.result;
        // Flexible Regex to find <A HREF="...">Label</A> (Netscape/Browser Export format)
        const regex = /<a\s+href="([^"]+)"[^>]*>([\s\S]*?)<\/a>/gi;
        let match;
        const imported = [];
        while ((match = regex.exec(text)) !== null) {
            const label = match[2].trim() || "Imported Link";
            imported.push({
                id: Date.now() + Math.random(),
                name: label,
                url: match[1].trim(),
                icon: ''
            });
        }

        if (imported.length > 0 && confirm(`Import ${imported.length} bookmarks into the current profile?`)) {
            const profile = state.profiles[state.currentProfile];
            // Find "Inbox" column or use the last one
            let targetCol = profile.columns.find(c => c.name.toLowerCase() === 'inbox');
            if (!targetCol) targetCol = profile.columns[profile.columns.length - 1];

            targetCol.bookmarks.push(...imported);
            saveState();
            renderColumns();
            alert(`Successfully imported ${imported.length} bookmarks to ${targetCol.name}.`);
        } else if (imported.length === 0) {
            alert('No bookmarks found in the file.');
        }
    };
    reader.readAsText(file);
});

// Init
function init() {
    applySettings();
    renderProfiles();
    renderDaily();
    renderColumns();

// Check for first-time user
    if (!localStorage.getItem('sparrow_onboarded')) {
        tutorialOverlay.classList.remove('hidden');
    }

    // Process New! Tags (Hide if > 21 days old)
    document.querySelectorAll('.new-tag').forEach(tag => {
        const dateStr = tag.getAttribute('data-date');
        if (dateStr) {
            const featureDate = new Date(dateStr);
            const now = new Date();
            const diffTime = now - featureDate;
            const diffDays = Math.floor(diffTime / (1000 * 60 * 60 * 24)); 
            if (diffDays > 21) {
                tag.classList.add('expired');
            }
        }
    });
}
init();

closeSettingsBtn.addEventListener('click', () => settingsOverlay.classList.add('hidden'));
if (addBookmarkBtn) {
    addBookmarkBtn.addEventListener('click', () => {
        resetModal();
        modalOverlay.classList.remove('hidden');
    });
}
if (addTabTrigger) {
    addTabTrigger.addEventListener('click', () => {
        resetModal();
        modalOverlay.classList.remove('hidden');
    });
}
document.getElementById('cancel-btn').addEventListener('click', () => {
    modalOverlay.classList.add('hidden');
    resetModal();
});

modalOverlay.addEventListener('click', (e) => {
    if (e.target === modalOverlay) {
        modalOverlay.classList.add('hidden');
        resetModal();
    }
});

// Tutorial Handlers
const openTutorial = () => {
    settingsOverlay.classList.add('hidden');
    tutorialOverlay.classList.remove('hidden');
};

if (launchTutorialBtn) launchTutorialBtn.addEventListener('click', openTutorial);
if (launchTutorialBtnDesktop) launchTutorialBtnDesktop.addEventListener('click', openTutorial);

hamburgerMenuBtn.addEventListener('click', () => {
    settingsOverlay.classList.remove('hidden');
});

closeTutorialBtn.addEventListener('click', () => {
    tutorialOverlay.classList.add('hidden');
    localStorage.setItem('sparrow_onboarded', 'true');
});

addBookmarkForm.addEventListener('submit', (e) => {
    e.preventDefault();
    handleAddBookmark(false);
});

if (addAnotherBtn) {
    addAnotherBtn.addEventListener('click', (e) => {
        e.preventDefault();
        handleAddBookmark(true);
    });
}

// Auto-populate name from URL
document.getElementById('bookmark-url').addEventListener('input', (e) => {
    const nameInput = document.getElementById('bookmark-name');
    const urlValue = e.target.value.trim();
    if (nameInput.value.trim() === "" && urlValue !== "") {
        nameInput.value = parseNameFromUrl(urlValue);
    }
});

function handleAddBookmark(keepOpen) {
    const editColIndex = document.getElementById('edit-col-index').value;
    const editBmIndex = document.getElementById('edit-bm-index').value;
    const isEditing = editColIndex !== "" && editBmIndex !== "";

    let name = document.getElementById('bookmark-name').value.trim();
    const url = document.getElementById('bookmark-url').value.trim();
    const icon = document.getElementById('bookmark-icon').value.trim();
    if (!url) return;
    if (!name) name = parseNameFromUrl(url);

    if (isEditing) {
        const bm = state.profiles[state.currentProfile].columns[editColIndex].bookmarks[editBmIndex];
        bm.name = name;
        bm.url = url;
        bm.icon = icon;
    } else {
        state.profiles[state.currentProfile].columns[0].bookmarks.push({ id: Date.now(), name, url, icon });
    }

    saveState();
    renderColumns();

    if (keepOpen && !isEditing) {
        addBookmarkForm.reset();
        document.getElementById('bookmark-name').focus();
    } else {
        modalOverlay.classList.add('hidden');
        resetModal();
    }
}

function showActionMenu(colIndex, bmIndex, event) {
    activeMenuContext = { colIndex, bmIndex };

    // Position menu
    let x = 0, y = 0;
    if (event.touches && event.touches[0]) {
        x = event.touches[0].clientX;
        y = event.touches[0].clientY;
    } else {
        x = event.clientX;
        y = event.clientY;
    }

    actionMenu.style.left = `${Math.min(x, window.innerWidth - 200)}px`;
    actionMenu.style.top = `${Math.min(y, window.innerHeight - 150)}px`;

    // Fallback for mobile centering if coordinates are weird
    if (window.innerWidth < 600) {
        actionMenu.style.left = '50%';
        actionMenu.style.top = '50%';
        actionMenu.style.transform = 'translate(-50%, -50%)';
    } else {
        actionMenu.style.transform = 'none';
    }

    actionMenuOverlay.classList.remove('hidden');
}

function hideActionMenu() {
    actionMenuOverlay.classList.add('hidden');
    activeMenuContext = null;
}

// Action Menu Handlers
menuMoveTopBtn.addEventListener('click', () => {
    if (activeMenuContext) {
        const { colIndex, bmIndex } = activeMenuContext;
        if (bmIndex > 0) {
            const arr = state.profiles[state.currentProfile].columns[colIndex].bookmarks;
            const bm = arr.splice(bmIndex, 1)[0];
            arr.unshift(bm);
            saveState();
            renderColumns();
        }
        hideActionMenu();
    }
});

menuEditBtn.addEventListener('click', () => {
    if (activeMenuContext) {
        openEditModal(activeMenuContext.colIndex, activeMenuContext.bmIndex);
        hideActionMenu();
    }
});

menuDeleteBtn.addEventListener('click', () => {
    if (activeMenuContext) {
        if (confirm('Delete this bookmark?')) {
            deleteBookmark(activeMenuContext.colIndex, activeMenuContext.bmIndex);
        }
        hideActionMenu();
    }
});

actionMenuOverlay.addEventListener('click', (e) => {
    if (e.target === actionMenuOverlay) hideActionMenu();
});

function openEditModal(colIndex, bmIndex) {
    const bm = state.profiles[state.currentProfile].columns[colIndex].bookmarks[bmIndex];
    document.getElementById('modal-title').textContent = 'Edit Bookmark';
    document.getElementById('edit-col-index').value = colIndex;
    document.getElementById('edit-bm-index').value = bmIndex;
    document.getElementById('bookmark-name').value = bm.name;
    document.getElementById('bookmark-url').value = bm.url;
    document.getElementById('bookmark-icon').value = bm.icon || '';
    document.getElementById('add-bookmark-btn-final').textContent = 'Save Changes';
    document.getElementById('add-another-btn').style.display = 'none';
    modalOverlay.classList.remove('hidden');
}

function resetModal() {
    addBookmarkForm.reset();
    document.getElementById('modal-title').textContent = 'Add New Bookmark';
    document.getElementById('edit-col-index').value = '';
    document.getElementById('edit-bm-index').value = '';
    document.getElementById('add-bookmark-btn-final').textContent = 'Add';
    document.getElementById('add-another-btn').style.display = 'block';

    // Ensure mobile tab is closed when modal is reset
    if (addTabContainer) {
        addTabContainer.classList.remove('active');
    }
}

// Settings Overlay backdrop click
settingsOverlay.addEventListener('click', (e) => {
    if (e.target === settingsOverlay) settingsOverlay.classList.add('hidden');
});

tutorialOverlay.addEventListener('click', (e) => {
    if (e.target === tutorialOverlay) {
        tutorialOverlay.classList.add('hidden');
        localStorage.setItem('sparrow_onboarded', 'true');
    }
});

// Mobile Backup Handlers
document.getElementById('export-btn-mobile').addEventListener('click', () => {
    document.getElementById('export-data-btn').click();
});

document.getElementById('import-btn-mobile').addEventListener('click', () => {
    document.getElementById('import-data-trigger-btn').click();
});

// Mobile Profile Switcher Handler
if (mobileProfileSwitcher) {
    mobileProfileSwitcher.addEventListener('change', (e) => {
        const selected = e.target.value;
        if (selected !== state.currentProfile) {
            switchProfile(selected);
        }
    });
}
// Slide-in Add Tab Handler: Toggle on click. If already open, open modal.
if (addTabTrigger) {
    addTabTrigger.addEventListener('click', (e) => {
        if (addTabContainer.classList.contains('active')) {
            // If already open, clicking again opens modal
            modalOverlay.classList.remove('hidden');
            // Keep it open or close? User said: "It won't slide away until the user touches the tab again or taps the link to add a new bookmark"
            // So we leave it active for now or close on modal open.
            addTabContainer.classList.remove('active');
        } else {
            addTabContainer.classList.add('active');
        }
    });
}

// --- Power User Interactions ---

if (scratchpadToggle) {
    scratchpadToggle.addEventListener('click', () => {
        scratchpadWidget.classList.toggle('hidden');
        if (!scratchpadWidget.classList.contains('hidden')) {
            scratchpadTextarea.focus();
            if (state.settings.scratchpadPos) {
                scratchpadWidget.style.left = state.settings.scratchpadPos.x + 'px';
                scratchpadWidget.style.top = state.settings.scratchpadPos.y + 'px';
            }
        }
    });
}

if (scratchpadCloseBtn) {
    scratchpadCloseBtn.addEventListener('click', () => {
        scratchpadWidget.classList.add('hidden');
    });
}

// Scratchpad Drag Implementation
if (scratchpadWidget) {
    const handle = scratchpadWidget.querySelector('.drag-handle');
    let isDragging = false;
    let startX, startY, initialX, initialY;

    handle.addEventListener('mousedown', (e) => {
        if (e.target === scratchpadCloseBtn) return;
        isDragging = true;
        
        const rect = scratchpadWidget.getBoundingClientRect();
        initialX = rect.left;
        initialY = rect.top;
        startX = e.clientX;
        startY = e.clientY;
        
        document.addEventListener('mousemove', drag);
        document.addEventListener('mouseup', stopDrag);
    });

    const drag = (e) => {
        if (!isDragging) return;
        e.preventDefault();
        const deltaX = e.clientX - startX;
        const deltaY = e.clientY - startY;
        
        let newX = initialX + deltaX;
        let newY = initialY + deltaY;
        
        // rudimentary bounds check
        if (newX < 0) newX = 0;
        if (newY < 0) newY = 0;
        if (newX > window.innerWidth - 100) newX = window.innerWidth - 100;
        
        scratchpadWidget.style.left = newX + 'px';
        scratchpadWidget.style.top = newY + 'px';
    };

    const stopDrag = () => {
        if (!isDragging) return;
        isDragging = false;
        document.removeEventListener('mousemove', drag);
        document.removeEventListener('mouseup', stopDrag);
        
        // Save pos safely using computed rect to prevent NaN corruption
        const rect = scratchpadWidget.getBoundingClientRect();
        state.settings.scratchpadPos = {
            x: rect.left,
            y: rect.top
        };
        saveState();
    };
}

if (scratchpadTextarea) {
    scratchpadTextarea.value = state.scratchpadText || '';
    scratchpadTextarea.addEventListener('input', (e) => {
        state.scratchpadText = e.target.value;
        saveState();
    });
}

function updateClock() {
    if (!state.settings.showClock) return;
    const now = new Date();
    
    let hours = now.getHours();
    const ampm = hours >= 12 ? 'PM' : 'AM';
    hours = hours % 12;
    hours = hours ? hours : 12;
    const minutes = now.getMinutes().toString().padStart(2, '0');
    
    if (clockTime) clockTime.textContent = `${hours}:${minutes} ${ampm}`;
    
    const options = { weekday: 'long', month: 'short', day: 'numeric' };
    if (clockDate) clockDate.textContent = now.toLocaleDateString(undefined, options);
}

setInterval(updateClock, 1000);
updateClock();

document.addEventListener('keydown', (e) => {
    // Esc closes modals and widgets
    if (e.key === 'Escape') {
        settingsOverlay.classList.add('hidden');
        if (typeof modalOverlay !== 'undefined' && modalOverlay) modalOverlay.classList.add('hidden');
        if (typeof tutorialOverlay !== 'undefined' && tutorialOverlay) tutorialOverlay.classList.add('hidden');
        if (scratchpadWidget) scratchpadWidget.classList.add('hidden');
        if (actionMenuOverlay) actionMenuOverlay.classList.add('hidden');
        if (document.activeElement) document.activeElement.blur();
    }
    
    // Alt + 1-9 for dock
    if (e.altKey && e.key >= '1' && e.key <= '9') {
        const index = parseInt(e.key) - 1;
        if (state.dock && state.dock[index]) {
            e.preventDefault();
            window.open(state.dock[index].url, '_blank');
        }
    }
});

// '/' to focus search ONLY if not already typing somewhere
document.addEventListener('keyup', (e) => {
    if (e.key === '/' && document.activeElement.tagName !== 'INPUT' && document.activeElement.tagName !== 'TEXTAREA') {
        if (searchInput) {
            searchInput.focus();
        }
    }
});
