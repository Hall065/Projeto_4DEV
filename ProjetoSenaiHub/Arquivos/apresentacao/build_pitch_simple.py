#!/usr/bin/env python3
"""SENAI HUB — pitch simples 15 min. Sem animações. Visual red/white minimalista."""

from pathlib import Path

from pptx import Presentation
from pptx.dml.color import RGBColor
from pptx.enum.shapes import MSO_SHAPE
from pptx.enum.text import PP_ALIGN, MSO_ANCHOR
from pptx.oxml.ns import qn
from pptx.util import Inches, Pt

ROOT = Path(__file__).resolve().parents[2]
BRAND = ROOT / "frontend" / "src" / "assets" / "brand"
OUT = Path(__file__).resolve().parent / "SENAI_HUB_Pitch_15min.pptx"

# Tokens (referência red/white + SENAI)
WHITE = RGBColor(0xFF, 0xFF, 0xFF)
BG = RGBColor(0xFF, 0xFF, 0xFF)
INK = RGBColor(0x0A, 0x0C, 0x10)
MUTED = RGBColor(0x6B, 0x72, 0x85)
RED = RGBColor(0xE3, 0x06, 0x13)
SOFT = RGBColor(0xF4, 0xF4, 0xF5)
LINE = RGBColor(0xE5, 0xE7, 0xEB)

W = Inches(13.333)
H = Inches(7.5)
FONT = "Arial"


def rgb_fill(shape, color):
    shape.fill.solid()
    shape.fill.fore_color.rgb = color
    shape.line.fill.background()


def txt(slide, left, top, width, height, text, *, size=18, bold=False, color=INK, align=PP_ALIGN.LEFT, name="t"):
    box = slide.shapes.add_textbox(left, top, width, height)
    box.name = name
    tf = box.text_frame
    tf.word_wrap = True
    body = tf._txBody.find(qn("a:bodyPr"))
    if body is not None:
        body.set("anchor", "t")
    lines = str(text).split("\n")
    for i, line in enumerate(lines):
        p = tf.paragraphs[0] if i == 0 else tf.add_paragraph()
        p.alignment = align
        run = p.runs[0] if p.runs else p.add_run()
        run.text = line
        run.font.size = Pt(size)
        run.font.bold = bold
        run.font.color.rgb = color
        run.font.name = FONT
    return box


def rect(slide, left, top, width, height, fill, *, name="r"):
    s = slide.shapes.add_shape(MSO_SHAPE.RECTANGLE, left, top, width, height)
    s.name = name
    rgb_fill(s, fill)
    return s


def round_rect(slide, left, top, width, height, fill, *, name="rr", line=None):
    s = slide.shapes.add_shape(MSO_SHAPE.ROUNDED_RECTANGLE, left, top, width, height)
    s.name = name
    rgb_fill(s, fill)
    if line is not None:
        s.line.color.rgb = line
        s.line.width = Pt(1)
    try:
        s.adjustments[0] = 0.12
    except Exception:
        pass
    return s


def pill(slide, left, top, width, height, fill, label, *, name="pill"):
    s = slide.shapes.add_shape(MSO_SHAPE.ROUNDED_RECTANGLE, left, top, width, height)
    s.name = name
    rgb_fill(s, fill)
    try:
        s.adjustments[0] = 0.5
    except Exception:
        pass
    tf = s.text_frame
    tf.word_wrap = False
    p = tf.paragraphs[0]
    p.alignment = PP_ALIGN.CENTER
    run = p.add_run()
    run.text = label
    run.font.size = Pt(12)
    run.font.bold = True
    run.font.color.rgb = WHITE
    run.font.name = FONT
    # vertical center
    body = tf._txBody.find(qn("a:bodyPr"))
    if body is not None:
        body.set("anchor", "ctr")
    return s


def ph(slide, left, top, width, height, label, *, name="ph"):
    round_rect(slide, left, top, width, height, SOFT, name=name, line=LINE)
    txt(
        slide,
        left + Inches(0.2),
        top + height / 2 - Inches(0.2),
        width - Inches(0.4),
        Inches(0.4),
        f"[PLACEHOLDER: {label}]",
        size=12,
        color=MUTED,
        align=PP_ALIGN.CENTER,
        name=f"{name}_l",
    )


def footer_dot(slide):
    # pequeno acento vermelho canto inferior direito (referência)
    s = slide.shapes.add_shape(MSO_SHAPE.OVAL, Inches(12.55), Inches(6.95), Inches(0.22), Inches(0.22))
    rgb_fill(s, RED)
    s.name = "dot"


def new_slide(prs):
    slide = prs.slides.add_slide(prs.slide_layouts[6])
    rect(slide, 0, 0, W, H, BG, name="__bg")
    return slide


def add_logo(slide, left, top, width=Inches(2.4)):
    path = BRAND / "hub-logo-expanded.png"
    if path.exists():
        pic = slide.shapes.add_picture(str(path), left, top, width=width)
        pic.name = "logo"
        return pic
    return None


def notes(slide, text: str):
    slide.notes_slide.notes_text_frame.text = text


def build():
    prs = Presentation()
    prs.slide_width = W
    prs.slide_height = H

    # 1 — Capa (~20s)
    s = new_slide(prs)
    rect(s, Inches(7.4), 0, Inches(5.933), H, RED, name="hero_panel")
    ph(s, Inches(7.7), Inches(1.2), Inches(5.3), Inches(5.1), "Foto campus / mockup Hub", name="ph_hero")
    add_logo(s, Inches(0.9), Inches(1.4), Inches(3.2))
    txt(s, Inches(0.9), Inches(3.2), Inches(6), Inches(1.6), "Campus, aula e rotina\nem um só lugar.", size=36, bold=True, name="title")
    txt(s, Inches(0.9), Inches(5.2), Inches(6), Inches(0.5), "Projeto 4DEV  ·  ADS SENAI  ·  2026", size=14, color=MUTED, name="meta")
    footer_dot(s)
    notes(s, "~20s · Só o nome + a linha. Segura 2 segundos. Não explique módulos ainda.")

    # 2 — Integrantes (~30s)
    s = new_slide(prs)
    txt(s, Inches(0.9), Inches(0.7), Inches(11), Inches(0.4), "EQUIPE", size=12, bold=True, color=RED, name="eyebrow")
    txt(s, Inches(0.9), Inches(1.15), Inches(11), Inches(0.7), "Integrantes", size=40, bold=True, name="title")
    names = ["João Vitor Francisco", "Gabriel Soares", "Gabriel Gomes"]
    for i, name in enumerate(names):
        x = Inches(0.9) + i * Inches(4.05)
        ph(s, x, Inches(2.3), Inches(3.7), Inches(3.2), f"Foto — {name}", name=f"ph_{i}")
        txt(s, x, Inches(5.7), Inches(3.7), Inches(0.5), name, size=16, bold=True, align=PP_ALIGN.CENTER, name=f"n_{i}")
    txt(s, Inches(0.9), Inches(6.5), Inches(11), Inches(0.4), "Projeto 4DEV  ·  Desenvolvimento — 4º semestre", size=13, color=MUTED, name="sub")
    footer_dot(s)
    notes(s, "~30s · Apresentar os 3 nomes. Sem biografia. Contexto: 4º semestre ADS.")

    # 3 — Por que surgiu (~1m30)
    s = new_slide(prs)
    txt(s, Inches(0.9), Inches(0.7), Inches(11), Inches(0.35), "CONTEXTO", size=12, bold=True, color=RED, name="eyebrow")
    txt(s, Inches(0.9), Inches(1.15), Inches(11), Inches(1.0), "Por que o SENAI HUB\nsurgiu?", size=36, bold=True, name="title")
    pains = [
        ("Transparência", "Demandas e andamentos pouco visíveis entre áreas."),
        ("Rotina espalhada", "Acadêmico, manutenção e autorizações em canais separados."),
        ("Sem visão unificada", "Histórico frágil — difícil enxergar a unidade como um todo."),
    ]
    for i, (t, b) in enumerate(pains):
        y = Inches(3.0) + i * Inches(1.25)
        round_rect(s, Inches(0.9), y, Inches(11.5), Inches(1.1), SOFT, name=f"c_{i}")
        rect(s, Inches(0.9), y, Inches(0.12), Inches(1.1), RED, name=f"bar_{i}")
        txt(s, Inches(1.3), y + Inches(0.2), Inches(10.8), Inches(0.35), t, size=18, bold=True, name=f"ct_{i}")
        txt(s, Inches(1.3), y + Inches(0.55), Inches(10.8), Inches(0.4), b, size=14, color=MUTED, name=f"cb_{i}")
    footer_dot(s)
    notes(s, "~1m30 · Contar 1 história concreta (aluno / manutenção / coordenação). Não afirmar que a unidade inteira vive só de planilha.")

    # 4 — Como resolvemos (~1m)
    s = new_slide(prs)
    txt(s, Inches(0.9), Inches(0.7), Inches(11), Inches(0.35), "PROPOSTA", size=12, bold=True, color=RED, name="eyebrow")
    txt(s, Inches(0.9), Inches(1.15), Inches(11), Inches(0.8), "Como o produto responde.", size=36, bold=True, name="title")
    round_rect(s, Inches(0.9), Inches(2.4), Inches(5.5), Inches(4.0), SOFT, name="left")
    txt(s, Inches(1.3), Inches(2.8), Inches(4.7), Inches(0.4), "ANTES", size=12, bold=True, color=MUTED, name="l_lab")
    txt(s, Inches(1.3), Inches(3.5), Inches(4.7), Inches(2.2), "Informação espalhada.\nStatus pouco claro.\nPouco histórico estruturado.", size=20, bold=True, name="l_body")
    round_rect(s, Inches(6.9), Inches(2.4), Inches(5.5), Inches(4.0), RED, name="right")
    txt(s, Inches(7.3), Inches(2.8), Inches(4.7), Inches(0.4), "COM O HUB", size=12, bold=True, color=WHITE, name="r_lab")
    txt(s, Inches(7.3), Inches(3.5), Inches(4.7), Inches(2.2), "Um ambiente integrado.\nStatus e histórico.\nPessoas, espaços e processos.", size=20, bold=True, color=WHITE, name="r_body")
    footer_dot(s)
    notes(s, "~1m · Só a virada. Ainda não detalha features. Ponte para a frase-âncora.")

    # 5 — O que é (~1m)
    s = new_slide(prs)
    txt(s, Inches(0.9), Inches(0.6), Inches(11), Inches(0.35), "PRODUTO", size=12, bold=True, color=RED, name="eyebrow")
    txt(s, Inches(0.9), Inches(1.05), Inches(11.5), Inches(1.2), "Um ambiente digital para conectar\npessoas, espaços e processos do SENAI.", size=28, bold=True, name="title")
    mods = [
        ("Hub", "Entrada e permissões"),
        ("Connect", "Vida acadêmica"),
        ("Grid", "Campus e manutenção"),
        ("SAFE", "Entrada e saída"),
    ]
    for i, (t, b) in enumerate(mods):
        x = Inches(0.9) + i * Inches(3.05)
        round_rect(s, x, Inches(3.0), Inches(2.9), Inches(3.2), SOFT, name=f"m_{i}")
        pill(s, x + Inches(0.35), Inches(3.35), Inches(2.2), Inches(0.45), RED, t, name=f"p_{i}")
        txt(s, x + Inches(0.25), Inches(4.2), Inches(2.4), Inches(1.2), b, size=16, color=MUTED, align=PP_ALIGN.CENTER, name=f"mb_{i}")
    footer_dot(s)
    notes(s, "~1m · Ler a frase-âncora. Quatro módulos, um hub. Aprofundar só os diferenciais a seguir.")

    # 6 — Landing (~1m)
    s = new_slide(prs)
    txt(s, Inches(0.9), Inches(0.6), Inches(5.5), Inches(0.35), "DIFERENCIAL", size=12, bold=True, color=RED, name="eyebrow")
    txt(s, Inches(0.9), Inches(1.1), Inches(5.5), Inches(1.4), "Landing page.\nParece produto.", size=34, bold=True, name="title")
    txt(s, Inches(0.9), Inches(3.0), Inches(5.5), Inches(1.5), "Primeira impressão pensada como produto: identidade, clareza e navegação — não como trabalho escolar.", size=16, color=MUTED, name="body")
    ph(s, Inches(6.8), Inches(1.0), Inches(5.7), Inches(5.5), "Screenshot / gif da landing", name="ph_land")
    footer_dot(s)
    notes(s, "~1m · Mostrar print se tiver. Foco em identidade e primeira impressão.")

    # 7 — Connect calendário (~1m30)
    s = new_slide(prs)
    txt(s, Inches(0.9), Inches(0.6), Inches(5.5), Inches(0.35), "CONNECT", size=12, bold=True, color=RED, name="eyebrow")
    txt(s, Inches(0.9), Inches(1.1), Inches(5.5), Inches(1.4), "Calendário\nde aulas.", size=34, bold=True, name="title")
    txt(s, Inches(0.9), Inches(3.0), Inches(5.5), Inches(1.8), "A rotina acadêmica visível: turmas, horários e acompanhamento em um só lugar — sem planilha paralela.", size=16, color=MUTED, name="body")
    ph(s, Inches(6.8), Inches(1.0), Inches(5.7), Inches(5.5), "Print do calendário Connect", name="ph_cal")
    footer_dot(s)
    notes(s, "~1m30 · Diferencial acadêmico. Preferência: abrir o calendário ao vivo se estável.")

    # 8 — Grid Kanban (~1m30)
    s = new_slide(prs)
    txt(s, Inches(0.9), Inches(0.6), Inches(5.5), Inches(0.35), "GRID", size=12, bold=True, color=RED, name="eyebrow")
    txt(s, Inches(0.9), Inches(1.1), Inches(5.5), Inches(1.4), "Kanban\ndo campus.", size=34, bold=True, name="title")
    txt(s, Inches(0.9), Inches(3.0), Inches(5.5), Inches(1.8), "Chamados e tarefas com status transparente: o que está aberto, com quem está e o que avançou.", size=16, color=MUTED, name="body")
    ph(s, Inches(6.8), Inches(1.0), Inches(5.7), Inches(5.5), "Print do Kanban Grid", name="ph_kanban")
    footer_dot(s)
    notes(s, "~1m30 · Gancho: transparência do andamento. Chamado → status → responsável.")

    # 9 — Mapa 3D (~2m)
    s = new_slide(prs)
    txt(s, Inches(0.9), Inches(0.6), Inches(11), Inches(0.35), "MAPA", size=12, bold=True, color=RED, name="eyebrow")
    txt(s, Inches(0.9), Inches(1.05), Inches(11), Inches(0.8), "O SENAI em 3D — não um retângulo genérico.", size=30, bold=True, name="title")
    txt(s, Inches(0.9), Inches(2.0), Inches(11), Inches(0.5), "Espaços reais do campus navegáveis no sistema.", size=16, color=MUTED, name="sub")
    ph(s, Inches(0.9), Inches(2.7), Inches(11.5), Inches(3.9), "Captura / gif do mapa 3D", name="ph_map")
    footer_dot(s)
    notes(s, "~2m · Momento visual. Se demo: pan/zoom curto. Se simulação: não vender como planta oficial validada.")

    # 10 — Dificuldades (~1m30)
    s = new_slide(prs)
    txt(s, Inches(0.9), Inches(0.7), Inches(11), Inches(0.35), "CAMINHO", size=12, bold=True, color=RED, name="eyebrow")
    txt(s, Inches(0.9), Inches(1.15), Inches(11), Inches(0.7), "Dificuldades.", size=40, bold=True, name="title")
    diffs = [
        ("Escopo amplo", "Quatro módulos + web e mobile — priorizar o que diferencia."),
        ("Arquiteturas distintas", "Web (Laravel) e app (Supabase) com caminhos independentes."),
        ("Mapa e dados reais", "Do genérico ao campus real — iteração e validação contínuas."),
        ("Demo sob pressão", "Ambiente, contas e fallback estático para a banca."),
    ]
    for i, (t, b) in enumerate(diffs):
        col = i % 2
        row = i // 2
        x = Inches(0.9) + col * Inches(6.1)
        y = Inches(2.3) + row * Inches(2.2)
        round_rect(s, x, y, Inches(5.8), Inches(1.95), SOFT, name=f"d_{i}")
        txt(s, x + Inches(0.35), y + Inches(0.35), Inches(5.1), Inches(0.4), t, size=18, bold=True, name=f"dt_{i}")
        txt(s, x + Inches(0.35), y + Inches(0.9), Inches(5.1), Inches(0.8), b, size=14, color=MUTED, name=f"db_{i}")
    footer_dot(s)
    notes(s, "~1m30 · Honestidade. Não dramatizar — mostrar decisão de priorizar diferenciais.")

    # 11 — O que está de pé (~1m)
    s = new_slide(prs)
    txt(s, Inches(0.9), Inches(0.7), Inches(11), Inches(0.35), "RESULTADOS", size=12, bold=True, color=RED, name="eyebrow")
    txt(s, Inches(0.9), Inches(1.15), Inches(11), Inches(0.7), "O que já está de pé.", size=36, bold=True, name="title")
    items = [
        "Landing e identidade de produto",
        "Connect com calendário e rotina acadêmica",
        "Grid com Kanban de chamados/tarefas",
        "Mapa 3D do campus",
        "Hub com acesso por perfil e módulos",
    ]
    for i, item in enumerate(items):
        y = Inches(2.2) + i * Inches(0.85)
        round_rect(s, Inches(0.9), y, Inches(11.5), Inches(0.7), SOFT, name=f"r_{i}")
        oval = s.shapes.add_shape(MSO_SHAPE.OVAL, Inches(1.2), y + Inches(0.22), Inches(0.28), Inches(0.28))
        rgb_fill(oval, RED)
        txt(s, Inches(1.75), y + Inches(0.18), Inches(10.3), Inches(0.4), item, size=18, bold=True, name=f"rt_{i}")
    footer_dot(s)
    notes(s, "~1m · Só o entregue no código/demo. Sem percentuais. Planejado ≠ entregue.")

    # 12 — Fechamento (~40s)
    s = new_slide(prs)
    rect(s, 0, 0, W, H, INK, name="__bg")
    add_logo(s, Inches(4.7), Inches(1.8), Inches(3.9))
    txt(s, Inches(1.2), Inches(3.5), Inches(10.9), Inches(1.2), "Pessoas, espaços e processos\nconectados.", size=32, bold=True, color=WHITE, align=PP_ALIGN.CENTER, name="final")
    txt(s, Inches(1.2), Inches(5.3), Inches(10.9), Inches(0.4), "João Vitor Francisco  ·  Gabriel Soares  ·  Gabriel Gomes", size=14, color=MUTED, align=PP_ALIGN.CENTER, name="team")
    txt(s, Inches(1.2), Inches(6.0), Inches(10.9), Inches(0.4), "github.com/Hall065/Projeto_4DEV", size=13, color=RED, align=PP_ALIGN.CENTER, name="gh")
    oval = s.shapes.add_shape(MSO_SHAPE.OVAL, Inches(6.55), Inches(6.6), Inches(0.22), Inches(0.22))
    rgb_fill(oval, RED)
    notes(s, "~40s · Frase final. Abrir para perguntas. Demo só se sobrar tempo e ambiente ok.")

    try:
        prs.save(OUT)
    except PermissionError:
        alt = OUT.with_name("SENAI_HUB_Pitch_15min_v2.pptx")
        prs.save(alt)
        print(f"v1 locked — saved {alt} ({len(prs.slides)} slides)")
        return
    print(f"Saved {OUT} ({len(prs.slides)} slides)")


if __name__ == "__main__":
    build()
