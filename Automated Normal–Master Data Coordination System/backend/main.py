from fastapi import FastAPI, UploadFile, File, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse
import pandas as pd
import shutil
import os
from typing import List, Dict
import json

app = FastAPI(title="Automated Data Coordination System")

# CORS setup
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # For localhost development
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Global state (for simplicity in this local tool)
# In production, use a database or session-based storage
STATE = {
    "normal_df": None,
    "master_df": None,
    "result_df": None,
    "normal_filename": None,
    "master_filename": None
}

UPLOAD_DIR = "temp_uploads"
os.makedirs(UPLOAD_DIR, exist_ok=True)

@app.get("/")
def read_root():
    return {"message": "System is running"}

@app.post("/upload-normal")
async def upload_normal(file: UploadFile = File(...)):
    file_location = os.path.join(UPLOAD_DIR, f"normal_{file.filename}")
    with open(file_location, "wb+") as file_object:
        shutil.copyfileobj(file.file, file_object)
    
    try:
        if file.filename.lower().endswith('.csv'):
            df = pd.read_csv(file_location)
        elif file.filename.lower().endswith(('.xlsx', '.xls')):
            df = pd.read_excel(file_location)
        else:
            raise HTTPException(status_code=400, detail="Unsupported file format. Please upload .csv, .xlsx, or .xls")
        # Store essential info
        STATE["normal_df"] = df
        STATE["normal_filename"] = file.filename
        
        # Convert NaN to None for JSON compatibility
        preview = df.head(50).where(pd.notnull(df), None).to_dict(orient='records')
        columns = df.columns.tolist()
        dtypes = {k: str(v) for k, v in df.dtypes.items()}
        
        return {
            "filename": file.filename,
            "columns": columns,
            "row_count": len(df),
            "preview": preview,
            "dtypes": dtypes
        }
    except Exception as e:
        raise HTTPException(status_code=400, detail=f"Error reading CSV: {str(e)}")

@app.post("/upload-master")
async def upload_master(file: UploadFile = File(...)):
    file_location = os.path.join(UPLOAD_DIR, f"master_{file.filename}")
    with open(file_location, "wb+") as file_object:
        shutil.copyfileobj(file.file, file_object)
    
    try:
        if file.filename.lower().endswith('.csv'):
            df = pd.read_csv(file_location)
        elif file.filename.lower().endswith(('.xlsx', '.xls')):
            df = pd.read_excel(file_location)
        else:
            raise HTTPException(status_code=400, detail="Unsupported file format. Please upload .csv, .xlsx, or .xls")
        STATE["master_df"] = df
        STATE["master_filename"] = file.filename
        
        preview = df.head(50).where(pd.notnull(df), None).to_dict(orient='records')
        columns = df.columns.tolist()
        dtypes = {k: str(v) for k, v in df.dtypes.items()}
        
        return {
            "filename": file.filename,
            "columns": columns,
            "row_count": len(df),
            "preview": preview,
            "dtypes": dtypes
        }
    except Exception as e:
        raise HTTPException(status_code=400, detail=f"Error reading CSV: {str(e)}")

@app.post("/map-columns")
async def map_columns(mapping: Dict[str, str]):
    # Allow user to validat mapping or store it
    # For this stateless/simple flows, we might just accept mapping in run-automation
    # But to follow API design:
    return {"message": "Mapping received check valid", "mapping": mapping}

@app.post("/run-automation")
async def run_automation(mapping: Dict[str, str]):
    if STATE["normal_df"] is None or STATE["master_df"] is None:
        raise HTTPException(status_code=400, detail="Datasets not uploaded")
    
    from matching_engine import MatchingEngine
    engine = MatchingEngine()
    
    try:
        result_df, stats = engine.run_matching(STATE["normal_df"], STATE["master_df"], mapping)
        
        STATE["result_df"] = result_df
        STATE["last_stats"] = stats
        
        # Save to file for download
        output_filename = f"result_{STATE['normal_filename']}"
        output_path = os.path.join(UPLOAD_DIR, output_filename)
        result_df.to_csv(output_path, index=False)
        STATE["output_path"] = output_path
        
        return {
            "status": "success",
            "message": "Automation completed successfully",
            "stats": stats
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.get("/download-result")
def download_result():
    if not STATE.get("output_path") or not os.path.exists(STATE["output_path"]):
        raise HTTPException(status_code=404, detail="Result file not found")
    
    return FileResponse(
        path=STATE["output_path"],
        filename=os.path.basename(STATE["output_path"]),
        media_type='text/csv'
    )

@app.get("/stats")
def get_stats():
    return STATE.get("last_stats", {})


