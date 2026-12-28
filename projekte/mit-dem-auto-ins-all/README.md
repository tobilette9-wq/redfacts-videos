# Mit dem Auto ins All

Fertiges Video: `videos/Mit_dem_Auto_ins_All.mp4` (32,8 s, 1080x1920, 30 fps, 150 BPM).

Rechnung bei konstant 100 km/h:
- Weltall (Kármán-Linie, 100 km): 1 Stunde
- Mond (384.400 km im Mittel): 160 Tage
- Sonne (149,6 Mio. km im Mittel): 171 Jahre, also Start 1855 (von 2026 aus)
- Proxima Centauri (4,25 Lichtjahre): rund 46 Millionen Jahre
- Erstes Auto: Benz Patent-Motorwagen, 1886

Ablauf: `vo.py` (Stimme) -> `cap.py` (Schnitt, Untertitel) -> `mix.sh` (Beat, Mix) -> `prev.sh` (Bundle, Vorschau) -> `fin.sh` (Render).
3D-Modell, Schriften und Pakete wie in `projekte/wie-schnell-noch/README.md`.

3D-Modell: "Kiri '86 - Low poly model" von DanielZhabotinsky (Sketchfab), CC BY 4.0, bearbeitet.
Kontinente (`land.json`): Natural Earth (gemeinfrei) über das npm-Paket world-atlas.
