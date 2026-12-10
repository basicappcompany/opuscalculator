Test pictures for the file tools. They are a made-up 64 by 48 colour gradient, written with Pillow 13 (a library independent of our code), carrying invented metadata: no real photo, person or place.

- `exif.jpg`: camera "Pillow Cam", model "Model-9", orientation 3, 1/125 s, f/2.8, ISO 400, 42.5 mm, and a GPS position of 33 deg 52 min 12.34 s S, 151 deg 12 min 36 s E (-33.870094, 151.210000).
- `plain.jpg`: the same pixels saved without any metadata. `image-metadata-remover` on `exif.jpg` must give exactly these bytes.
- `text.png`: the same pixels with two text chunks (Author, Comment).

`blocks.png` (100 by 50, left half rgb(230, 40, 40), right half rgb(40, 80, 220)) and `clear-square.png` (60 by 60, transparent except a rgb(0, 200, 80) square in the top-left 30 by 30) are made-up pictures with exactly known pixels, written by Pillow, for the picture tools in `tests/e2e/tools-pixels.spec.ts`.

`wide-gradient.png` (1600 by 400, red rising and blue falling left to right, green 120) is a made-up picture for checking that the picture tools reduce large pictures to 800 pixels along the long side (`tests/e2e/tools-image-filters.spec.ts`).
