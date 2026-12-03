# Kompass – private Finanz-App

Web-App (PWA) fürs iPhone: Budget, Fixkosten und Sparziele. Läuft komplett auf dem Gerät –
kein Konto, kein Server, keine Internetverbindung. Vanilla JS, keine Abhängigkeiten.

## Funktionen
- **Smartes Budget**: Einkommen (mehrere Quellen) → Fixkosten → *Sparen zuerst* → Rest nach Gewichtung auf Alltags-Blöcke
  (Lebensmittel, Essen gehen, Auto, Freundin & Dates …). Der Budget-Monat beginnt am Tag der größten Einnahme.
- **„Heute noch frei“**: Tagesrahmen aus dem Rest des Monats, Prognose je Block bis Monatsende, Tempo-Strich im Balken.
- **Eintragen in 2 Tipps**: Betrag + Block; Kompass wählt den wahrscheinlichsten Block vor (Uhrzeit/Wochentag).
- **Fixkosten & Abo-Check**: Monats-/Jahreskosten, Jahreszahlungen auf den Monat umgerechnet, Fälligkeiten,
  „Brauche ich / Kündigen“, sachliche Spartipps je Vertragsart.
- **Sparziele**: Notgroschen (3 Monatsausgaben), Termin-Ziele mit nötiger Rate, automatische Verteilung der Sparrate, Prognose „fertig ca.“.
- **Analyse**: Finanz-Score (Sparquote, Budgettreue, Notgroschen, Fixkosten-Quote), Monatsverlauf, 50/30/20-Check,
  Trends gegenüber dem Vormonat, Wochentags-Muster, Kleinbeträge, Hinweise nach Wichtigkeit.
- **Lernt**: nach zwei vollen Monaten Budget-Vorschläge aus den echten Ausgaben.

## Sicherheit
- **Content-Security-Policy** ohne jede Netzwerkverbindung (`connect-src 'none'`, nur eigene Skripte, keine Inline-Skripte).
- **Sperre**: 6-stelliger Code (PBKDF2-SHA256-Hash, nie im Klartext), Face ID über einen lokalen Passkey (WebAuthn),
  automatische Sperre (sofort/1/5/15 min), Wartezeit nach 5 Fehlversuchen, Inhalt beim App-Wechsel verdeckt.
- **Sicherung**: als Datei in „Dateien“, mit Passwort AES-256-GCM-verschlüsselt (PBKDF2, 310 000 Runden).
- Hinweis: Die Sperre schützt die Oberfläche; die Daten selbst sind (wie gewünscht) nicht zusätzlich verschlüsselt,
  sondern liegen im abgeschotteten Speicher der Home-Bildschirm-App.

## Aufs iPhone
1. Repo auf GitHub Pages veröffentlichen (Settings → Pages → Branch `main`, Ordner `/` bzw. dieser Ordner).
2. Seite in **Safari** öffnen → Teilen → **Zum Home-Bildschirm**.
3. Kompass vom Home-Bildschirm starten (ab dann offline). Daten liegen nur in dieser App.
4. Regelmäßig unter Einstellungen → Sicherung eine verschlüsselte Sicherung anlegen.

Update: `CACHE` in `sw.js` erhöhen (`kompass-vN`), committen, pushen.

## Entwicklung
- `npm test` – Logik (`test/engine.test.mjs`) + App im nachgebildeten iPhone (`test/e2e.test.mjs`, Playwright).
  `V=1` zeigt Fortschritt, `SHOTS=<ordner>` speichert Screenshots.
- `npm run serve` – lokale Vorschau auf http://127.0.0.1:8090/
- Aufbau: `js/engine.js` (Rechenkern), `js/app.js` (Oberfläche), `js/store.js` (IndexedDB, Sicherung), `js/lock.js` (Code, Face ID), `js/util.js`.
