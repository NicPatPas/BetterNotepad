# Slate for Windows

Launch Slate.exe. Keep the entire folder together when moving it. Slate is portable and unsigned. No installer or separate runtime is needed.

## Editing

- Ctrl+O opens one or more files. Ctrl+Shift+O opens a folder. Ctrl+B hides the sidebar.
- Ctrl+Shift+P searches commands. Tools also lists shortcuts.
- Ctrl+F finds text. Ctrl+H replaces it. Use the .* option for regular expressions. Ctrl+Shift+F searches open documents for literal text and lists up to 500 matching lines.
- Ctrl+G jumps to a line or line:column. Ctrl+F2 toggles a bookmark and F2 jumps to the next.
- Ctrl+\ splits the editor. Click the second pane and choose another tab to work side by side. Views of the same document share the selection.
- Ctrl+Shift+R starts or stops recording editor commands. Ctrl+Shift+E replays the last macro in that pane. Macros last for the current session. Bookmarks persist with session recovery.
- Use the bottom bar to change syntax, indentation, line endings, encoding or zoom. Ctrl+Space invokes completion.
- Sort, deduplicate, trim and format JSON apply to the selection or the whole file.

## Storage and limits

Slate stores preferences and up to 20 recent file paths in the Windows app data directory. Clear the list under File > Recent files. Session recovery is on by default. Slate writes an encrypted local snapshot about 1.6 seconds after edits begin, then periodically while you type. Keep session on exit retains unsaved edits without writing them to your original files. The newest changes may be lost in a crash. Save important files normally.

Recovery includes the open folder, tabs, pane layout, cursor positions, manual syntax choices and bookmarks. Clean files reopen from disk. Unsaved drafts use the Windows account that created the snapshot. File > Toggle session recovery disables it and clears the snapshot. Recent file paths are stored separately.

Open regular text files up to 32 MiB. Supported encodings are UTF-8 with or without a BOM and UTF-16 LE or BE with a BOM. Mixed line endings are normalized on save. Saving replaces the file via a temporary sibling, so avoid symbolic links, hard links and files with special metadata. Large documents or complex regular expressions can slow the interface. Notepad++ plugins are unsupported.

## Source

The editable application lives in resources/app. main.js manages Windows files and dialogs, preload.js bridges the sandbox, ui.js manages documents and commands.js registers actions. Edit index.html and style.css for layout and colors. Restart to see changes. This build bundles Electron 39.8.10 and Ace 1.45.2 with licenses included. To rebuild with npm, install these exact versions in a clean folder, copy electron/dist, put resources/app in that copy, and rename electron.exe to Slate.exe. Copy node_modules/diff to resources/app/node_modules/diff as well. The ace directory comes from ace-builds/src-min-noconflict plus its LICENSE.

Run npm test for an isolated two-process recovery test. The first process exits without the normal close workflow and the second checks the recovered tabs and bookmark.
## Java and source setup

On Windows with Node.js 22 installed, run npm ci, then npm start. Run npm test for the hidden editor integration test. The repository excludes generated dependencies and the Windows runtime.

Open Hello.java with Ctrl+O. Ctrl+Shift+M lists common Java declarations from the first 50,000 lines. Type psvm, sout, fori or jclass and accept a completion. This is syntax-based assistance. No Java compiler or language server is included. Untitled buffers also use simple patterns to detect Java, JavaScript, Python and HTML. Click the language in the status bar to override detection.

## Refactor

- Put the cursor on a name and press Shift+F2. Rename matches whole identifiers with matching case. Code only skips comments and strings recognized by the active syntax highlighter. Turn it off to include plain text.
- Ctrl+Shift+H previews literal single-line substitutions, including deletions. Choose a selection, the current document or all open tabs. Clear individual checkboxes to exclude matches. Narrow searches with more than 1,000 matches.
- The Refactor menu also wraps selected text in parentheses, braces or quotes.
- Review matches carefully. Identically named variables in different scopes can match. There is no compiler or scope analysis. Changes stay in memory until saved. Undo once per changed tab with Ctrl+Z.


## Workspace tools

| Shortcut | Action |
| --- | --- |
| Ctrl+Alt+F | Find literal text in a folder and its subfolders |
| Ctrl+Alt+P | Locate files by partial path |
| Ctrl+Alt+D | Compare the current tab with another tab or a file |
| Ctrl+Alt+V | Compare the current tab with the last saved file |
| Ctrl+Shift+T | Reopen a closed file from disk |
| Ctrl+Alt+I | Count words, characters and UTF-8 bytes in the document or selection |
| F11 | Toggle focus mode. Escape also exits. |

Folder search reads saved files in a background worker. Filter extensions with java, txt or *.js. Use arrow keys and Enter to open a matching line. Search shows up to 500 matching lines, scans up to 30,000 files or roughly 512 MiB, and skips binary, unreadable and over-4-MiB files, symbolic links, version control metadata and common dependency folders. Use Ctrl+Shift+F for unsaved text in open tabs.

Comparison is read-only. The left side shows the original and the right side shows the current tab. Navigate changes and use Go to edit to return to the corresponding line. Comparison ignores line-ending style. It accepts up to four million characters and 60,000 lines combined. Very large changes may exceed the comparison time or edit limit.

Tools also offers Insert local timestamp. No compiler is required.

## Version 1.3

- Ctrl+Shift+L opens Filter lines. Match literal text, exclude it, show only bookmarked lines or include two lines of surrounding context. Click a line to jump to it. Extract creates a separate unsaved document. Bookmark hits adds up to 10,000 matched lines without marking their context.
- Ctrl+Alt+K opens Checkpoints. Name a text version, compare it or restore it in one undoable edit. Previewed replacements automatically capture the previous text when space allows. Each tab holds ten entries of up to one million UTF-16 code units each. New entries can replace the oldest automatic entry. Manual entries are protected. These are text copies, without undo history or encoding settings.
- Checkpoints remain with open tabs across restarts when recovery is enabled. Explicitly closing a tab discards its checkpoints, including named ones. Saving the tab leaves them available.
- Ctrl+Alt+J jumps between open tabs. Type hlj:7 for Hello.java at line 7. Use arrows to choose and Enter to jump.
