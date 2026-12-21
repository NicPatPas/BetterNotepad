# Slate for Windows

Launch Slate.exe. Keep the entire folder together when moving it. Slate is portable and unsigned. No installer or separate runtime is needed.

## Editing

- Ctrl+O opens one or more files. Ctrl+Shift+O opens a folder. Ctrl+B hides the sidebar.
- Ctrl+Shift+P searches commands. Tools also lists shortcuts.
- Ctrl+F finds text. Ctrl+H replaces it. Use the .* option for regular expressions. Ctrl+Shift+F searches open documents for literal text and lists up to 500 matching lines.
- Ctrl+G jumps to a line or line:column. Ctrl+F2 toggles a bookmark and F2 jumps to the next.
- Ctrl+\ splits the editor. Click the second pane and choose another tab to work side by side. Views of the same document share the selection.
- Ctrl+Shift+R starts or stops recording editor commands. Ctrl+Shift+E replays the last macro in that pane. Macros and bookmarks last for the current session.
- Use the bottom bar to change syntax, indentation, line endings, encoding or zoom. Ctrl+Space invokes completion.
- Sort, deduplicate, trim and format JSON apply to the selection or the whole file.

## Storage and limits

Slate stores preferences and up to 20 recent file paths in the Windows app data directory. Clear the list under File > Recent files. Save before quitting. There is no crash recovery, background autosave or automatic session restore.

Open regular text files up to 32 MiB. Supported encodings are UTF-8 with or without a BOM and UTF-16 LE or BE with a BOM. Mixed line endings are normalized on save. Saving replaces the file via a temporary sibling, so avoid symbolic links, hard links and files with special metadata. Large documents or complex regular expressions can slow the interface. Notepad++ plugins are unsupported.

## Source

The editable application lives in resources/app. main.js manages Windows files and dialogs, preload.js bridges the sandbox, ui.js manages documents and commands.js registers actions. Edit index.html and style.css for layout and colors. Restart to see changes. This build bundles Electron 39.8.10 and Ace 1.45.2 with licenses included. To rebuild with npm, install these exact versions in a clean folder, copy electron/dist, put resources/app in that copy, and rename electron.exe to Slate.exe. The ace directory comes from ace-builds/src-min-noconflict plus its LICENSE.

Running Slate.exe --smoke starts the hidden integration test. Inspect slate-test-status.txt in the Windows temporary directory for PASS or a failure description.
## Java and source setup

On Windows with Node.js 22 installed, run npm ci, then npm start. Run npm test for the hidden editor integration test. The repository excludes generated dependencies and the Windows runtime.

Open Hello.java with Ctrl+O. Ctrl+Shift+M lists common Java declarations from the first 50,000 lines. Type psvm, sout, fori or jclass and accept a completion. This is syntax-based assistance. No Java compiler or language server is included. Untitled buffers also use simple patterns to detect Java, JavaScript, Python and HTML. Click the language in the status bar to override detection.

## Refactor

- Put the cursor on a name and press Shift+F2. Rename matches whole identifiers with matching case. Code only skips comments and strings recognized by the active syntax highlighter. Turn it off to include plain text.
- Ctrl+Shift+H previews literal single-line substitutions, including deletions. Choose a selection, the current document or all open tabs. Clear individual checkboxes to exclude matches. Narrow searches with more than 1,000 matches.
- The Refactor menu also wraps selected text in parentheses, braces or quotes.
- Review matches carefully. Identically named variables in different scopes can match. There is no compiler or scope analysis. Changes stay in memory until saved. Undo once per changed tab with Ctrl+Z.
