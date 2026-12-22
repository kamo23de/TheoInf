/*
 * Vollständige Suche nach fleißigen Bibern im Modell des Skripts (pro Schritt schreiben ODER gehen, Band beidseitig unendlich).
 * Baumsuche: Ein Übergang wird erst festgelegt, wenn die Maschine ihn braucht; neue Zustände der Reihe nach.
 *   gcc -O2 -o /tmp/biber scripts/biber-suche.c && /tmp/biber 4 400
 *   optional: Teil k von m (für mehrere Kerne): /tmp/biber 5 300 k m
 * Maschinen, die nach LIM Schritten nicht gehalten haben, gelten als „läuft ewig“ (für kleine n großzügig, aber kein Beweis).
 */
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#define W 1400
static int N, LIM, teil = 0, teile = 1, bestS = -1, bestT = -1;
static long haelt = 0, offen = 0, knoten = 0;
typedef struct { int q, op; } T; /* op: 0 L, 1 R, 2 schreibt #, 3 schreibt | */
static T d[6][2]; static int da[6][2];
static void zeige(void) { for (int q = 0; q < N; q++) for (int a = 0; a < 2; a++) if (da[q][a]) { printf("q%d %c -> ", q, "#|"[a]); if (d[q][a].q < 0) printf("h"); else printf("q%d", d[q][a].q); printf(" %c; ", "LR#|"[d[q][a].op]); } puts(""); fflush(stdout); }
static void suche(const char *band, int pos, int q, int schritte, int striche, int benutzt, int tiefe) {
  char t[W], alt[W]; int ap = -1, aq = -1, naechste = schritte + 16;
  memcpy(t, band, W);
  while (da[q][(int)t[pos]]) {
    T e = d[q][(int)t[pos]];
    if (e.op == 0) pos--; else if (e.op == 1) pos++; else { striche += (e.op - 2) - t[pos]; t[pos] = e.op - 2; }
    q = e.q; schritte++;
    if (schritte > LIM || pos < 1 || pos > W - 2) { offen++; return; }
    if (q == aq && pos == ap && !memcmp(alt, t, W)) return; /* Konfiguration wiederholt sich */
    if (schritte >= naechste) { naechste = 2 * schritte; memcpy(alt, t, W); ap = pos; aq = q; }
  }
  int a = t[pos], s = striche + (a == 0), z = schritte + 1;
  if (tiefe == 4 && knoten++ % teile != teil) return;
  da[q][a] = 1; haelt++;
  if (s > bestS || z > bestT) { d[q][a] = (T){-1, 3}; if (s > bestS) bestS = s; if (z > bestT) bestT = z; printf("Striche %d, Schritte %d: ", s, z); zeige(); }
  for (int r = 0; r < (benutzt < N ? benutzt + 1 : N); r++) for (int op = 0; op < 4; op++) {
    if (r == q && op - 2 == a) continue;      /* tut nichts */
    if (schritte == 0 && op == 0) continue;   /* Spiegelbild */
    d[q][a] = (T){r, op}; suche(t, pos, q, schritte, striche, r == benutzt ? benutzt + 1 : benutzt, tiefe + 1);
  }
  da[q][a] = 0;
}
int main(int c, char **v) {
  if (c < 3) { puts("Aufruf: biber ZUSTAENDE SCHRITTGRENZE [TEIL TEILE]"); return 1; }
  N = atoi(v[1]); LIM = atoi(v[2]); if (c > 4) { teil = atoi(v[3]); teile = atoi(v[4]); }
  if (N < 1 || N > 6 || LIM > W / 2 - 2) { puts("1 bis 6 Zustände, Schrittgrenze höchstens 698"); return 1; }
  char leer[W] = {0}; suche(leer, W / 2, 0, 0, 0, 1, 0);
  printf("Zustände %d: höchstens %d Striche, höchstens %d Schritte (%ld Maschinen halten, %ld an der Schrittgrenze)\n", N, bestS, bestT, haelt, offen);
}
