/**
 * Bitácora Digital - Core logic module
 *
 * Provides CRUD operations for logbook entries stored in localStorage.
 */

const STORAGE_KEY = 'bitacoraEntries';

/** Format a date string (YYYY-MM-DD) into a human-readable Spanish locale string. */
function formatDate(dateString) {
    const options = { year: 'numeric', month: 'long', day: 'numeric' };
    return new Date(dateString).toLocaleDateString('es-ES', options);
}

/** Retrieve all entries from localStorage. */
function getEntries() {
    return JSON.parse(localStorage.getItem(STORAGE_KEY)) || [];
}

/** Persist the given entries array to localStorage. */
function saveEntries(entries) {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(entries));
}

/**
 * Create and prepend a new entry.
 * Returns the created entry object, or null if validation fails.
 */
function addEntry(date, title, content) {
    if (!date || !title || !content) {
        return null;
    }

    const entry = {
        id: Date.now(),
        date: date,
        title: title,
        content: content
    };

    const entries = getEntries();
    entries.unshift(entry);
    saveEntries(entries);

    return entry;
}

/** Delete the entry with the given id. Returns true if an entry was removed. */
function deleteEntry(id) {
    const entries = getEntries();
    const filtered = entries.filter(entry => entry.id !== id);

    if (filtered.length === entries.length) {
        return false;
    }

    saveEntries(filtered);
    return true;
}

/**
 * Build the inner HTML for a single entry card.
 * Kept separate so it can be unit-tested without DOM dependencies.
 */
function buildEntryCardHTML(entry) {
    return `
        <div class="entry-header">
            <span class="entry-title">${entry.title}</span>
            <div>
                <span class="entry-date">${formatDate(entry.date)}</span>
                <button class="delete-btn" onclick="handleDeleteEntry(${entry.id})">Borrar</button>
            </div>
        </div>
        <div class="entry-content">${entry.content}</div>
    `;
}

/**
 * Render all entries into the given container element.
 * Clears existing children first.
 */
function renderEntries(container) {
    const entries = getEntries();
    container.innerHTML = '';

    entries.forEach(entry => {
        const card = document.createElement('div');
        card.className = 'entry-card';
        card.innerHTML = buildEntryCardHTML(entry);
        container.appendChild(card);
    });

    return entries.length;
}

/**
 * Initialise the page: set today's date on the date input and render entries.
 */
function loadEntries(dateInput, container) {
    dateInput.valueAsDate = new Date();
    return renderEntries(container);
}

// ----- Exports (CommonJS for Jest, no-op when loaded via <script>) -----
if (typeof module !== 'undefined' && module.exports) {
    module.exports = {
        STORAGE_KEY,
        formatDate,
        getEntries,
        saveEntries,
        addEntry,
        deleteEntry,
        buildEntryCardHTML,
        renderEntries,
        loadEntries
    };
}
