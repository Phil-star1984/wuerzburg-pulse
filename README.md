# Würzburg Pulse

**Wir können keine Daten nicht produzieren.**

[wuerzburg-pulse.vercel.app](https://wuerzburg-pulse.vercel.app)

Daten sind für diese Zeit unverzichtbar geworden. Sie ordnen Verkehr, Wetter, Verwaltung, Erinnerung. Sie entscheiden mit, wie eine Stadt sich versteht. Und sie sind längst keine besondere Handlung mehr, die jemand bewusst beginnt. Sie entstehen, sobald jemand da ist.

Ein Atemzug kühlt die Luft an einer Station. Ein Rad überquert eine Zählstelle. Ein Jahr schreibt sich in die Statistik der Fahrzeuge. Nichts davon verlangt, dass wir „Daten erzeugen“ wollen. Wir erzeugen sie, indem wir leben. Die Stadt ist davon voll, auch dort, wo niemand hinsieht: in der Stunde vor dem Morgengrauen, im Wind über dem Main, in einer Zahl, die erst am Jahresende jemand ausliest. Uns umgeben Daten vollständig. Es gibt keinen Außenbereich, in dem wir spurlos bleiben.

Würzburg Pulse ist dafür geschaffen, genau das sichtbar zu machen. Die Messungen liegen offen im [Open Data Portal Würzburg](https://opendata.wuerzburg.de), öffentlich, abfragbar, meist ungesehen. Die Seite holt sie ab und gibt ihnen eine Gestalt: Licht, Bewegung, Zeit. Was den Tag über als unsichtbare Spur mitläuft, wird für einen Moment eine Stadt, die man ansehen kann.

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
