"""TaskFlow backend API tests - covers auth, projects, members, tasks, dashboard."""
import os
import time
import uuid
import requests
import pytest

BASE_URL = os.environ.get("REACT_APP_BACKEND_URL", "https://team-hub-104.preview.emergentagent.com").rstrip("/")
API = f"{BASE_URL}/api"

ADMIN_EMAIL = "admin@taskflow.com"
ADMIN_PASSWORD = "admin123"


def _unique_email(prefix="testuser"):
    return f"TEST_{prefix}_{uuid.uuid4().hex[:8]}@example.com"


# ------------- Auth tests -------------
@pytest.fixture(scope="module")
def admin_session():
    s = requests.Session()
    r = s.post(f"{API}/auth/login", json={"email": ADMIN_EMAIL, "password": ADMIN_PASSWORD})
    assert r.status_code == 200, r.text
    data = r.json()
    s.headers.update({"Authorization": f"Bearer {data['token']}"})
    s.user = data["user"]
    s.token = data["token"]
    return s


@pytest.fixture(scope="module")
def member_session():
    s = requests.Session()
    email = _unique_email("member")
    r = s.post(f"{API}/auth/register", json={"name": "Test Member", "email": email, "password": "pass1234"})
    assert r.status_code == 200, r.text
    data = r.json()
    s.headers.update({"Authorization": f"Bearer {data['token']}"})
    s.user = data["user"]
    s.token = data["token"]
    s.email = email
    return s


class TestAuth:
    def test_register_returns_user_token_and_cookie(self):
        email = _unique_email("reg")
        s = requests.Session()
        r = s.post(f"{API}/auth/register", json={"name": "Reg User", "email": email, "password": "pass1234"})
        assert r.status_code == 200, r.text
        data = r.json()
        assert "token" in data and isinstance(data["token"], str)
        assert data["user"]["email"] == email
        assert "id" in data["user"]
        # httpOnly cookie set
        assert "access_token" in s.cookies.get_dict()

    def test_register_duplicate_email_fails(self, admin_session):
        r = requests.post(f"{API}/auth/register", json={"name": "Dup", "email": ADMIN_EMAIL, "password": "x123456"})
        assert r.status_code == 400

    def test_login_invalid_credentials(self):
        r = requests.post(f"{API}/auth/login", json={"email": ADMIN_EMAIL, "password": "wrongpw"})
        assert r.status_code == 401

    def test_me_via_bearer(self, admin_session):
        r = requests.get(f"{API}/auth/me", headers={"Authorization": f"Bearer {admin_session.token}"})
        assert r.status_code == 200
        assert r.json()["email"] == ADMIN_EMAIL

    def test_me_via_cookie(self):
        s = requests.Session()
        r = s.post(f"{API}/auth/login", json={"email": ADMIN_EMAIL, "password": ADMIN_PASSWORD})
        assert r.status_code == 200
        r2 = s.get(f"{API}/auth/me")
        assert r2.status_code == 200
        assert r2.json()["email"] == ADMIN_EMAIL

    def test_me_unauthenticated(self):
        r = requests.get(f"{API}/auth/me")
        assert r.status_code == 401

    def test_logout_clears_cookie(self):
        s = requests.Session()
        s.post(f"{API}/auth/login", json={"email": ADMIN_EMAIL, "password": ADMIN_PASSWORD})
        assert "access_token" in s.cookies.get_dict()
        r = s.post(f"{API}/auth/logout")
        assert r.status_code == 200
        # After logout, the server should have unset the cookie.
        assert "access_token" not in s.cookies.get_dict() or s.cookies.get("access_token") in (None, "")


# ------------- Projects -------------
class TestProjects:
    def test_create_project_adds_creator_as_admin_and_member(self, admin_session):
        r = admin_session.post(f"{API}/projects", json={"name": "TEST_Proj", "description": "x"})
        assert r.status_code == 200, r.text
        p = r.json()
        assert "_id" not in p
        assert admin_session.user["id"] in p["admin_ids"]
        assert admin_session.user["id"] in p["member_ids"]
        admin_session.project_id = p["id"]

    def test_list_projects_only_user_scope(self, admin_session, member_session):
        # admin sees their project
        r = admin_session.get(f"{API}/projects")
        assert r.status_code == 200
        ids = [p["id"] for p in r.json()]
        assert admin_session.project_id in ids
        # new member doesn't see it
        r2 = member_session.get(f"{API}/projects")
        assert r2.status_code == 200
        assert admin_session.project_id not in [p["id"] for p in r2.json()]

    def test_get_project_no_access(self, admin_session, member_session):
        r = member_session.get(f"{API}/projects/{admin_session.project_id}")
        assert r.status_code in (403, 404)

    def test_add_member_by_email_admin_only(self, admin_session, member_session):
        # member cannot add
        r = member_session.post(
            f"{API}/projects/{admin_session.project_id}/members",
            json={"email": member_session.email},
        )
        assert r.status_code in (403, 404)
        # admin adds member
        r = admin_session.post(
            f"{API}/projects/{admin_session.project_id}/members",
            json={"email": member_session.email},
        )
        assert r.status_code == 200, r.text
        assert member_session.user["id"] in r.json()["member_ids"]

    def test_member_can_see_project_now(self, member_session, admin_session):
        r = member_session.get(f"{API}/projects/{admin_session.project_id}")
        assert r.status_code == 200

    def test_cannot_remove_creator(self, admin_session):
        r = admin_session.delete(
            f"{API}/projects/{admin_session.project_id}/members/{admin_session.user['id']}"
        )
        assert r.status_code == 400


# ------------- Tasks -------------
class TestTasks:
    def test_create_task_admin_only(self, admin_session, member_session):
        # Member should be rejected
        r = member_session.post(
            f"{API}/projects/{admin_session.project_id}/tasks",
            json={"title": "blocked", "priority": "low"},
        )
        assert r.status_code == 403
        # Admin can create
        r = admin_session.post(
            f"{API}/projects/{admin_session.project_id}/tasks",
            json={
                "title": "TEST_task1",
                "description": "desc",
                "due_date": "2020-01-01",
                "priority": "high",
                "assignee_id": member_session.user["id"],
                "status": "todo",
            },
        )
        assert r.status_code == 200, r.text
        t = r.json()
        assert "_id" not in t
        assert t["assignee_id"] == member_session.user["id"]
        admin_session.task_id = t["id"]

    def test_assignee_must_be_member(self, admin_session):
        r = admin_session.post(
            f"{API}/projects/{admin_session.project_id}/tasks",
            json={"title": "x", "priority": "low", "assignee_id": str(uuid.uuid4())},
        )
        assert r.status_code == 400

    def test_list_tasks_filters(self, admin_session):
        r = admin_session.get(
            f"{API}/projects/{admin_session.project_id}/tasks",
            params={"search": "TEST_task1", "priority": "high"},
        )
        assert r.status_code == 200
        tasks = r.json()
        assert any(t["id"] == admin_session.task_id for t in tasks)
        # priority filter excludes others
        r2 = admin_session.get(
            f"{API}/projects/{admin_session.project_id}/tasks",
            params={"priority": "low"},
        )
        assert all(t["priority"] == "low" for t in r2.json())

    def test_assignee_can_update_status_only(self, admin_session, member_session):
        # assignee changing status works
        r = member_session.patch(
            f"{API}/tasks/{admin_session.task_id}", json={"status": "in_progress"}
        )
        assert r.status_code == 200
        assert r.json()["status"] == "in_progress"
        # assignee trying to update title forbidden
        r2 = member_session.patch(
            f"{API}/tasks/{admin_session.task_id}", json={"title": "Hacked"}
        )
        assert r2.status_code == 403

    def test_non_member_rejected(self, admin_session):
        # Create an outsider
        s = requests.Session()
        email = _unique_email("outsider")
        rr = s.post(f"{API}/auth/register", json={"name": "Out", "email": email, "password": "pass1234"})
        token = rr.json()["token"]
        r = requests.patch(
            f"{API}/tasks/{admin_session.task_id}",
            json={"status": "done"},
            headers={"Authorization": f"Bearer {token}"},
        )
        assert r.status_code in (403, 404)

    def test_admin_can_update_all_fields(self, admin_session):
        r = admin_session.patch(
            f"{API}/tasks/{admin_session.task_id}",
            json={"title": "TEST_task1_updated", "priority": "low"},
        )
        assert r.status_code == 200
        d = r.json()
        assert d["title"] == "TEST_task1_updated"
        assert d["priority"] == "low"

    def test_delete_task_admin_only(self, admin_session, member_session):
        r = member_session.delete(f"{API}/tasks/{admin_session.task_id}")
        assert r.status_code == 403
        r = admin_session.delete(f"{API}/tasks/{admin_session.task_id}")
        assert r.status_code == 200


# ------------- Dashboard -------------
class TestDashboard:
    def test_dashboard_shape(self, admin_session):
        r = admin_session.get(f"{API}/dashboard")
        assert r.status_code == 200
        d = r.json()
        for k in ("total_tasks", "by_status", "per_user", "overdue", "total_projects", "my_tasks"):
            assert k in d
        assert set(["todo", "in_progress", "done"]).issubset(d["by_status"].keys())
