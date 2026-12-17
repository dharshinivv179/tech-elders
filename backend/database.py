import os
from dotenv import load_dotenv

load_dotenv()

client = None
db = None
users_collection = None
progress_collection = None

try:
    from pymongo import MongoClient
    mongo_url = os.getenv("MONGODB_URL")
    if mongo_url:
        client = MongoClient(mongo_url, serverSelectionTimeoutMS=1500)
        client.admin.command("ping")
        db = client[os.getenv("MONGODB_DATABASE", "tech_elders")]
        users_collection = db["users"]
        progress_collection = db["progress"]
except Exception:
    client = None
    db = None
    users_collection = None
    progress_collection = None

# Fallback storage makes the project easy to run before MongoDB is configured.
memory_users = {}
memory_progress = {}
