# Placeholder listening audio

The MP3s in `web/public/audio/listening/` were generated from the app's own original scripts with the Windows
"Microsoft Zira Desktop" voice: five on 19 Nov 2026 (three daily sets and two diagnostic sets) and 31 more on
21 Nov 2026 for `web/src/lib/content/listening-bank-2.ts`. They are **placeholders**: one American voice for every speaker
(speakers differ only by pitch and speed), robotic, and unlike real IELTS recordings. Replace them with human or
better-quality recordings when you can, keeping the same file names.

Rebuild (Windows):

```powershell
# 1. Transcripts -> scripts.json (run from web/)
node ..\tools\audio\dump_scripts.mjs <work>\scripts.json
# 2. scripts.json -> WAV files
powershell -File ..\tools\audio\speak.ps1 -Json <work>\scripts.json -OutDir <work>
# 3. WAV -> MP3 (needs lamejs@1.2.1 installed next to encode.cjs, e.g. npm install lamejs@1.2.1 in <work>)
node <work>\encode.cjs <work>\library-join.wav public\audio\listening\library-join.mp3
```

Speaker labels such as "Caller:" are not spoken; they only choose the voice style.
