STILL IN WORK


# BetterNotepad

A Windows text editor for source files, notes and logs. Filter a noisy log into a separate tab, preview a rename across open files, or compare a draft with an earlier version before saving.

![BetterNotepad showing Java syntax highlighting, line numbers and the Methods shortcut](docs/editor.png)

## Run from source

Use Windows with Git, Node.js 22 and npm. Run these commands in PowerShell.

```powershell
git clone https://github.com/NicPatPas/BetterNotepad.git
cd BetterNotepad
npm ci
npm start
```

The first install downloads Electron and copies Ace into the local `ace` folder. While the repository is private, cloning requires GitHub access. To open a file from PowerShell, run `npm start -- .\Hello.java`.

## Try a rename

Open `Hello.java`, put the cursor on `greet` and press **Shift+F2**. Enter `welcome` and review the two highlighted changes. Uncheck any match you want to keep. Apply the changes and press **Ctrl+Z** to undo them in the current tab.

![Rename preview for the greet method and its call site, with checkboxes for individual changes](docs/rename.png)

Rename uses whole words and matching case. **Code only** skips strings and comments recognized by the syntax highlighter. It cannot distinguish unrelated variables with the same name. The preview accepts up to 1,000 matches. Edits stay in memory until you save them.

## Everyday shortcuts

| To do this | Press |
| --- | --- |
| Search commands and shortcuts | Ctrl+Shift+P |
| Open files or a folder | Ctrl+O or Ctrl+Shift+O |
| Find in this tab or replace text | Ctrl+F or Ctrl+H |
| Search open tabs or search saved files in a folder | Ctrl+Shift+F or Ctrl+Alt+F |
| Preview replacements across open tabs | Ctrl+Shift+H |
| Filter lines and extract matches into a new tab | Ctrl+Shift+L |
| Create, compare or restore a checkpoint | Ctrl+Alt+K |
| Compare with another file or the saved version | Ctrl+Alt+D or Ctrl+Alt+V |
| Switch tabs by name and line, for example `hlj:7` | Ctrl+Alt+J |
| Jump to a Java class or method | Ctrl+Shift+M |
| Toggle a bookmark or jump to the next one | Ctrl+F2 or F2 |
| Reopen a closed file from disk | Ctrl+Shift+T |
| Split the editor | Ctrl+\ |
| Toggle focus mode | F11 |

Use the status bar to switch syntax, indentation, line endings and encoding. Java completions include `psvm`, `sout`, `fori` and `jclass`. No Java installation is required.

## Saving and recovery

BetterNotepad keeps an encrypted recovery snapshot under your Windows profile. While you edit, it schedules a snapshot roughly every 1.6 seconds. A crash can lose the latest edits. Choosing **Keep session** on exit preserves unsaved drafts separately from the original files.

- **Checkpoints** store the text of an open tab. You can keep ten entries per tab, each up to one million UTF-16 code units. Previewed replacements capture the previous text when space allows. Automatic entries can replace older automatic entries. Explicitly closing a tab clears its checkpoints.
- **File → Toggle session recovery** disables recovery and removes the local snapshot after confirmation. Preferences and the 20 most recent file paths are stored separately. Clear the list under **File → Recent files**.
- **Upgrading** from the earlier Windows build? Save your work and close the old app before launching BetterNotepad. When no new profile exists, the app reuses the previous profile to retain drafts.

## File and search limits

Open regular text files up to 32 MiB in UTF-8, UTF-8 with BOM, or UTF-16 LE or BE with BOM. Saving normalizes mixed line endings and replaces the file through a temporary sibling. Avoid editing hard links, symbolic links or files with special metadata.

Folder search reads saved files in a background worker. Filter extensions with `java, txt` or `*.js`. Search returns up to 500 matching lines and scans up to 30,000 files or roughly 512 MiB. It skips binary and unreadable files, files over 4 MiB, symlinks, common dependency directories and version control metadata.

Comparison puts the original on the left and the current tab on the right. Line-ending style is ignored. The combined limit is four million characters and 60,000 lines. Very large changes can exceed the comparison time or edit limit.

## Test and build on Windows

```powershell
npm test
npm run build:win
.\dist\BetterNotepad\BetterNotepad.exe
```

The integration suite starts two hidden processes in an isolated profile. It tests editing, file encodings, search, comparisons, refactoring and recovery after an abrupt exit. Run `npm run screenshots` to regenerate the README images from the sample file.

The build creates an unsigned portable folder. Keep its files together. To build again without overwriting an existing folder, use a fresh destination such as `npm run build:win -- dist\test-build`. Run `node test.cjs .\dist\BetterNotepad\BetterNotepad.exe` to test the packaged executable.

## License

The original BetterNotepad code uses the [MIT license](LICENSE). See [third-party notices](THIRD_PARTY_NOTICES.md) for Electron, Ace, jsdiff and runtime redistribution details.
