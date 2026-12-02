/*
 * Notes app.
 *
 * Round 1: create a note, keep it in localStorage, show the list.
 * Editing, autosave, deleting and search come in later rounds.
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
};

/* --------------------------------------------------------------- elements */

const elements = {
  html: document.documentElement,
  languageSelect: document.getElementById("language-select"),
  newNoteButton: document.getElementById("new-note-button"),
  noteList: document.getElementById("note-list"),
  noteListEmpty: document.getElementById("note-list-empty"),
  editor: document.getElementById("editor"),
  editorEmpty: document.getElementById("editor-empty"),
  title: document.getElementById("note-title"),
  body: document.getElementById("note-body"),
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
}

function formatDate(timestamp) {
  const date = new Date(timestamp);
  if (Number.isNaN(date.getTime())) return "";

  return date.toLocaleString(state.language, {
    dateStyle: "medium",
    timeStyle: "short",
  });
}

function renderNoteList() {
  elements.noteList.replaceChildren();

  state.notes.forEach((note) => {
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

    item.append(title, date);
    elements.noteList.append(item);
  });

  elements.noteListEmpty.hidden = state.notes.length > 0;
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

function createNote() {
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

  render();
}

init();
