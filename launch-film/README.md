# Launch film

A 33 second film for Opus Calculator, built as a web page and recorded with Chrome. No video tools are needed.

- `index.html`: the film. Open it with `?ratio=16x9`, `9x16` or `1x1`. It uses the site's fonts from `public/fonts`.
- `render.mjs`: records the three shapes to `out/*.webm` (`node launch-film/render.mjs`, about 2 minutes, silent).
- Music: not mixed in yet. `music/SOURCE.txt` names the chosen track. Mixing it needs a video tool (ffmpeg is not installed here and winget is blocked by policy), so add it in any editor or convert elsewhere.
- `music/SOURCE.txt`: where the track came from and its licence. The MP3 itself is git-ignored: download it again from the link in that file.
- `out/` is git-ignored (about 25 MB per set).

Every figure in the film was recomputed with exact decimals (loan payments of $997.95, $1,330.60 and $2,696.48 at 7 percent). Change a number in `index.html` only after recomputing it.
