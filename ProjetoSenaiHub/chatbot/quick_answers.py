"""Validated deterministic answers for simple Nexus metrics."""
from __future__ import annotations

from typing import Any

from suggestions import suggestion_ids_for_route


SOURCE_LABELS = {
    "alunos": "Alunos",
    "professores": "Professores",
    "turmas": "Turmas",
    "cursos": "Cursos",
    "empresas": "Empresas",
    "frequencias": "Registros de frequência",
    "contratos": "Contratos",
    "salarios": "Registros salariais",
    "chamados": "Chamados",
    "tarefas": "Tarefas",
    "estoque": "Itens de estoque",
    "usuarios": "Usuários",
    "autorizacoes": "Autorizações",
}


def build_quick_answer(suggestion_id: str | None, context: dict[str, Any]) -> dict[str, Any] | None:
    route = str((context.get("pagina") or {}).get("route") or "")
    if not suggestion_id or suggestion_id not in suggestion_ids_for_route(route) or not suggestion_id.endswith("_overview"):
        return None

    metrics: list[dict[str, str]] = []
    evidence_ids: list[str] = []
    for source, payload in (context.get("dados") or {}).items():
        if not payload.get("disponivel"):
            continue
        count = (payload.get("indicadores") or {}).get("registros_analisados")
        evidence_id = f"{source}:resumo"
        if not isinstance(count, int) or not any(item.get("id") == evidence_id for item in context.get("evidencias", [])):
            continue
        evidence_ids.append(evidence_id)
        metrics.append(
            {
                "label": SOURCE_LABELS.get(source, source.replace("_", " ").title()),
                "value": str(count),
                "detail": "registros verificados no recorte",
                "evidence_id": evidence_id,
            }
        )
        if len(metrics) == 4:
            break

    if not metrics:
        return {
            "answer": "Não há registros verificados suficientes para resumir este recorte.",
            "headline": "Este recorte ainda não tem dados verificáveis",
            "summary": ["A tela não forneceu uma fonte carregada que pudesse ser revalidada."],
            "metrics": [],
            "evidence_ids": [],
            "actions": [],
            "follow_up_suggestions": [],
            "limitations": list(context.get("limitacoes") or [])[:3],
            "freshness": str(context.get("data_consulta") or ""),
        }

    metric_text = ", ".join(f"{item['label'].lower()}: {item['value']}" for item in metrics)
    follow_ups = [item for item in sorted(suggestion_ids_for_route(route)) if item != suggestion_id][:3]
    return {
        "answer": f"No recorte validado agora, encontrei {metric_text}. As contagens representam somente os registros carregados e autorizados nesta tela.",
        "headline": "Resumo verificado do recorte atual",
        "summary": [
            f"Foram verificadas {len(metrics)} fontes disponíveis para o seu perfil.",
            "As contagens não representam automaticamente todo o banco.",
        ],
        "metrics": metrics,
        "evidence_ids": evidence_ids,
        "actions": [],
        "follow_up_suggestions": follow_ups,
        "limitations": list(context.get("limitacoes") or [])[:3],
        "freshness": str(context.get("data_consulta") or ""),
    }
