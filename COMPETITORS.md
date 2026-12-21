# Editing workflows compared

This review compares documented built-in workflows. Extensions and custom key bindings can change the experience. The gaps below describe specific workflows, not claims that no equivalent exists.

## Recovering an earlier idea

[Notepad++ backup settings](https://github.com/notepad-plus-plus/npp-usermanual/blob/master/content/docs/preferences.md) distinguish periodic session backups from backups on save. Saving or closing removes the periodic copy. That makes periodic recovery alone a poor fit for keeping two named alternatives to the same draft.

[VS Code's Timeline](https://code.visualstudio.com/docs/sourcecontrol/history) brings local saves and Git activity together. Its [local history settings](https://code.visualstudio.com/docs/editing/getting-started/userinterface) include a configurable default file limit of 256 KB. A save-based trail is useful for revisiting disk versions. It does not by itself identify which unsaved experiment the writer cared about.

BetterNotepad lets you label text in an untitled tab, compare it with current work and undo a restore. Try saving a checkpoint named "Before simplifying" and running a previewed rename. The pre-replacement copy is automatic within limits. The tradeoff is that closing the tab removes its history. Use version control for durable history.

## Finding useful lines

[Notepad++ search and bookmarks](https://github.com/notepad-plus-plus/npp-usermanual/blob/master/content/docs/searching.md) support bookmarking matches, copying results and operating on marked or unmarked lines. Those tools are more extensive than BetterNotepad's editing actions on bookmarks.

BetterNotepad combines filtering, inverted results, bookmarks and nearby lines in one preview. For a log, filter for ERROR, enable two lines of context and extract to a fresh tab. Overlapping ranges appear once. The original stays editable and unchanged. Filtering uses literal text. Regular expressions remain in Find.

## Navigating without losing your place

[Sublime Text's Goto Anything](https://www.sublimetext.com/blog/articles/sublime-text-2-public-alpha) combines fuzzy file navigation with line and symbol targets. The design is a good reference for a keyboard-first editor.

BetterNotepad's switcher matches open tabs, including unsaved drafts. Type hlj:7 to jump to line seven of Hello.java. A path helps distinguish duplicate names. Project-wide fuzzy matching, symbol navigation across arbitrary languages and transient file previews remain gaps. Quick open searches saved paths separately.
