from flask import Flask, jsonify, render_template, request
import pandas as pd
import os
import socket

app = Flask(__name__)

df = pd.read_csv("/app/data/ai_jobs_market_2025_2026_2.csv")

@app.get("/health")
def health():
    return {"status": "ok"}, 200

@app.get("/api/stats")
def stats():
    return jsonify({
        "jobs": int(len(df)),
        "avg_salary": round(float(df["annual_salary_usd"].mean()), 2),
        "avg_demand": round(float(df["demand_score"].mean()), 2),
        "remote_friendly_pct": round(float(df["is_remote_friendly"].mean() * 100), 2)
    })

@app.get("/")
def index():
    return render_template(
        "index.html",
        cluster=os.getenv("CLUSTER_NAME", "local"),
        pod=os.getenv("POD_NAME", socket.gethostname()),
        node=os.getenv("NODE_NAME", "local")
    )
