from sqlalchemy import Column, Integer, String, Text
from database import Base

class User(Base):
    __tablename__ = "users"

    # --- Core Identity ---
    id = Column(Integer, primary_key=True, index=True)
    account_id = Column(String, unique=True, index=True)
    username = Column(String, unique=True, index=True)
    email = Column(String, unique=True, index=True)
    phone_number = Column(String) # New field for phone number

    # --- Biometrics (Stored as Base64 Text) ---
    # The hashed_password field is now completely removed.
    face_image_b64 = Column(Text) # To store the Base64 string of the face image
    palm_image_b64 = Column(Text) # To store the Base64 string of the palm image

    # --- Contextual & Behavioral Data ---
    registration_ip = Column(String)
    login_history = Column(Text, default='[]') # For the queue of last 5 logins
    behavioral_profile = Column(String, nullable=True) # For the keystroke fallback

