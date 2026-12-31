#!/bin/sh
# pack-all.sh <folder of reel.py place pictures> <place 2-7>: the phone videos of one place, both ways, both sets
R="$1"; n="$2"; O=site/img/film; C="-an -vf scale=out_color_matrix=bt709:out_range=tv,format=yuv420p -color_primaries bt709 -color_trc iec61966-2-1 -colorspace bt709 -color_range tv -movflags +faststart"
for k in f r; do
  ffmpeg -v error -y -r 30 -i "$R/p$n${k}30-%04d.jpg" $C -r 30 -c:v libx264 -profile:v main -bf 0 -preset medium -crf 23 -maxrate 3600k -bufsize 5400k -g 30 $O/$k$n.mp4
  ffmpeg -v error -y -r 60 -i "$R/p$n${k}60-%04d.jpg" $C -r 60 -c:v libvpx-vp9 -b:v 4300k -maxrate 6500k -crf 27 -g 60 -deadline good -cpu-used 4 -row-mt 1 -threads 4 -tile-columns 2 $O/hq/$k$n.mp4
done
