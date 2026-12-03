# Würzburg Pulse

**Daten, die jeden Tag durch die Stadt laufen, als Licht.**

[wuerzburg-pulse.vercel.app](https://wuerzburg-pulse.vercel.app)

Würzburg misst sich ständig selbst: die Luft an den Wetterstationen, die Räder an den Zählstellen, die Autos in der Jahresstatistik. Die Zahlen liegen offen im [Open Data Portal Würzburg](https://opendata.wuerzburg.de). Würzburg Pulse holt sie dort ab und macht sie sichtbar, statt sie in einer Tabelle liegen zu lassen.

Drei Szenen, eine Stadt. Die Seite wechselt von allein. Mit den Tasten unten oder den Pfeiltasten springst du selbst.

## Atem der Stadt

Wetterstationen am Ludwigkai, am Paradeplatz und in Gerbrunn. Jeder Lichtpunkt ist ein Luftteilchen. Die Farbe folgt der Temperatur, Tempo und Richtung dem Wind. Der helle Streifen ist ein stilisierter Main, keine Messlinie. Steht die letzte gültige Stunde schon eine Weile zurück, sagt die Seite das, statt so zu tun, als wäre sie live.

## Puls der Räder

Fahrradzählung der EcoCounter- und LoRaWAN-Stationen. Jede Stelle sitzt ungefähr an ihrem Ort in der Stadt. Die Ringe werden stärker, je mehr dort am letzten vollen Tag gezählt wurde. Die Uhr ist ein Zeitraffer durch den gestrigen Tagesgang: morgens und abends pulsiert die Stadt, nachts wird sie leise.

## Motor und Mensch

Kraftfahrzeuge der Gesamtstadt, 2013 bis 2025. Drei Lichtwolken für Benzin, Diesel und Elektro, Hybrid oder Sonstige. Ihre Größe ist der Anteil. Weiß leuchtende Punkte sind der gewerbliche Pkw-Anteil. Gezählt wird die Zeile „Würzburg“, nicht ein Mittel aus den Stadtbezirken.

## Daten

Alles kommt live aus der öffentlichen API des Portals, ohne Schlüssel und ohne eigene Datenbank:

`https://opendata.wuerzburg.de/api/explore/v2.1/catalog/datasets/`

Genutzt werden unter anderem die Wetterstationen, `fahrrad-zaehlung-daten`, `fahrradzaehlung`, `fahrradzaehlung-tagesdaten-alle-zaehlstationen` und `kfz`. Ist das Portal nicht erreichbar, bleibt die Bildwelt stehen und ist als Demo gekennzeichnet.

Erschaffen von **Million Painter Phil Splash**. Daten: Stadt Würzburg, Open Data Portal Würzburg.
