for k in 0 1 2 3; do node render.js out 0 mod:$k/4 > r$k.log 2>&1 & done; wait; cat r?.log; ls out|wc -l
ffmpeg -v error -y -framerate 30 -i out/%05d.jpg -i mix.wav -c:v libx264 -preset slow -crf 17 -pix_fmt yuv420p -vf "scale=out_color_matrix=bt709:out_range=tv" -colorspace bt709 -color_primaries bt709 -color_trc bt709 -c:a aac -b:a 256k -movflags +faststart -t 37.5 final.mp4
ffmpeg -v error -y -i final.mp4 -vf "select='lt(n,180)+between(n,530,625)+between(n,915,1020)+gte(n,1090)',select='not(mod(n,11))',scale=150:-1,tile=17x3" -fps_mode vfr -frames:v 1 s1.jpg
ffmpeg -hide_banner -i final.mp4 -vf blackdetect=d=0.03,freezedetect=n=-70dB:d=0.3 -f null - 2>&1 | grep -E "black_|freeze_|frame=" | tail -5
ffprobe -v error -show_entries stream=codec_name,width,height,nb_frames,duration:format=size -of csv final.mp4
