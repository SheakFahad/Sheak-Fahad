#!/bin/sh
# pack.sh <folder of reel.py pictures> <out> <f1 r1 f2 ...>: the films for weak phones. Plain H.264 that every phone plays in its own chip, a whole picture twice a second so that it can be met anywhere
R="$1"; O="$2"; shift 2
for n in "$@"; do ffmpeg -v error -y -r 30 -i "$R/$n-%04d.jpg" -an -vf scale=out_color_matrix=bt709:out_range=tv,format=yuv420p -color_primaries bt709 -color_trc iec61966-2-1 -colorspace bt709 -color_range tv -movflags +faststart -r 30 -c:v libx264 -profile:v main -bf 0 -preset medium -crf ${CRF:-21} -maxrate ${MAX:-4000k} -bufsize 6000k -g 15 -threads 3 "$O/$n.mp4"; done
