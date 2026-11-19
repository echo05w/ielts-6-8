Listening recordings go in this folder, in subfolders named "listening".

The scripts are in web/src/lib/listening-items.ts (see audioFile for each set):
  listening/library-join.mp3
  listening/botanic-garden.mp3
  listening/train-change.mp3

Diagnostic recordings (scripts in web/src/lib/diagnostic.ts, field "transcript"):
  listening/diagnostic-a.mp3   (Booking a community course)
  listening/diagnostic-b.mp3   (A volunteer induction talk)
Without these, the diagnostic skips listening and the estimate is reading-only.

Each set's script is in the same file. Record it yourself, or generate speech
from the script, and save it as an MP3 with exactly that name.
Only add audio you have the right to use.

Until a file is present the page says the recording is missing and learners
cannot submit that day's listening.

Current files (19 Nov 2026): placeholders generated from the scripts with the
Windows "Zira" voice (one robotic US voice for all speakers). Replace them with
better recordings when possible, using the same names. See tools/audio/README.md.
