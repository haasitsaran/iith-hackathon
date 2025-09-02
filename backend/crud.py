from sqlalchemy.orm import Session
import random
import string
import json

# Correctly import SessionLocal from database.py
import database
import models
import schemas

def get_db():
    """Dependency to get a new database session for each request."""
    # This now correctly references the database module
    db = database.SessionLocal()
    try:
        yield db
    finally:
        db.close()

def generate_unique_account_id(db: Session) -> str:
    while True:
        account_id = ''.join(random.choices(string.digits, k=10))
        if not db.query(models.User).filter(models.User.account_id == account_id).first():
            return account_id

def get_user_by_identifier(db: Session, identifier: str):
    """Fetches a user by their username OR account_id."""
    return db.query(models.User).filter(
        (models.User.username == identifier) | (models.User.account_id == identifier)
    ).first()

def create_user(db: Session, user: schemas.UserCreate, ip_address: str):
    unique_account_id = generate_unique_account_id(db)
    
    db_user = models.User(
        account_id=unique_account_id,
        username=user.username,
        email=user.email,
        phone_number=user.phone_number,
        face_image_b64=user.face_image_b64,
        palm_image_b64=user.palm_image_b64,
        registration_ip=ip_address
    )
    db.add(db_user)
    db.commit()
    db.refresh(db_user)
    return db_user

def update_user_behavioral_profile(db: Session, user: models.User, profile_json: str):
    user.behavioral_profile = profile_json
    db.commit()
    db.refresh(user)
    return user

def update_user_login_history(db: Session, user: models.User, new_entry: dict):
    history = json.loads(user.login_history)
    history.append(new_entry)
    if len(history) > 5:
        history.pop(0)
    user.login_history = json.dumps(history)
    db.commit()
    db.refresh(user)
    return user

