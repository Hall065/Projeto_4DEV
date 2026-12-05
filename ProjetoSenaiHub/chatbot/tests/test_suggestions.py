import sys
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from contextual import DatasetSelection, PageContext
from suggestions import build_suggestions


ID = "10000000-0000-0000-0000-000000000001"


class SuggestionTests(unittest.TestCase):
    def test_grid_suggestions_are_bounded_and_source_aware(self):
        page = PageContext(
            route="/grid/chamados",
            fingerprint="abc",
            datasets=[DatasetSelection(source="chamados", ids=[ID], loaded_count=1)],
        )
        response = build_suggestions(page, "grid_chefe")
        self.assertLessEqual(len(response.suggestions), 4)
        self.assertEqual(response.context_fingerprint, "abc")
        self.assertTrue(all(item.id.startswith("grid_") for item in response.suggestions))
        stock_page = PageContext(
            route="/grid/estoque",
            datasets=[DatasetSelection(source="estoque", ids=[ID], loaded_count=1)],
        )
        stock_ids = [item.id for item in build_suggestions(stock_page, "grid_chefe").suggestions]
        self.assertNotIn("grid_unassigned", stock_ids)

    def test_no_loaded_authorized_source_returns_no_promises(self):
        page = PageContext(route="/connect/alunos", datasets=[])
        self.assertEqual(build_suggestions(page, "secretaria").suggestions, [])

    def test_forbidden_route_and_loading_return_no_suggestions(self):
        page = PageContext(route="/grid/chamados", loading=True, datasets=[DatasetSelection(source="chamados", ids=[ID])])
        self.assertEqual(build_suggestions(page, "grid_chefe").suggestions, [])
        page.loading = False
        self.assertEqual(build_suggestions(page, "empresa").suggestions, [])


if __name__ == "__main__":
    unittest.main()

