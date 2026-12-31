grammar MotionDsl

// Grammaire minimale (F-02). La syntaxe complète est décrite dans docs/syntax.md
// et sera ajoutée par les cartes G-01 à G-04.

entry Document:
    'animation' name=STRING;

hidden terminal WS: /\s+/;
terminal STRING: /"(\\.|[^"\\])*"/;
hidden terminal ML_COMMENT: /\/\*[\s\S]*?\*\//;
hidden terminal SL_COMMENT: /\/\/[^\n\r]*/;
