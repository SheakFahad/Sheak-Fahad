#!/bin/sh
# pack.sh <folder of reel.py pictures> <std|hq>: the phone videos f1 and r1
R="$1"; O=site/img/film; C="-an -vf scale=out_color_matrix=bt709:out_range=tv,format=yuv420p -color_primaries bt709 -color_trc iec61966-2-1 -colorspace bt709 -color_range tv -movflags +faststart"
list() { for f in "$@"; do echo "file '$f'"; done; }
cd "$R"; if [ "$2" = std ]; then list $(ls open-*.jpg | awk 'NR%2==1') $(ls f30-*.jpg | tail -n +2) > f-std.txt; list r30-*.jpg > r-std.txt; else list open-*.jpg $(ls f60-*.jpg | tail -n +2) > f-hq.txt; list r60-*.jpg > r-hq.txt; fi; cd - > /dev/null
if [ "$2" = std ]; then for k in f r; do ffmpeg -v error -y -r 30 -f concat -safe 0 -i "$R/$k-std.txt" $C -r 30 -c:v libx264 -profile:v main -bf 0 -preset medium -crf 23 -maxrate 3600k -bufsize 5400k -g 30 $O/${k}1.mp4 & done; wait
else for k in f r; do ffmpeg -v error -y -r 60 -f concat -safe 0 -i "$R/$k-hq.txt" $C -r 60 -c:v libvpx-vp9 -b:v 4300k -maxrate 6500k -crf 27 -g 60 -deadline good -cpu-used 4 -row-mt 1 -threads 4 -tile-columns 2 $O/hq/${k}1.mp4 & done; wait; fi
