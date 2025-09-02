import pandas as pd
from sklearn.ensemble import RandomForestClassifier
import joblib
import numpy as np
import os

def generate_data():
    """Generates simulated registration data with two features."""
    np.random.seed(42)
    n_samples = 1000
    
    # Feature 1: Time to complete registration in seconds
    time_to_complete = np.random.uniform(5, 120, n_samples)
    
    # Feature 2: Whether the email domain is common (1) or not (0)
    is_common_domain = np.random.choice([0, 1], size=n_samples, p=[0.3, 0.7])
    
    # Label: is_fraud (1 for fraud, 0 for legitimate)
    # Rule: High probability of fraud for very fast completion times
    is_fraud = []
    for i in range(n_samples):
        if time_to_complete[i] < 7:
            # 90% chance of being fraud if completion is super fast
            is_fraud.append(np.random.choice([0, 1], p=[0.1, 0.9]))
        else:
            # Only a 2% chance of being fraud otherwise
            is_fraud.append(np.random.choice([0, 1], p=[0.98, 0.02]))
            
    df = pd.DataFrame({
        'time_to_complete_sec': time_to_complete,
        'is_common_domain': is_common_domain,
        'is_fraud': is_fraud
    })
    
    return df

def train_model():
    """Trains a RandomForestClassifier on two features and saves it."""
    print("Generating new simulated registration data...")
    df = generate_data()
    
    X = df[['time_to_complete_sec', 'is_common_domain']]
    y = df['is_fraud']
    
    print("Retraining registration fraud detection model...")
    model = RandomForestClassifier(n_estimators=100, random_state=42)
    model.fit(X, y)
    
    # Get the directory of the current script
    script_dir = os.path.dirname(__file__)
    # Define the path to save the model, relative to the script's location
    model_path = os.path.join(script_dir, 'fraud_model.joblib')
    joblib.dump(model, model_path)
    
    print(f"Model retrained and saved to {model_path}")

if __name__ == "__main__":
    train_model()
