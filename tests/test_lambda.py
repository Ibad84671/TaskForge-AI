import ast
import pathlib
import unittest

ROOT = pathlib.Path(__file__).resolve().parents[1]
LAMBDA = ROOT / 'lambda' / 'task-api' / 'lambda_function.py'


class RepositoryQualityTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.source = LAMBDA.read_text(encoding='utf-8')
        cls.tree = ast.parse(cls.source)

    def test_lambda_handler_exists(self):
        self.assertIn('lambda_handler', {n.name for n in ast.walk(self.tree) if isinstance(n, (ast.FunctionDef, ast.AsyncFunctionDef))})

    def test_authenticated_identity_is_derived_from_claims(self):
        self.assertIn('requestContext', self.source)
        self.assertIn('authorizer', self.source)
        self.assertIn('sub', self.source)

    def test_browser_user_id_is_not_used_for_ownership(self):
        self.assertNotIn('data.get("userId")', self.source)
        self.assertNotIn('params.get("userId")', self.source)

    def test_no_dynamodb_scan(self):
        self.assertNotIn('.scan(', self.source)

    def test_ai_is_explicit_and_confirmable(self):
        for action in ('breakdown', 'summarize', 'rewrite', 'daily-plan'):
            self.assertIn(action, self.source)
        self.assertIn('requiresConfirmation', self.source)

    def test_frontend_has_no_bearer_token(self):
        api = (ROOT / 'frontend' / 'js' / 'api.js').read_text(encoding='utf-8')
        self.assertNotIn('eyJ', api)


if __name__ == '__main__':
    unittest.main()
