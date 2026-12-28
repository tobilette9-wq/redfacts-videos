# Zu spät! (Reaktionstest)

Fertiges Video: `videos/Zu_spaet_Reaktionstest.mp4` (33,6 s, 1080x1920, 30 fps, 150 BPM).

Idee: Wird das Bild rot, tippt der Zuschauer aufs Display. Das Video pausiert, das Standbild zeigt Reaktionszeit und gefahrene Strecke.
Rotphasen: ab 13,6 s und ab 32,4 s. Der letzte Frame geht direkt in den ersten über.

Rechnung bei 50 km/h (13,9 m/s): 1 s Reaktion = 13,9 m, Bremsweg bei 8 m/s² = 12,1 m, zusammen 25,9 m. Linienbus: 12 m.

Ablauf: `vo.py` und `vo_f.py` (Stimme, zusammengefügt zu `vo/all.wav`) -> `cap.py` (Schnitt, Untertitel) -> `mix.sh` (Beat, Mix) -> `prev.sh` (Bundle, Vorschau) -> `fin.sh` (Render).
3D-Modell, Schriften und Pakete wie in `projekte/wie-schnell-noch/README.md`.

3D-Modell: "Kiri '86 - Low poly model" von DanielZhabotinsky (Sketchfab), CC BY 4.0, bearbeitet.
