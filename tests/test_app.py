import unittest

from fastapi.testclient import TestClient

from app import app


class AppTests(unittest.TestCase):
    def setUp(self):
        self.client = TestClient(app)

    def test_page_assets_and_health(self):
        page = self.client.get("/")
        self.assertEqual(page.status_code, 200)
        self.assertIn("見積もり作成", page.text)
        self.assertIn("App Service Builder (Python)", page.text)
        self.assertNotIn("このアプリが届くまで", page.text)
        self.assertNotIn("仕組みを見る", page.text)
        self.assertEqual(self.client.get("/static/app.js").status_code, 200)
        self.assertEqual(self.client.get("/static/style.css").status_code, 200)
        health = self.client.get("/health")
        self.assertEqual((health.status_code, health.text), (200, "OK\n"))

    def test_multiple_items_and_tax_rounding(self):
        response = self.client.post("/api/estimate", json={"items": [
            {"name": "制作", "quantity": 2, "unit_price": 123},
            {"name": "設定", "quantity": 1, "unit_price": 3},
        ]})
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.json(), {
            "amounts": [246, 3], "subtotal": 249, "tax": 24, "total": 273,
        })

    def test_invalid_items_are_rejected(self):
        cases = [
            [],
            [{"name": " ", "quantity": 1, "unit_price": 0}],
            [{"name": "品目", "quantity": 0, "unit_price": 100}],
            [{"name": "品目", "quantity": 1.5, "unit_price": 100}],
            [{"name": "品目", "quantity": 1, "unit_price": -1}],
            [{"name": "品目", "quantity": 1, "unit_price": 100_000_001}],
            [{"name": "品目", "quantity": 1, "unit_price": 0}] * 21,
        ]
        for items in cases:
            with self.subTest(items=items):
                response = self.client.post("/api/estimate", json={"items": items})
                self.assertEqual(response.status_code, 422)
                self.assertIn("明細を確認", response.json()["message"])


if __name__ == "__main__":
    unittest.main()
