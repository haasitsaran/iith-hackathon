import pandas as pd
from sklearn.ensemble import RandomForestClassifier
import joblib
import numpy as np
import os

def generate_data():
    """Generates simulated transaction data."""
    np.random.seed(42)
    n_samples = 2000
    
    # Feature 1: Transaction Amount
    amount = np.random.lognormal(mean=3.5, sigma=1.5, size=n_samples).round(2)
    
    # Feature 2: Hour of the day (0-23)
    hour = np.random.randint(0, 24, size=n_samples)
    
    # Label: is_fraud (1 for fraud, 0 for legitimate)
    # Rule: High probability of fraud for large amounts AND late hours (0-5 AM)
    is_fraud = []
    for i in range(n_samples):
        # High-risk transactions
        if amount[i] > 1000 and (hour[i] <= 5 or hour[i] >= 22):
            # 80% chance of being fraud
            is_fraud.append(np.random.choice([0, 1], p=[0.2, 0.8]))
        # Low-risk transactions
        else:
            # Only a 2% chance of being fraud
            is_fraud.append(np.random.choice([0, 1], p=[0.98, 0.02]))
            
    df = pd.DataFrame({
        'amount': amount,
        'hour': hour,
        'is_fraud': is_fraud
    })
    
    return df

def train_model():
    """Trains a RandomForestClassifier and saves it."""
    print("Generating simulated transaction data...")
    df = generate_data()
    
    X = df[['amount', 'hour']]
    y = df['is_fraud']
    
    print("Training transaction fraud detection model...")
    model = RandomForestClassifier(n_estimators=100, random_state=42)
    model.fit(X, y)
    
    # Save the trained model to a file
    # This path is now relative to the script's location, which is more robust.
    script_dir = os.path.dirname(__file__)
    model_path = os.path.join(script_dir, 'transaction_fraud_model.joblib')
    joblib.dump(model, model_path)
    
    print(f"Model trained and saved to {model_path}")
    print("Sample data distribution:")
    print(df['is_fraud'].value_counts())

if __name__ == "__main__":
    train_model()

