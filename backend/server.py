from dotenv import load_dotenv
from pathlib import Path

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

import os
import uuid
import logging
from datetime import datetime, timezone, timedelta
from typing import List, Optional

import bcrypt
import jwt
from fastapi import FastAPI, APIRouter, HTTPException, Depends, Request, Response
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
from pydantic import BaseModel, Field, EmailStr, ConfigDict


# -------- Config / DB --------
mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

JWT_SECRET = os.environ['JWT_SECRET']
JWT_ALGORITHM = "HS256"
ACCESS_TOKEN_MINUTES = 60 * 24  # 1 day for simplicity

app = FastAPI(title="TaskFlow API")
api_router = APIRouter(prefix="/api")


# -------- Models --------
class UserPublic(BaseModel):
    id: str
    name: str
    email: EmailStr
    role: str
    created_at: str


class RegisterIn(BaseModel):
    name: str = Field(min_length=1, max_length=80)
    email: EmailStr
    password: str = Field(min_length=6, max_length=200)


class LoginIn(BaseModel):
    email: EmailStr
    password: str


class AuthOut(BaseModel):
    user: UserPublic
    token: str


class ProjectIn(BaseModel):
    name: str = Field(min_length=1, max_length=120)
    description: Optional[str] = ""


class Project(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str
    name: str
    description: str
    created_by: str
    admin_ids: List[str]
    member_ids: List[str]
    created_at: str


class AddMemberIn(BaseModel):
    email: EmailStr
    role: str = "member"  # "admin" or "member"


class TaskIn(BaseModel):
    title: str = Field(min_length=1, max_length=200)
    description: Optional[str] = ""
    due_date: Optional[str] = None  # ISO date YYYY-MM-DD
    priority: str = Field(default="medium")  # low | medium | high
    assignee_id: Optional[str] = None
    status: str = Field(default="todo")  # todo | in_progress | done


class TaskUpdate(BaseModel):
    title: Optional[str] = None
    description: Optional[str] = None
    due_date: Optional[str] = None
    priority: Optional[str] = None
    assignee_id: Optional[str] = None
    status: Optional[str] = None


class Task(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str
    project_id: str
    title: str
    description: str
    due_date: Optional[str]
    priority: str
    assignee_id: Optional[str]
    status: str
    created_by: str
    created_at: str
    updated_at: str


# -------- Helpers --------
def hash_password(password: str) -> str:
    return bcrypt.hashpw(password.encode("utf-8"), bcrypt.gensalt()).decode("utf-8")


def verify_password(plain: str, hashed: str) -> bool:
    try:
        return bcrypt.checkpw(plain.encode("utf-8"), hashed.encode("utf-8"))
    except Exception:
        return False


def create_access_token(user_id: str, email: str) -> str:
    payload = {
        "sub": user_id,
        "email": email,
        "exp": datetime.now(timezone.utc) + timedelta(minutes=ACCESS_TOKEN_MINUTES),
        "type": "access",
    }
    return jwt.encode(payload, JWT_SECRET, algorithm=JWT_ALGORITHM)


def user_to_public(u: dict) -> dict:
    return {
        "id": u["id"],
        "name": u["name"],
        "email": u["email"],
        "role": u.get("role", "member"),
        "created_at": u["created_at"],
    }


async def get_current_user(request: Request) -> dict:
    token = request.cookies.get("access_token")
    if not token:
        auth = request.headers.get("Authorization", "")
        if auth.startswith("Bearer "):
            token = auth[7:]
    if not token:
        raise HTTPException(status_code=401, detail="Not authenticated")
    try:
        payload = jwt.decode(token, JWT_SECRET, algorithms=[JWT_ALGORITHM])
        if payload.get("type") != "access":
            raise HTTPException(status_code=401, detail="Invalid token type")
        user = await db.users.find_one({"id": payload["sub"]}, {"_id": 0})
        if not user:
            raise HTTPException(status_code=401, detail="User not found")
        return user
    except jwt.ExpiredSignatureError:
        raise HTTPException(status_code=401, detail="Token expired")
    except jwt.InvalidTokenError:
        raise HTTPException(status_code=401, detail="Invalid token")


def set_auth_cookie(response: Response, token: str):
    response.set_cookie(
        key="access_token",
        value=token,
        httponly=True,
        secure=False,
        samesite="lax",
        max_age=ACCESS_TOKEN_MINUTES * 60,
        path="/",
    )


async def require_project_access(project_id: str, user: dict) -> dict:
    project = await db.projects.find_one({"id": project_id}, {"_id": 0})
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")
    if user["id"] not in project["admin_ids"] and user["id"] not in project["member_ids"]:
        raise HTTPException(status_code=403, detail="No access to this project")
    return project


async def require_project_admin(project_id: str, user: dict) -> dict:
    project = await db.projects.find_one({"id": project_id}, {"_id": 0})
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")
    if user["id"] not in project["admin_ids"]:
        raise HTTPException(status_code=403, detail="Admin access required")
    return project


# -------- Auth routes --------
@api_router.post("/auth/register", response_model=AuthOut)
async def register(payload: RegisterIn, response: Response):
    email = payload.email.lower()
    existing = await db.users.find_one({"email": email})
    if existing:
        raise HTTPException(status_code=400, detail="Email already registered")
    user_doc = {
        "id": str(uuid.uuid4()),
        "name": payload.name.strip(),
        "email": email,
        "password_hash": hash_password(payload.password),
        "role": "member",
        "created_at": datetime.now(timezone.utc).isoformat(),
    }
    await db.users.insert_one(user_doc)
    token = create_access_token(user_doc["id"], email)
    set_auth_cookie(response, token)
    return {"user": user_to_public(user_doc), "token": token}


@api_router.post("/auth/login", response_model=AuthOut)
async def login(payload: LoginIn, response: Response):
    email = payload.email.lower()
    user = await db.users.find_one({"email": email}, {"_id": 0})
    if not user or not verify_password(payload.password, user["password_hash"]):
        raise HTTPException(status_code=401, detail="Invalid email or password")
    token = create_access_token(user["id"], email)
    set_auth_cookie(response, token)
    return {"user": user_to_public(user), "token": token}


@api_router.post("/auth/logout")
async def logout(response: Response):
    response.delete_cookie("access_token", path="/")
    return {"ok": True}


@api_router.get("/auth/me", response_model=UserPublic)
async def me(user: dict = Depends(get_current_user)):
    return user_to_public(user)


# -------- Users --------
@api_router.get("/users", response_model=List[UserPublic])
async def list_users(user: dict = Depends(get_current_user)):
    users = await db.users.find({}, {"_id": 0, "password_hash": 0}).to_list(1000)
    return [user_to_public(u) for u in users]


# -------- Projects --------
@api_router.get("/projects", response_model=List[Project])
async def list_projects(user: dict = Depends(get_current_user)):
    uid = user["id"]
    cursor = db.projects.find(
        {"$or": [{"admin_ids": uid}, {"member_ids": uid}]}, {"_id": 0}
    ).sort("created_at", -1)
    return await cursor.to_list(1000)


@api_router.post("/projects", response_model=Project)
async def create_project(payload: ProjectIn, user: dict = Depends(get_current_user)):
    proj = {
        "id": str(uuid.uuid4()),
        "name": payload.name.strip(),
        "description": (payload.description or "").strip(),
        "created_by": user["id"],
        "admin_ids": [user["id"]],
        "member_ids": [user["id"]],
        "created_at": datetime.now(timezone.utc).isoformat(),
    }
    await db.projects.insert_one(proj)
    proj.pop("_id", None)
    return proj


@api_router.get("/projects/{project_id}", response_model=Project)
async def get_project(project_id: str, user: dict = Depends(get_current_user)):
    return await require_project_access(project_id, user)


@api_router.delete("/projects/{project_id}")
async def delete_project(project_id: str, user: dict = Depends(get_current_user)):
    await require_project_admin(project_id, user)
    await db.projects.delete_one({"id": project_id})
    await db.tasks.delete_many({"project_id": project_id})
    return {"ok": True}


@api_router.post("/projects/{project_id}/members", response_model=Project)
async def add_member(project_id: str, payload: AddMemberIn, user: dict = Depends(get_current_user)):
    project = await require_project_admin(project_id, user)
    member = await db.users.find_one({"email": payload.email.lower()}, {"_id": 0})
    if not member:
        raise HTTPException(status_code=404, detail="User with that email not found")
    member_id = member["id"]
    update = {}
    if member_id not in project["member_ids"]:
        update.setdefault("$addToSet", {})["member_ids"] = member_id
    if payload.role == "admin" and member_id not in project["admin_ids"]:
        update.setdefault("$addToSet", {})["admin_ids"] = member_id
    if update:
        await db.projects.update_one({"id": project_id}, update)
    return await db.projects.find_one({"id": project_id}, {"_id": 0})


@api_router.delete("/projects/{project_id}/members/{member_id}", response_model=Project)
async def remove_member(project_id: str, member_id: str, user: dict = Depends(get_current_user)):
    project = await require_project_admin(project_id, user)
    if member_id == project["created_by"]:
        raise HTTPException(status_code=400, detail="Cannot remove the project creator")
    await db.projects.update_one(
        {"id": project_id},
        {"$pull": {"member_ids": member_id, "admin_ids": member_id}},
    )
    # Unassign tasks owned by removed user in this project
    await db.tasks.update_many(
        {"project_id": project_id, "assignee_id": member_id},
        {"$set": {"assignee_id": None, "updated_at": datetime.now(timezone.utc).isoformat()}},
    )
    return await db.projects.find_one({"id": project_id}, {"_id": 0})


# -------- Tasks --------
@api_router.get("/projects/{project_id}/tasks", response_model=List[Task])
async def list_tasks(
    project_id: str,
    status: Optional[str] = None,
    priority: Optional[str] = None,
    assignee_id: Optional[str] = None,
    search: Optional[str] = None,
    user: dict = Depends(get_current_user),
):
    await require_project_access(project_id, user)
    query: dict = {"project_id": project_id}
    if status:
        query["status"] = status
    if priority:
        query["priority"] = priority
    if assignee_id:
        query["assignee_id"] = assignee_id
    if search:
        query["$or"] = [
            {"title": {"$regex": search, "$options": "i"}},
            {"description": {"$regex": search, "$options": "i"}},
        ]
    cursor = db.tasks.find(query, {"_id": 0}).sort("created_at", -1)
    return await cursor.to_list(2000)


@api_router.post("/projects/{project_id}/tasks", response_model=Task)
async def create_task(project_id: str, payload: TaskIn, user: dict = Depends(get_current_user)):
    project = await require_project_access(project_id, user)
    # Only admin can create/assign tasks
    if user["id"] not in project["admin_ids"]:
        raise HTTPException(status_code=403, detail="Only project admins can create tasks")
    if payload.assignee_id and payload.assignee_id not in project["member_ids"]:
        raise HTTPException(status_code=400, detail="Assignee must be a project member")
    if payload.priority not in {"low", "medium", "high"}:
        raise HTTPException(status_code=400, detail="Invalid priority")
    if payload.status not in {"todo", "in_progress", "done"}:
        raise HTTPException(status_code=400, detail="Invalid status")
    now = datetime.now(timezone.utc).isoformat()
    task = {
        "id": str(uuid.uuid4()),
        "project_id": project_id,
        "title": payload.title.strip(),
        "description": (payload.description or "").strip(),
        "due_date": payload.due_date or None,
        "priority": payload.priority,
        "assignee_id": payload.assignee_id,
        "status": payload.status,
        "created_by": user["id"],
        "created_at": now,
        "updated_at": now,
    }
    await db.tasks.insert_one(task)
    task.pop("_id", None)
    return task


@api_router.patch("/tasks/{task_id}", response_model=Task)
async def update_task(task_id: str, payload: TaskUpdate, user: dict = Depends(get_current_user)):
    task = await db.tasks.find_one({"id": task_id}, {"_id": 0})
    if not task:
        raise HTTPException(status_code=404, detail="Task not found")
    project = await require_project_access(task["project_id"], user)
    is_admin = user["id"] in project["admin_ids"]
    is_assignee = task["assignee_id"] == user["id"]

    updates: dict = {}
    if payload.status is not None:
        if payload.status not in {"todo", "in_progress", "done"}:
            raise HTTPException(status_code=400, detail="Invalid status")
        if not (is_admin or is_assignee):
            raise HTTPException(status_code=403, detail="Only admins or the assignee can update")
        updates["status"] = payload.status

    # Other fields - admin only
    admin_only_fields = ["title", "description", "due_date", "priority", "assignee_id"]
    if any(getattr(payload, f) is not None for f in admin_only_fields):
        if not is_admin:
            raise HTTPException(status_code=403, detail="Only admins can edit task details")
        if payload.title is not None:
            updates["title"] = payload.title.strip()
        if payload.description is not None:
            updates["description"] = payload.description.strip()
        if payload.due_date is not None:
            updates["due_date"] = payload.due_date or None
        if payload.priority is not None:
            if payload.priority not in {"low", "medium", "high"}:
                raise HTTPException(status_code=400, detail="Invalid priority")
            updates["priority"] = payload.priority
        if payload.assignee_id is not None:
            if payload.assignee_id and payload.assignee_id not in project["member_ids"]:
                raise HTTPException(status_code=400, detail="Assignee must be a project member")
            updates["assignee_id"] = payload.assignee_id or None

    if not updates:
        return task

    updates["updated_at"] = datetime.now(timezone.utc).isoformat()
    await db.tasks.update_one({"id": task_id}, {"$set": updates})
    return await db.tasks.find_one({"id": task_id}, {"_id": 0})


@api_router.delete("/tasks/{task_id}")
async def delete_task(task_id: str, user: dict = Depends(get_current_user)):
    task = await db.tasks.find_one({"id": task_id}, {"_id": 0})
    if not task:
        raise HTTPException(status_code=404, detail="Task not found")
    project = await require_project_admin(task["project_id"], user)  # noqa: F841
    await db.tasks.delete_one({"id": task_id})
    return {"ok": True}


# -------- Dashboard --------
@api_router.get("/dashboard")
async def dashboard(user: dict = Depends(get_current_user)):
    uid = user["id"]
    projects = await db.projects.find(
        {"$or": [{"admin_ids": uid}, {"member_ids": uid}]}, {"_id": 0}
    ).to_list(1000)
    project_ids = [p["id"] for p in projects]
    tasks = await db.tasks.find({"project_id": {"$in": project_ids}}, {"_id": 0}).to_list(5000)

    today = datetime.now(timezone.utc).date().isoformat()
    by_status = {"todo": 0, "in_progress": 0, "done": 0}
    per_user: dict = {}
    overdue = 0
    my_tasks = 0
    for t in tasks:
        by_status[t["status"]] = by_status.get(t["status"], 0) + 1
        aid = t.get("assignee_id") or "unassigned"
        per_user[aid] = per_user.get(aid, 0) + 1
        if t["status"] != "done" and t.get("due_date") and t["due_date"] < today:
            overdue += 1
        if t.get("assignee_id") == uid:
            my_tasks += 1

    users = await db.users.find({}, {"_id": 0, "password_hash": 0}).to_list(1000)
    user_map = {u["id"]: u["name"] for u in users}
    per_user_named = [
        {"user_id": k, "name": user_map.get(k, "Unassigned") if k != "unassigned" else "Unassigned", "count": v}
        for k, v in per_user.items()
    ]
    per_user_named.sort(key=lambda x: x["count"], reverse=True)

    return {
        "total_tasks": len(tasks),
        "by_status": by_status,
        "per_user": per_user_named,
        "overdue": overdue,
        "total_projects": len(projects),
        "my_tasks": my_tasks,
    }


# -------- Init --------
@app.on_event("startup")
async def startup_event():
    await db.users.create_index("email", unique=True)
    await db.projects.create_index("admin_ids")
    await db.projects.create_index("member_ids")
    await db.tasks.create_index("project_id")

    # Seed admin user
    admin_email = os.environ.get("ADMIN_EMAIL", "admin@taskflow.com").lower()
    admin_password = os.environ.get("ADMIN_PASSWORD", "admin123")
    existing = await db.users.find_one({"email": admin_email})
    if not existing:
        await db.users.insert_one({
            "id": str(uuid.uuid4()),
            "name": "Admin",
            "email": admin_email,
            "password_hash": hash_password(admin_password),
            "role": "admin",
            "created_at": datetime.now(timezone.utc).isoformat(),
        })
    elif not verify_password(admin_password, existing["password_hash"]):
        await db.users.update_one(
            {"email": admin_email},
            {"$set": {"password_hash": hash_password(admin_password)}},
        )


@app.on_event("shutdown")
async def shutdown_event():
    client.close()


app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=os.environ.get("CORS_ORIGINS", "*").split(","),
    allow_methods=["*"],
    allow_headers=["*"],
)

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)
