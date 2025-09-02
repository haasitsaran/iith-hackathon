from pydantic import BaseModel
from typing import List, Optional

# --- Schema for the new passwordless registration process ---
class UserCreate(BaseModel):
    username: str
    email: str
    phone_number: str
    face_image_b64: str  # The captured face image, encoded as a Base64 string
    palm_image_b64: str  # The captured palm image, encoded as a Base64 string

# --- Schemas for the new multi-modal login process ---

# For Face or Palm login
class UserLoginRequest(BaseModel):
    identifier: str  # This can be the user's username OR their 10-digit account_id
    image_b64: str   # The captured face or palm image as a Base64 string
    login_type: str  # A string to specify the mode: "face" or "palm"

# For the Keystroke Fallback login
class KeystrokeLoginRequest(BaseModel):
    identifier: str
    typing_pattern: List[int]

# --- Standard Response and Token Schemas (largely unchanged) ---

# The data we send back to the client after a successful registration or login
class User(BaseModel):
    account_id: str
    username: str
    email: str

    class Config:
        from_attributes = True # Pydantic V2 syntax for ORM compatibility

class Token(BaseModel):
    access_token: str
    token_type: str

class TokenData(BaseModel):
    username: Optional[str] = None

