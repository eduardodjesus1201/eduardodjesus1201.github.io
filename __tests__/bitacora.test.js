/**
 * @jest-environment jsdom
 */

const {
    STORAGE_KEY,
    formatDate,
    getEntries,
    saveEntries,
    addEntry,
    deleteEntry,
    buildEntryCardHTML,
    renderEntries,
    loadEntries
} = require('../src/bitacora');

beforeEach(() => {
    localStorage.clear();
    document.body.innerHTML = '';
});

// ---------------------------------------------------------------------------
// formatDate
// ---------------------------------------------------------------------------
describe('formatDate', () => {
    it('formats a YYYY-MM-DD string into Spanish locale', () => {
        const result = formatDate('2025-01-15');
        // Should contain the year, day number, and a Spanish month name
        expect(result).toContain('2025');
        expect(result).toContain('15');
    });

    it('handles single-digit day and month', () => {
        const result = formatDate('2024-03-05');
        expect(result).toContain('2024');
        expect(result).toContain('5');
    });

    it('returns a string for edge-case dates', () => {
        const result = formatDate('2000-12-31');
        expect(typeof result).toBe('string');
        expect(result).toContain('2000');
        expect(result).toContain('31');
    });
});

// ---------------------------------------------------------------------------
// getEntries / saveEntries
// ---------------------------------------------------------------------------
describe('getEntries', () => {
    it('returns an empty array when localStorage is empty', () => {
        expect(getEntries()).toEqual([]);
    });

    it('returns parsed entries from localStorage', () => {
        const data = [{ id: 1, title: 'A' }];
        localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
        expect(getEntries()).toEqual(data);
    });
});

describe('saveEntries', () => {
    it('persists entries to localStorage under the correct key', () => {
        const data = [{ id: 42, title: 'Test' }];
        saveEntries(data);
        expect(JSON.parse(localStorage.getItem(STORAGE_KEY))).toEqual(data);
    });

    it('overwrites previous entries', () => {
        saveEntries([{ id: 1 }]);
        saveEntries([{ id: 2 }, { id: 3 }]);
        expect(getEntries()).toHaveLength(2);
    });
});

// ---------------------------------------------------------------------------
// addEntry
// ---------------------------------------------------------------------------
describe('addEntry', () => {
    it('returns null when date is empty', () => {
        expect(addEntry('', 'title', 'content')).toBeNull();
    });

    it('returns null when title is empty', () => {
        expect(addEntry('2025-01-01', '', 'content')).toBeNull();
    });

    it('returns null when content is empty', () => {
        expect(addEntry('2025-01-01', 'title', '')).toBeNull();
    });

    it('returns null when all fields are empty', () => {
        expect(addEntry('', '', '')).toBeNull();
    });

    it('does not persist anything when validation fails', () => {
        addEntry('', '', '');
        expect(getEntries()).toEqual([]);
    });

    it('creates an entry with the correct fields', () => {
        const entry = addEntry('2025-06-15', 'Mi título', 'Contenido aquí');
        expect(entry).toMatchObject({
            date: '2025-06-15',
            title: 'Mi título',
            content: 'Contenido aquí'
        });
        expect(typeof entry.id).toBe('number');
    });

    it('persists the entry to localStorage', () => {
        addEntry('2025-06-15', 'T', 'C');
        const stored = getEntries();
        expect(stored).toHaveLength(1);
        expect(stored[0].title).toBe('T');
    });

    it('prepends new entries (newest first)', () => {
        addEntry('2025-01-01', 'First', 'c');
        addEntry('2025-02-01', 'Second', 'c');
        const stored = getEntries();
        expect(stored[0].title).toBe('Second');
        expect(stored[1].title).toBe('First');
    });

    it('assigns unique ids to successive entries', () => {
        jest.spyOn(Date, 'now')
            .mockReturnValueOnce(1000)
            .mockReturnValueOnce(2000);
        const a = addEntry('2025-01-01', 'A', 'a');
        const b = addEntry('2025-01-02', 'B', 'b');
        expect(a.id).not.toBe(b.id);
        Date.now.mockRestore();
    });
});

// ---------------------------------------------------------------------------
// deleteEntry
// ---------------------------------------------------------------------------
describe('deleteEntry', () => {
    it('returns false when there are no entries', () => {
        expect(deleteEntry(999)).toBe(false);
    });

    it('returns false when the id does not match', () => {
        saveEntries([{ id: 1, title: 'A' }]);
        expect(deleteEntry(999)).toBe(false);
        expect(getEntries()).toHaveLength(1);
    });

    it('removes the matching entry and returns true', () => {
        saveEntries([{ id: 10, title: 'A' }, { id: 20, title: 'B' }]);
        expect(deleteEntry(10)).toBe(true);
        const remaining = getEntries();
        expect(remaining).toHaveLength(1);
        expect(remaining[0].id).toBe(20);
    });

    it('can delete the only entry, leaving an empty array', () => {
        saveEntries([{ id: 5 }]);
        deleteEntry(5);
        expect(getEntries()).toEqual([]);
    });
});

// ---------------------------------------------------------------------------
// buildEntryCardHTML
// ---------------------------------------------------------------------------
describe('buildEntryCardHTML', () => {
    const sampleEntry = {
        id: 123,
        date: '2025-07-01',
        title: 'Observación',
        content: 'Texto de prueba'
    };

    it('includes the entry title', () => {
        const html = buildEntryCardHTML(sampleEntry);
        expect(html).toContain('Observación');
    });

    it('includes the formatted date', () => {
        const html = buildEntryCardHTML(sampleEntry);
        expect(html).toContain('2025');
    });

    it('includes the entry content', () => {
        const html = buildEntryCardHTML(sampleEntry);
        expect(html).toContain('Texto de prueba');
    });

    it('includes a delete button with the entry id', () => {
        const html = buildEntryCardHTML(sampleEntry);
        expect(html).toContain('handleDeleteEntry(123)');
        expect(html).toContain('Borrar');
    });

    it('applies the expected CSS classes', () => {
        const html = buildEntryCardHTML(sampleEntry);
        expect(html).toContain('entry-header');
        expect(html).toContain('entry-title');
        expect(html).toContain('entry-date');
        expect(html).toContain('entry-content');
        expect(html).toContain('delete-btn');
    });
});

// ---------------------------------------------------------------------------
// renderEntries
// ---------------------------------------------------------------------------
describe('renderEntries', () => {
    let container;

    beforeEach(() => {
        container = document.createElement('div');
        container.id = 'entriesContainer';
        document.body.appendChild(container);
    });

    it('renders nothing when there are no entries', () => {
        const count = renderEntries(container);
        expect(count).toBe(0);
        expect(container.children.length).toBe(0);
    });

    it('renders one card per entry', () => {
        saveEntries([
            { id: 1, date: '2025-01-01', title: 'A', content: 'a' },
            { id: 2, date: '2025-01-02', title: 'B', content: 'b' }
        ]);
        const count = renderEntries(container);
        expect(count).toBe(2);
        expect(container.children.length).toBe(2);
    });

    it('each card has the entry-card class', () => {
        saveEntries([{ id: 1, date: '2025-01-01', title: 'X', content: 'x' }]);
        renderEntries(container);
        expect(container.children[0].className).toBe('entry-card');
    });

    it('clears previous content before re-rendering', () => {
        container.innerHTML = '<p>old</p>';
        saveEntries([{ id: 1, date: '2025-01-01', title: 'Y', content: 'y' }]);
        renderEntries(container);
        expect(container.querySelector('p')).toBeNull();
        expect(container.children.length).toBe(1);
    });

    it('renders entry titles inside the cards', () => {
        saveEntries([{ id: 1, date: '2025-03-10', title: 'Mi título', content: 'c' }]);
        renderEntries(container);
        expect(container.textContent).toContain('Mi título');
    });
});

// ---------------------------------------------------------------------------
// loadEntries
// ---------------------------------------------------------------------------
describe('loadEntries', () => {
    let dateInput;
    let container;

    beforeEach(() => {
        dateInput = document.createElement('input');
        dateInput.type = 'date';
        dateInput.id = 'date';
        container = document.createElement('div');
        container.id = 'entriesContainer';
        document.body.appendChild(dateInput);
        document.body.appendChild(container);
    });

    it('sets the date input to today', () => {
        loadEntries(dateInput, container);
        const today = new Date();
        const inputDate = dateInput.valueAsDate;
        expect(inputDate.getUTCFullYear()).toBe(today.getFullYear());
        expect(inputDate.getUTCMonth()).toBe(today.getMonth());
        expect(inputDate.getUTCDate()).toBe(today.getDate());
    });

    it('renders existing entries into the container', () => {
        saveEntries([{ id: 1, date: '2025-01-01', title: 'Init', content: 'c' }]);
        const count = loadEntries(dateInput, container);
        expect(count).toBe(1);
        expect(container.children.length).toBe(1);
    });

    it('renders zero entries when storage is empty', () => {
        const count = loadEntries(dateInput, container);
        expect(count).toBe(0);
        expect(container.children.length).toBe(0);
    });
});

// ---------------------------------------------------------------------------
// Integration: add then render
// ---------------------------------------------------------------------------
describe('integration: add → render cycle', () => {
    let container;

    beforeEach(() => {
        container = document.createElement('div');
        document.body.appendChild(container);
    });

    it('added entries appear in the rendered output', () => {
        addEntry('2025-05-01', 'Integración', 'Funciona');
        renderEntries(container);
        expect(container.textContent).toContain('Integración');
        expect(container.textContent).toContain('Funciona');
    });

    it('deleted entries disappear from the rendered output', () => {
        const entry = addEntry('2025-05-01', 'Temporal', 'Se borrará');
        deleteEntry(entry.id);
        renderEntries(container);
        expect(container.textContent).not.toContain('Temporal');
    });

    it('handles multiple add-delete cycles correctly', () => {
        jest.spyOn(Date, 'now')
            .mockReturnValueOnce(1000)
            .mockReturnValueOnce(2000)
            .mockReturnValueOnce(3000);
        const e1 = addEntry('2025-01-01', 'E1', 'c1');
        const e2 = addEntry('2025-01-02', 'E2', 'c2');
        addEntry('2025-01-03', 'E3', 'c3');
        Date.now.mockRestore();

        deleteEntry(e2.id);
        renderEntries(container);

        expect(container.children.length).toBe(2);
        expect(container.textContent).toContain('E1');
        expect(container.textContent).not.toContain('E2');
        expect(container.textContent).toContain('E3');
    });
});
