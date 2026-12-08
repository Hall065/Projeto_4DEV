-- O executor privado controla este schema. O mapa não concede acesso ao aplicativo.
BEGIN;
SET LOCAL lock_timeout = '4s';
CREATE SCHEMA senai_importacao;
REVOKE ALL ON SCHEMA senai_importacao FROM PUBLIC, anon, authenticated;
CREATE TABLE senai_importacao.identidades (
    origem text NOT NULL CHECK (btrim(origem) <> ''),
    usuario_legado text NOT NULL CHECK (btrim(usuario_legado) <> ''),
    perfil_id uuid NOT NULL REFERENCES hub.usuarios(id) ON DELETE RESTRICT,
    vinculado_em timestamptz NOT NULL DEFAULT now(),
    PRIMARY KEY (origem, usuario_legado),
    UNIQUE (origem, perfil_id)
);
REVOKE ALL ON TABLE senai_importacao.identidades FROM PUBLIC, anon, authenticated;
COMMIT;
