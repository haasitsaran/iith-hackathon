import uvicorn
import os
import json
import numpy as np
from datetime import datetime, timezone
from fastapi import Depends, FastAPI, HTTPException, status, Request
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy.orm import Session
import google.generativeai as genai
from dotenv import load_dotenv

# Import all your local modules
import crud
import models
import schemas
import security
import database

# --- Gemini API Configuration ---
# This loads your GOOGLE_API_KEY from the .env file in your backend folder
load_dotenv()
try:
    # Make sure to set your GOOGLE_API_KEY in a .env file
    api_key = os.getenv("GOOGLE_API_KEY")
    if not api_key:
        raise ValueError("GOOGLE_API_KEY not found in .env file")
    genai.configure(api_key=api_key)
except Exception as e:
    print(f"FATAL ERROR: Could not configure Gemini API: {e}")
    # Exit if the API key is not configured, as the app cannot function.
    exit()


# Create all database tables based on your models.py definition
# This line correctly binds the engine from your database.py file
models.Base.metadata.create_all(bind=database.engine)

app = FastAPI()

# --- CORS Configuration ---
origins = ["http://localhost:3000", "http://localhost:5173"]
app.add_middleware(
    CORSMiddleware,
    allow_origins=origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# --- Gemini API Helper Function with Enhanced Security Prompt ---
async def compare_images_with_gemini(image1_b64: str, image2_b64: str, object_type: str) -> bool:
    """Compares two Base64 images using Gemini and returns True if they match."""
    try:
        model = genai.GenerativeModel('gemini-1.5-flash')
        
        # This stricter prompt forces the model to first check the object type
        # before attempting a comparison, preventing spoofing (e.g., face for palm).
        prompt = f"""
        Your task is to perform a strict biometric comparison of two images. Follow these steps precisely:
        1. First, verify that BOTH images clearly show a human {object_type}. If either image does not clearly show a {object_type}, you must answer 'No'.
        2. Second, ONLY if both images show a {object_type}, determine if they belong to the same person.
        
        Provide your final answer as a single word: 'Yes' or 'No'.
        """
        
        image_parts = [
            {"mime_type": "image/jpeg", "data": image1_b64},
            {"mime_type": "image/jpeg", "data": image2_b64},
        ]
        
        response = await model.generate_content_async([prompt] + image_parts)
        
        result_text = response.text.strip().lower()
        print(f"Gemini API raw response for '{object_type}' match: '{result_text}'") # For debugging
        
        # Only a definitive "yes" will pass the check.
        return result_text == "yes"

    except Exception as e:
        print(f"An error occurred while calling the Gemini API: {e}")
        return False

# --- API Endpoints ---

@app.post("/register", response_model=schemas.User)
def register(user: schemas.UserCreate, request: Request, db: Session = Depends(crud.get_db)):
    """Handles passwordless, biometric user registration."""
    if crud.get_user_by_identifier(db, user.username):
        raise HTTPException(status_code=400, detail="Username already registered")
    if db.query(models.User).filter(models.User.email == user.email).first():
        raise HTTPException(status_code=400, detail="Email already registered")

    ip_address = request.client.host
    return crud.create_user(db=db, user=user, ip_address=ip_address)

@app.post("/login", response_model=schemas.Token)
async def login(login_data: schemas.UserLoginRequest, request: Request, db: Session = Depends(crud.get_db)):
    """Handles Face ID or Palm Scan login by calling the Gemini API."""
    user = crud.get_user_by_identifier(db, identifier=login_data.identifier)
    if not user:
        raise HTTPException(status_code=404, detail="User not found. Please check your username or Account ID.")

    stored_image_b64 = ""
    if login_data.login_type == "face":
        stored_image_b64 = user.face_image_b64
    elif login_data.login_type == "palm":
        stored_image_b64 = user.palm_image_b64
    else:
        raise HTTPException(status_code=400, detail="Invalid login type specified.")

    is_match = await compare_images_with_gemini(
        image1_b64=stored_image_b64,
        image2_b64=login_data.image_b64,
        object_type=login_data.login_type
    )

    if not is_match:
        raise HTTPException(status_code=401, detail=f"Authentication failed: {login_data.login_type.capitalize()} does not match.")
    
    access_token = security.create_access_token(data={"sub": user.username})
    return {"access_token": access_token, "token_type": "bearer"}

@app.post("/login/keystroke", response_model=schemas.Token)
def keystroke_login(data: schemas.KeystrokeLoginRequest, db: Session = Depends(crud.get_db)):
    """Handles the fallback login using keystroke dynamics."""
    user = crud.get_user_by_identifier(db, identifier=data.identifier)
    if not user:
        raise HTTPException(status_code=404, detail="User not found.")
    
    if not data.typing_pattern:
        raise HTTPException(status_code=400, detail="No typing pattern provided.")

    if not user.behavioral_profile:
        profile = {"avg": np.mean(data.typing_pattern), "std": np.std(data.typing_pattern)}
        crud.update_user_behavioral_profile(db, user, json.dumps(profile))
        raise HTTPException(status_code=201, detail="Keystroke profile enrolled. Please type the sentence again to log in.")
    else:
        stored_profile = json.loads(user.behavioral_profile)
        current_avg = np.mean(data.typing_pattern)
        
        stored_avg = stored_profile.get("avg", 0)
        avg_diff = abs(current_avg - stored_avg) / stored_avg if stored_avg else float('inf')

        if avg_diff < 0.40:
            access_token = security.create_access_token(data={"sub": user.username})
            return {"access_token": access_token, "token_type": "bearer"}
        else:
            raise HTTPException(status_code=401, detail="Authentication failed. Keystroke pattern did not match.")

# This is a placeholder for a protected endpoint.
# You can build this out later to fetch user-specific data for the dashboard.
@app.get("/users/me", response_model=schemas.User)
def read_users_me(current_user: schemas.User = Depends(security.get_current_user)):
    return current_user

if __name__ == "__main__":
    uvicorn.run(app, host="127.0.0.1", port=8000)

