/*
 * Notes app.
 *
 * Notes live in localStorage. The list on the left can be filtered with a
 * search field; the editor on the right saves as you type. Everything the
 * user can see comes from the translation dictionary below.
 */

"use strict";

/* ---------------------------------------------------------------- strings */

/*
 * Every piece of text the user can see lives here. Nothing visible is
 * hardcoded in index.html or further down in this file.
 */
const TRANSLATIONS = {
  en: {
    appTitle: "Notes",
    languageLabel: "Language",
    notesHeading: "Notes",
    newNote: "New note",
    noNotesYet: "No notes yet. Create your first one.",
    editorHeading: "Note editor",
    noNoteSelected: "No note selected.",
    titleLabel: "Title",
    bodyLabel: "Note",
    titlePlaceholder: "Title",
    bodyPlaceholder: "Write your note…",
    untitled: "Untitled note",
    openNote: "Open note",
    deleteNote: "Delete note",
    confirmDelete: "Delete this note? This cannot be undone.",
    saving: "Saving…",
    saved: "Saved",
    searchLabel: "Search notes",
    searchPlaceholder: "Search…",
    noSearchResults: "No note matches your search.",
    backToList: "Back to list",
  },
  de: {
    appTitle: "Notizen",
    languageLabel: "Sprache",
    notesHeading: "Notizen",
    newNote: "Neue Notiz",
    noNotesYet: "Noch keine Notizen. Lege die erste an.",
    editorHeading: "Notiz bearbeiten",
    noNoteSelected: "Keine Notiz ausgewählt.",
    titleLabel: "Titel",
    bodyLabel: "Notiz",
    titlePlaceholder: "Titel",
    bodyPlaceholder: "Schreibe deine Notiz…",
    untitled: "Notiz ohne Titel",
    openNote: "Notiz öffnen",
    deleteNote: "Notiz löschen",
    confirmDelete:
      "Diese Notiz löschen? Das lässt sich nicht rückgängig machen.",
    saving: "Wird gespeichert…",
    saved: "Gespeichert",
    searchLabel: "Notizen durchsuchen",
    searchPlaceholder: "Suchen…",
    noSearchResults: "Keine Notiz passt zu deiner Suche.",
    backToList: "Zurück zur Liste",
  },
};

const DEFAULT_LANGUAGE = "en";

/** Look up a visible string in the current language. */
function t(key) {
  const dictionary = TRANSLATIONS[state.language] || TRANSLATIONS[DEFAULT_LANGUAGE];
  return dictionary[key] || key;
}

/* ---------------------------------------------------------------- storage */

const NOTES_KEY = "notes-app:notes";
const LANGUAGE_KEY = "notes-app:language";

/*
 * localStorage can throw: private browsing, a full quota, or a browser that
 * blocks site data. The app should still run, it just cannot remember.
 */
function readStorage(key) {
  try {
    return window.localStorage.getItem(key);
  } catch (error) {
    console.warn("Could not read from localStorage:", error);
    return null;
  }
}

function writeStorage(key, value) {
  try {
    window.localStorage.setItem(key, value);
  } catch (error) {
    console.warn("Could not write to localStorage:", error);
  }
}

/** A stored note must have an id and the two text fields. */
function isValidNote(note) {
  return (
    note !== null &&
    typeof note === "object" &&
    typeof note.id === "string" &&
    typeof note.title === "string" &&
    typeof note.body === "string"
  );
}

function loadNotes() {
  const raw = readStorage(NOTES_KEY);
  if (!raw) return [];

  try {
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(isValidNote);
  } catch (error) {
    console.warn("Stored notes are not readable, starting empty:", error);
    return [];
  }
}

function saveNotes() {
  writeStorage(NOTES_KEY, JSON.stringify(state.notes));
}

function loadLanguage() {
  const stored = readStorage(LANGUAGE_KEY);
  return stored in TRANSLATIONS ? stored : DEFAULT_LANGUAGE;
}

/* ------------------------------------------------------------------ state */

const state = {
  notes: [],
  selectedId: null,
  language: DEFAULT_LANGUAGE,
  // Deliberately not persisted: a search is about the current moment.
  searchQuery: "",
  /*
   * Which half of the app is in front. Only has an effect below the layout
   * breakpoint in style.css, where list and editor cannot sit side by side.
   * On a wide screen both are visible and this value is ignored.
   */
  mobileView: "list",
};

/* --------------------------------------------------------------- elements */

const elements = {
  html: document.documentElement,
  page: document.body,
  languageSelect: document.getElementById("language-select"),
  backToList: document.getElementById("back-to-list"),
  newNoteButton: document.getElementById("new-note-button"),
  search: document.getElementById("note-search"),
  noteList: document.getElementById("note-list"),
  noteListEmpty: document.getElementById("note-list-empty"),
  editor: document.getElementById("editor"),
  editorEmpty: document.getElementById("editor-empty"),
  title: document.getElementById("note-title"),
  body: document.getElementById("note-body"),
  saveStatus: document.getElementById("save-status"),
};

/* --------------------------------------------------------------- rendering */

/** Fill every element carrying a data-i18n attribute with the current language. */
function renderTranslations() {
  elements.html.lang = state.language;

  document.querySelectorAll("[data-i18n]").forEach((element) => {
    element.textContent = t(element.dataset.i18n);
  });

  document.querySelectorAll("[data-i18n-placeholder]").forEach((element) => {
    element.placeholder = t(element.dataset.i18nPlaceholder);
  });

  // The save status is set from code, so it carries its key in a data
  // attribute and is translated from there.
  const statusKey = elements.saveStatus.dataset.statusKey;
  elements.saveStatus.textContent = statusKey ? t(statusKey) : "";
}

function formatDate(timestamp) {
  const date = new Date(timestamp);
  if (Number.isNaN(date.getTime())) return "";

  return date.toLocaleString(state.language, {
    dateStyle: "medium",
    timeStyle: "short",
  });
}

/*
 * Live search over title and body, case-insensitive. An empty query matches
 * everything, so the list behaves exactly as before when nothing is typed.
 */
function getVisibleNotes() {
  const query = state.searchQuery.trim().toLowerCase();
  if (!query) return state.notes;

  return state.notes.filter(
    (note) =>
      note.title.toLowerCase().includes(query) ||
      note.body.toLowerCase().includes(query),
  );
}

function renderNoteList() {
  elements.noteList.replaceChildren();

  const visibleNotes = getVisibleNotes();

  visibleNotes.forEach((note) => {
    const item = document.createElement("li");
    item.className = "note-list-item";
    if (note.id === state.selectedId) {
      item.setAttribute("aria-current", "true");
    }

    const title = document.createElement("span");
    title.className = "note-list-item-title";
    if (note.title.trim()) {
      title.textContent = note.title;
    } else {
      title.textContent = t("untitled");
      title.classList.add("is-untitled");
    }

    const date = document.createElement("span");
    date.className = "note-list-item-date";
    date.textContent = formatDate(note.updatedAt);

    const open = document.createElement("button");
    open.type = "button";
    open.className = "note-list-item-open";
    open.setAttribute("aria-label", t("openNote"));
    open.append(title, date);
    open.addEventListener("click", () => selectNote(note.id));

    const remove = document.createElement("button");
    remove.type = "button";
    remove.className = "note-list-item-delete";
    remove.setAttribute("aria-label", t("deleteNote"));
    remove.textContent = "×";
    remove.addEventListener("click", () => deleteNote(note.id));

    item.append(open, remove);
    elements.noteList.append(item);
  });

  /*
   * Two different empty lists: there are no notes at all, or a search has
   * filtered them all away. The message has to say which one it is.
   */
  const emptyKey = state.searchQuery.trim() ? "noSearchResults" : "noNotesYet";
  elements.noteListEmpty.dataset.i18n = emptyKey;
  elements.noteListEmpty.textContent = t(emptyKey);
  elements.noteListEmpty.hidden = visibleNotes.length > 0;
}

function renderEditor() {
  const note = state.notes.find((candidate) => candidate.id === state.selectedId);

  elements.editor.hidden = !note;
  elements.editorEmpty.hidden = Boolean(note);

  if (note) {
    elements.title.value = note.title;
    elements.body.value = note.body;
  } else {
    elements.title.value = "";
    elements.body.value = "";
  }
}

function render() {
  // The stylesheet reads this attribute, but only below the breakpoint.
  elements.page.dataset.view = state.mobileView;

  renderTranslations();
  renderNoteList();
  renderEditor();
}

/* --------------------------------------------------------------- actions */

/** Browsers without crypto.randomUUID still need a unique enough id. */
function createId() {
  if (window.crypto && typeof window.crypto.randomUUID === "function") {
    return window.crypto.randomUUID();
  }
  return "note-" + Date.now() + "-" + Math.random().toString(36).slice(2, 10);
}

/* Autosave ------------------------------------------------------------- */

/*
 * Writing to localStorage on every keystroke is wasteful, so a save is
 * scheduled and pushed back as long as the user keeps typing. 400 ms is
 * short enough to feel immediate and long enough to batch a word.
 */
const SAVE_DELAY = 400;
let saveTimer = null;

function showSaveStatus(key) {
  elements.saveStatus.textContent = key ? t(key) : "";
  elements.saveStatus.dataset.statusKey = key || "";
}

function flushSave() {
  if (saveTimer !== null) {
    clearTimeout(saveTimer);
    saveTimer = null;
  }
  saveNotes();
  showSaveStatus("saved");
}

function scheduleSave() {
  if (saveTimer !== null) clearTimeout(saveTimer);
  showSaveStatus("saving");
  saveTimer = setTimeout(flushSave, SAVE_DELAY);
}

function findSelectedNote() {
  return state.notes.find((candidate) => candidate.id === state.selectedId);
}

function handleEditorInput() {
  const note = findSelectedNote();
  if (!note) return;

  note.title = elements.title.value;
  note.body = elements.body.value;
  note.updatedAt = Date.now();

  // The editor keeps the text the user just typed, so only the list is
  // redrawn — rewriting the inputs here would fight with the cursor.
  renderNoteList();
  scheduleSave();
}

/* Actions -------------------------------------------------------------- */

/*
 * A note with neither a title nor a body is not worth keeping. It is dropped
 * the moment the user turns to something else, so the list stays free of
 * ghost entries.
 */
function discardIfEmpty(noteId) {
  const note = state.notes.find((candidate) => candidate.id === noteId);
  if (!note) return;
  if (note.title.trim() || note.body.trim()) return;

  state.notes = state.notes.filter((candidate) => candidate.id !== noteId);
  saveNotes();
}

function selectNote(noteId) {
  /*
   * On a narrow screen the list covers the editor, so opening a note always
   * has to bring the editor forward — including the note that is already
   * open, where nothing else changes.
   */
  state.mobileView = "editor";

  if (noteId !== state.selectedId) {
    if (saveTimer !== null) flushSave();
    discardIfEmpty(state.selectedId);

    state.selectedId = noteId;
    showSaveStatus(null);
  }

  render();
}

/*
 * Going back counts as leaving the note, exactly like switching to another
 * one: a pending save lands and an empty note is dropped.
 */
function showNoteList() {
  if (saveTimer !== null) flushSave();
  discardIfEmpty(state.selectedId);

  // The note may have just been discarded — do not keep pointing at it.
  if (!findSelectedNote()) {
    state.selectedId = null;
    showSaveStatus(null);
  }

  state.mobileView = "list";
  render();
}

function deleteNote(noteId) {
  if (!window.confirm(t("confirmDelete"))) return;

  state.notes = state.notes.filter((candidate) => candidate.id !== noteId);

  if (state.selectedId === noteId) {
    state.selectedId = null;
    showSaveStatus(null);
    // Nothing left to show on the editor side of a narrow screen.
    state.mobileView = "list";
  }

  saveNotes();
  render();
}

function createNote() {
  if (saveTimer !== null) flushSave();
  discardIfEmpty(state.selectedId);

  const now = Date.now();
  const note = {
    id: createId(),
    title: "",
    body: "",
    createdAt: now,
    updatedAt: now,
  };

  // Newest first, so a new note is visible without scrolling.
  state.notes.unshift(note);
  state.selectedId = note.id;
  showSaveStatus(null);

  /*
   * A new note is empty, so an active filter would hide it the moment it is
   * created: the editor opens, but the list entry is nowhere to be seen.
   * Creating a note means turning to something new, so the search is cleared.
   */
  state.searchQuery = "";
  elements.search.value = "";

  // A new note is there to be written in, so show the editor right away.
  state.mobileView = "editor";

  saveNotes();
  render();
  elements.title.focus();
}

function setLanguage(language) {
  if (!(language in TRANSLATIONS)) return;

  state.language = language;
  writeStorage(LANGUAGE_KEY, language);
  render();
}

/* ------------------------------------------------------------------ start */

function init() {
  state.language = loadLanguage();
  state.notes = loadNotes();

  elements.languageSelect.value = state.language;
  elements.languageSelect.addEventListener("change", (event) => {
    setLanguage(event.target.value);
  });

  elements.newNoteButton.addEventListener("click", createNote);
  elements.backToList.addEventListener("click", showNoteList);

  elements.search.addEventListener("input", (event) => {
    state.searchQuery = event.target.value;
    renderNoteList();
  });

  elements.title.addEventListener("input", handleEditorInput);
  elements.body.addEventListener("input", handleEditorInput);

  /*
   * Closing or reloading the page counts as leaving the open note: a pending
   * save still has to land, and an empty note is dropped rather than left
   * behind in the list.
   */
  window.addEventListener("beforeunload", () => {
    if (saveTimer !== null) flushSave();
    discardIfEmpty(state.selectedId);
    saveNotes();
  });

  elements.editor.addEventListener("submit", (event) => {
    event.preventDefault();
  });

  render();
}

init();
