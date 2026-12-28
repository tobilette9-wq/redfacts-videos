python3 beat3.py || exit 1
I=$(ffmpeg -nostats -hide_banner -i mix_raw.wav -af ebur128=framelog=quiet -f null - 2>&1 | grep -E "^ +I:" | awk '{print $2}'); G=$(python3 -c "print(-13.8-($I))")
ffmpeg -v error -y -i mix_raw.wav -af "volume=${G}dB,aresample=192000,alimiter=limit=0.82:level=false:attack=3:release=60,aresample=48000" mix.wav
ffmpeg -nostats -hide_banner -i mix.wav -af ebur128=peak=true:framelog=quiet -f null - 2>&1 | grep -E "^ +(I|Peak):"
curl -s https://api.elevenlabs.io/v1/speech-to-text -H 'xi-api-key: dummy' -F model_id=scribe_v2 -F language_code=de -F file=@mix.wav | python3 -c "import json,sys;d=json.load(sys.stdin);print(d.get('text',d))"
