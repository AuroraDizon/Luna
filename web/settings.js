// The settings' own window. The clock's window hands its settings over to this one, and gets them back when this
// one closes (see "a window of their own" in app.js). All of the work stays with the clock.
try { if (opener?.settingsHere) opener.settingsHere(window); else location.replace('./'); } catch { location.replace('./'); }
