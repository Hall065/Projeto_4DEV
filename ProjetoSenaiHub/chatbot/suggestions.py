"""Deterministic, permission-aware suggestions for Nexus."""
from __future__ import annotations

from dataclasses import dataclass
from typing import Literal

from pydantic import BaseModel, Field

from contextual import PageContext, ROUTE_SOURCES, allowed_sources, can_access_route


SuggestionKind = Literal["overview", "risk", "opportunity", "plan"]


class Suggestion(BaseModel):
    id: str = Field(max_length=60)
    label: str = Field(max_length=90)
    query: str = Field(max_length=280)
    kind: SuggestionKind
    icon: str = Field(max_length=30)
    estimated_seconds: int = Field(ge=1, le=30)


class SuggestionResponse(BaseModel):
    suggestions: list[Suggestion] = Field(default_factory=list, max_length=4)
    context_fingerprint: str = Field(default="", max_length=64)


@dataclass(frozen=True)
class SuggestionTemplate:
    id: str
    label: str
    query: str
    kind: SuggestionKind
    icon: str
    sources: frozenset[str]
    estimated_seconds: int = 4


CATALOG: dict[str, tuple[SuggestionTemplate, ...]] = {
    "connect": (
        SuggestionTemplate("connect_overview", "Resumir este recorte", "Resuma os principais indicadores deste recorte e destaque o que merece atenção.", "overview", "chart", frozenset({"alunos", "turmas", "cursos", "contratos", "frequencias"})),
        SuggestionTemplate("connect_attendance", "Ver frequência", "Analise a frequência disponível neste recorte, separando fatos, limitações e pontos de atenção.", "risk", "calendar", frozenset({"frequencias"})),
        SuggestionTemplate("connect_bottlenecks", "Encontrar gargalos", "Identifique gargalos acadêmicos ou administrativos sustentados pelas evidências deste recorte.", "opportunity", "search", frozenset({"alunos", "turmas", "contratos", "frequencias"})),
        SuggestionTemplate("connect_plan", "Criar plano priorizado", "Crie um plano curto e priorizado para os riscos confirmados neste recorte, sem executar mudanças.", "plan", "checklist", frozenset({"alunos", "turmas", "contratos", "frequencias"}), 6),
    ),
    "grid": (
        SuggestionTemplate("grid_overview", "Resumir operação", "Resuma o estado operacional deste recorte, com volume, prioridade e responsáveis quando disponíveis.", "overview", "chart", frozenset({"chamados", "tarefas", "estoque"})),
        SuggestionTemplate("grid_critical", "Priorizar itens críticos", "Liste os itens críticos deste recorte por impacto, urgência e esforço, sem inventar SLA.", "risk", "alert", frozenset({"chamados", "tarefas", "estoque"})),
        SuggestionTemplate("grid_unassigned", "Ver pendências sem dono", "Identifique chamados ou tarefas sem responsável e explique o impacto operacional observado.", "opportunity", "users", frozenset({"chamados", "tarefas"})),
        SuggestionTemplate("grid_plan", "Montar plano operacional", "Monte um plano operacional priorizado para este recorte e proponha indicadores de revisão.", "plan", "checklist", frozenset({"chamados", "tarefas", "estoque"}), 6),
    ),
    "safe": (
        SuggestionTemplate("safe_overview", "Resumir autorizações", "Resuma as autorizações deste recorte por etapa e destaque pendências relevantes.", "overview", "shield", frozenset({"autorizacoes"})),
        SuggestionTemplate("safe_pending", "Ver pendências", "Identifique concentrações de pendências neste recorte sem expor motivos sensíveis.", "risk", "clock", frozenset({"autorizacoes"})),
        SuggestionTemplate("safe_flow", "Melhorar o fluxo", "Aponte oportunidades seguras para agilizar o fluxo de autorizações, mantendo aprovação humana.", "opportunity", "route", frozenset({"autorizacoes"})),
        SuggestionTemplate("safe_plan", "Criar plano de acompanhamento", "Crie um plano de acompanhamento para as pendências confirmadas, sem liberar acessos.", "plan", "checklist", frozenset({"autorizacoes"}), 6),
    ),
}


def module_for_route(route: str) -> str | None:
    parts = route.strip("/").split("/")
    return parts[0] if parts and parts[0] in CATALOG else None


def suggestion_ids_for_route(route: str) -> set[str]:
    module = module_for_route(route)
    return {item.id for item in CATALOG.get(module or "", ())}


def build_suggestions(page: PageContext, role: str) -> SuggestionResponse:
    if page.loading or not can_access_route(role, page.route):
        return SuggestionResponse(context_fingerprint=page.fingerprint)
    route_sources = set(ROUTE_SOURCES.get(page.route, ()))
    permitted = route_sources & allowed_sources(role)
    available = {
        item.source
        for item in page.datasets
        if item.source in permitted and (item.ids or item.loaded_count > 0)
    }
    module = module_for_route(page.route)
    if not module or not available:
        return SuggestionResponse(context_fingerprint=page.fingerprint)
    selected = [item for item in CATALOG[module] if item.sources & available][:4]
    return SuggestionResponse(
        suggestions=[
            Suggestion(
                id=item.id,
                label=item.label,
                query=item.query,
                kind=item.kind,
                icon=item.icon,
                estimated_seconds=item.estimated_seconds,
            )
            for item in selected
        ],
        context_fingerprint=page.fingerprint,
    )
