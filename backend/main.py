from datetime import datetime, timedelta, timezone
from hashlib import pbkdf2_hmac
from hmac import compare_digest, new as hmac_new
import base64
import json
import os
import secrets

from fastapi import FastAPI, HTTPException, Header
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, EmailStr, Field

from database import users_collection, progress_collection, memory_users, memory_progress

app = FastAPI(title="Tech Elders API", version="1.0.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "http://127.0.0.1:5173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

LESSONS = [
    {"id": "phone-basics", "title": "Getting to Know Your Smartphone", "category": "Phone Basics",
     "level": "Beginner", "duration": "10 min", "description": "Learn the home screen, apps, volume and basic settings.",
     "steps": ["Find the home screen and app icons.", "Use the volume buttons to adjust sound.", "Open Settings to change text size and brightness.", "Return to the home screen using the navigation controls."]},
    {"id": "video-calls", "title": "Making a Video Call", "category": "Communication",
     "level": "Beginner", "duration": "8 min", "description": "Connect with family and friends through a video call.",
     "steps": ["Open your trusted video-calling app.", "Choose a contact you know.", "Tap the video-call symbol.", "Speak clearly and end the call when finished."]},
    {"id": "whatsapp-messages", "title": "Sending Messages and Photos", "category": "Communication",
     "level": "Beginner", "duration": "8 min", "description": "Send a text message and share a photo safely.",
     "steps": ["Open a messaging app.", "Select a known contact.", "Type a short message and review it.", "Attach a photo only when you are comfortable sharing it."]},
    {"id": "online-safety", "title": "Staying Safe Online", "category": "Online Safety",
     "level": "Beginner", "duration": "12 min", "description": "Recognise suspicious messages and protect personal information.",
     "steps": ["Pause before opening unexpected links.", "Never share passwords or one-time codes.", "Verify unusual requests using a trusted phone number.", "Ask a trusted person for help if something feels suspicious."]},
    {"id": "internet-search", "title": "Searching the Internet", "category": "Internet",
     "level": "Beginner", "duration": "7 min", "description": "Find useful information using a search engine.",
     "steps": ["Open a browser.", "Tap the search bar.", "Type a few clear words about what you need.", "Check the source before trusting important information."]},
    {"id": "digital-payments", "title": "Understanding Digital Payments", "category": "Everyday Digital Skills",
     "level": "Beginner", "duration": "10 min", "description": "Learn general safety habits for digital payment apps.",
     "steps": ["Use only official payment apps.", "Check the recipient and amount carefully.", "Never share your PIN or one-time code.", "If unsure, stop and ask your bank or a trusted person through official contact details."]},
]

class RegisterBody(BaseModel):
    name: str = Field(min_length=2, max_length=80)
    email: EmailStr
    password: str = Field(min_length=8, max_length=100)

class LoginBody(BaseModel):
    email: EmailStr
    password: str

class ProgressBody(BaseModel):
    lesson_id: str
    completed: bool = True

def _hash_password(password: str, salt: bytes | None = None):
    salt = salt or secrets.token_bytes(16)
    digest = pbkdf2_hmac("sha256", password.encode(), salt, 180000)
    return base64.b64encode(salt).decode() + "$" + base64.b64encode(digest).decode()

def _check_password(password: str, stored: str):
    try:
        salt_b64, digest_b64 = stored.split("$", 1)
        salt = base64.b64decode(salt_b64)
        expected = base64.b64decode(digest_b64)
        actual = pbkdf2_hmac("sha256", password.encode(), salt, 180000)
        return compare_digest(actual, expected)
    except Exception:
        return False

def _b64(data: bytes):
    return base64.urlsafe_b64encode(data).rstrip(b"=").decode()

def _make_token(email: str):
    secret = os.getenv("APP_SECRET", "change-this-development-secret")
    payload = {"sub": email, "exp": int((datetime.now(timezone.utc) + timedelta(days=7)).timestamp())}
    body = _b64(json.dumps(payload).encode())
    signature = _b64(hmac_new(secret.encode(), body.encode(), "sha256").digest())
    return body + "." + signature

def _read_token(token: str):
    try:
        body, signature = token.split(".", 1)
        secret = os.getenv("APP_SECRET", "change-this-development-secret")
        expected = _b64(hmac_new(secret.encode(), body.encode(), "sha256").digest())
        if not compare_digest(signature, expected):
            raise ValueError()
        payload = json.loads(base64.urlsafe_b64decode(body + "=" * (-len(body) % 4)))
        if payload["exp"] < int(datetime.now(timezone.utc).timestamp()):
            raise ValueError()
        return payload["sub"]
    except Exception:
        raise HTTPException(status_code=401, detail="Please sign in again.")

def current_email(authorization: str | None):
    if not authorization or not authorization.startswith("Bearer "):
        raise HTTPException(status_code=401, detail="Please sign in to save your progress.")
    return _read_token(authorization[7:])

def get_user(email):
    if users_collection is not None:
        return users_collection.find_one({"email": email})
    return memory_users.get(email)

def save_user(user):
    if users_collection is not None:
        users_collection.insert_one(user)
    else:
        memory_users[user["email"]] = user

def get_completed(email):
    if progress_collection is not None:
        doc = progress_collection.find_one({"email": email}) or {}
        return doc.get("completed", [])
    return memory_progress.get(email, [])

def save_completed(email, completed):
    if progress_collection is not None:
        progress_collection.update_one({"email": email}, {"$set": {"completed": completed}}, upsert=True)
    else:
        memory_progress[email] = completed

@app.get("/")
def home():
    return {"message": "Welcome to the Tech Elders API"}

@app.get("/api/lessons")
def lessons():
    return LESSONS

@app.post("/api/auth/register")
def register(body: RegisterBody):
    email = body.email.lower()
    if get_user(email):
        raise HTTPException(status_code=409, detail="An account with this email already exists.")
    user = {"name": body.name.strip(), "email": email, "password_hash": _hash_password(body.password)}
    save_user(user)
    return {"token": _make_token(email), "name": user["name"], "email": email}

@app.post("/api/auth/login")
def login(body: LoginBody):
    email = body.email.lower()
    user = get_user(email)
    if not user or not _check_password(body.password, user["password_hash"]):
        raise HTTPException(status_code=401, detail="Email or password is incorrect.")
    return {"token": _make_token(email), "name": user["name"], "email": email}

@app.get("/api/progress")
def progress(authorization: str | None = Header(default=None)):
    email = current_email(authorization)
    completed = get_completed(email)
    return {"completed": completed, "total": len(LESSONS), "percentage": round(len(completed) / len(LESSONS) * 100)}

@app.post("/api/progress")
def update_progress(body: ProgressBody, authorization: str | None = Header(default=None)):
    email = current_email(authorization)
    if body.lesson_id not in [lesson["id"] for lesson in LESSONS]:
        raise HTTPException(status_code=404, detail="Lesson not found.")
    completed = get_completed(email)
    if body.completed and body.lesson_id not in completed:
        completed.append(body.lesson_id)
    elif not body.completed and body.lesson_id in completed:
        completed.remove(body.lesson_id)
    save_completed(email, completed)
    return {"completed": completed, "total": len(LESSONS), "percentage": round(len(completed) / len(LESSONS) * 100)}
