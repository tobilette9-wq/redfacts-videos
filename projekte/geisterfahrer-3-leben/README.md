# Geisterfahrer! Du hast 3 Leben

Fertiges Video: `videos/Geisterfahrer_3_Leben.mp4` (42,0 s, 1080x1920, 30 fps, 150 BPM). Der letzte Frame geht direkt in den ersten über.

Rechnung: 130 km/h + 130 km/h = 260 km/h = 72,2 m/s. In 4 Sekunden sind das 289 m.
Die 289 m Abstand sind eine Annahme für das Video, keine Statistik. Die 3 Leben und das Zurückspulen sind erzählerisch.

Verhaltensregeln (ADAC, DVR, BR24): Tempo kontrolliert senken, Warnblinker an, ganz rechts fahren, nicht überholen, Abstand halten,
Seitenstreifen zum Ausweichen im Auge behalten, Notruf 110.
https://www.adac.de/verkehr/verkehrssicherheit/gefahrensituation/geisterfahrer/
https://www.dvr.de/aktuelle-infos/unfallrisiko-geisterfahrer

Ablauf: `vo.py` (Stimme) -> `cap.py` (Schnitt, Untertitel) -> `mix.sh` (Beat, Mix) -> `prev.sh` (Bundle, Vorschau) -> `fin.sh` (Render).
3D-Modell, Schriften und Pakete wie in `projekte/wie-schnell-noch/README.md`. Autobahn, Regen, Lkw und Schild sind selbst gebaut.

3D-Modell: "Kiri '86 - Low poly model" von DanielZhabotinsky (Sketchfab), CC BY 4.0, bearbeitet.
