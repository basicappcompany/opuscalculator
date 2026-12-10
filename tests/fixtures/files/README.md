Test pictures for the file tools. They are a made-up 64 by 48 colour gradient, written with Pillow 13 (a library independent of our code), carrying invented metadata: no real photo, person or place.

- `exif.jpg`: camera "Pillow Cam", model "Model-9", orientation 3, 1/125 s, f/2.8, ISO 400, 42.5 mm, and a GPS position of 33 deg 52 min 12.34 s S, 151 deg 12 min 36 s E (-33.870094, 151.210000).
- `plain.jpg`: the same pixels saved without any metadata. `image-metadata-remover` on `exif.jpg` must give exactly these bytes.
- `text.png`: the same pixels with two text chunks (Author, Comment).
