# 60 Sekunden! Dein Auto geht unter

Fertiges Video: `videos/60_Sekunden_Auto_sinkt.mp4` (45,6 s, 1080x1920, 30 fps, 150 BPM). Der letzte Frame geht direkt in den ersten über.

Türdruck: Wasser steht außen 0,62 m hoch an einer 1 m breiten Tür, innen noch trocken:
0,5 · 1000 kg/m³ · (0,62 m)² · 1 m = 192 kg.

Verhaltensregeln nach dem ADAC-Test (https://www.adac.de/verkehr/verkehrssicherheit/gefahrensituation/auto-unter-wasser/):
Gurt lösen, sofort Seitenfenster öffnen, nicht auf die Tür warten. Nothammer an den Ecken ansetzen, nicht in der Mitte.
Doppelt verglaste Seitenscheiben lassen sich auch mit Nothammer kaum zerstören.
Im Test war das Auto erst nach etwa 3 bis 4 Minuten versunken. Die 60 Sekunden sind die Zeit zum Handeln, nicht die Zeit bis zum Untergang.
Der Countdown im Video läuft gerafft und ist erzählerisch.

Ablauf: `vo.py` (Stimme) -> `cap.py` (Schnitt, Untertitel) -> `mix.sh` (Beat, Mix) -> `prev.sh` (Bundle, Vorschau) -> `fin.sh` (Render).
3D-Modell, Schriften und Pakete wie in `projekte/wie-schnell-noch/README.md`. Wasser, Brücke, Dummy und Nothammer sind selbst gebaut.

3D-Modell: "Kiri '86 - Low poly model" von DanielZhabotinsky (Sketchfab), CC BY 4.0, bearbeitet.
