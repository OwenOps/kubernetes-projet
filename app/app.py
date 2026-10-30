import subprocess
import os
import socket
from flask import Flask, jsonify, render_template, request
import pandas as pd

app = Flask(__name__)

try:
    df = pd.read_csv("/app/data/ai_jobs_market_2025_2026_2.csv")
except Exception:
    df = pd.DataFrame()

@app.get("/health")
def health():
    return {"status": "ok"}, 200

@app.get("/api/stats")
def stats():
    subset = df.copy() if not df.empty else pd.DataFrame()
    country = request.args.get("country")
    category = request.args.get("category")

    if not subset.empty:
        if country and "country" in subset.columns:
            subset = subset[subset["country"] == country]
        if category and "job_category" in subset.columns:
            subset = subset[subset["job_category"] == category]

    if subset.empty:
        return jsonify({"jobs": 0, "avg_salary": 0, "avg_demand": 0, "remote_friendly_pct": 0})

    return jsonify({
        "jobs": int(len(subset)),
        "avg_salary": round(float(subset["annual_salary_usd"].mean()), 2) if "annual_salary_usd" in subset else 0,
        "avg_demand": round(float(subset["demand_score"].mean()), 2) if "demand_score" in subset else 0,
        "remote_friendly_pct": round(float(subset["is_remote_friendly"].mean() * 100), 2) if "is_remote_friendly" in subset else 0
    })

@app.get("/")
def index():
    jobs_list = df.to_dict(orient='records') if not df.empty else []
    
    categories = sorted(df['job_category'].dropna().unique().tolist()) if not df.empty and 'job_category' in df else []
    countries = sorted(df['country'].dropna().unique().tolist()) if not df.empty and 'country' in df else []

    stats_data = {
        "jobs": len(df) if not df.empty else 0,
        "avg_salary": round(float(df["annual_salary_usd"].mean()), 2) if not df.empty and "annual_salary_usd" in df else 0,
        "avg_demand": round(float(df["demand_score"].mean()), 2) if not df.empty and "demand_score" in df else 0,
        "remote_friendly_pct": round(float(df["is_remote_friendly"].mean() * 100), 2) if not df.empty and "is_remote_friendly" in df else 0
    }

    return render_template(
        "index.html",
        cluster=os.getenv("CLUSTER_NAME", "local"),
        pod=os.getenv("POD_NAME", socket.gethostname()),
        node=os.getenv("NODE_NAME", "local"),
        jobs=jobs_list,
        stats=stats_data,
        categories=categories,
        countries=countries
    )

@app.post("/api/crash-pod")
def crash_pod():
    try:
        cmd = "microk8s kubectl delete pod -n ai-jobs -l app=ai-jobs --first"
        result = subprocess.check_output(cmd, shell=True, stderr=subprocess.STDOUT).decode('utf-8')
        return jsonify({'status': 'success', 'output': result.strip()})
    except Exception as e:
        return jsonify({'status': 'error', 'message': str(e)}), 500

if __name__ == '__main__':
    app.run(host='0.0.0.0', port=8000)