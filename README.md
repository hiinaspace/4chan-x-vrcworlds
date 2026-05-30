# 4chan X VRChat World Links

Standalone userscript for 4chan X that detects VRChat world IDs in uploaded
filenames and links them to the matching VRChat world page.

It recognizes filenames containing a world ID like:

```text
VRChat_2026-05-30_wrld_00000000-0000-0000-0000-000000000000.png
```

The script currently adds:

- a `VRChat` sauce-style link next to the file name
- a `VRChat World` entry in the 4chan X post menu

Both placements are controlled by constants near the top of
`4chan-x-vrcworlds.user.js`:

```js
const ADD_SAUCE_LINKS = true;
const ADD_POST_MENU_LINKS = true;
```

## Install

[Install the userscript](https://raw.githubusercontent.com/hiinaspace/4chan-x-vrcworlds/master/4chan-x-vrcworlds.user.js)
in Violentmonkey after 4chan X.

The script does not need GM permissions or network access; it only builds links to:

```text
https://vrchat.com/home/world/wrld_<uuid>
```
