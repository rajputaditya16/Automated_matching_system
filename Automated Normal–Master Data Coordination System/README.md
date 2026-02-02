# Automated Normal–Master Data Coordination System

A Production-Ready, End-to-End Web Application to automate the coordination of Normal Data with Master Data, intelligently assigning Variant IDs and generating reconciled CSV reports.

## System Overview

This system is designed to handle the complex task of harmonizing two datasets:
1.  **Normal Dataset**: Raw data lacking standardized IDs.
2.  **Master Dataset**: The source of truth containing existing `variant_id`s.

The application automatically matches records between these datasets based on user-defined criteria.
- **Matched Records**: Inherit the existing `variant_id` from the Master dataset.
- **Unmatched Records**: Are assigned a newly generated, unique, collision-safe `variant_id`.

## Features

- **Full-Stack Architecture**: Python (FastAPI/Pandas) Backend + Modern HTML/JS Frontend.
- **Automated Workflow**: Upload -> Map -> Process -> Download.
- **Intelligent Matching**: Supports multi-column mapping and normalization (case-insensitive, trim).
- **Collision-Safe ID Generation**: Ensures all new IDs are unique and sequential (e.g., `AUTO-VAR-00001`).
- **Data Validation**: Automatic datatype detection and validation.
- **Professional UI**: Clean, responsive dashboard with progress tracking and statistics.
- **Localhost Ready**: One-click startup script.

## Project Structure

```
Automated Normal–Master Data Coordination System/
│
├── backend/
│   ├── main.py              # FastAPI Application & Endpoints
│   ├── matching_engine.py   # Core Logic for Matching & ID Generation
│   └── requirements.txt     # Python Dependencies
│
├── frontend/
│   ├── index.html           # Main Single Page Application
│   ├── css/
│   │   └── style.css        # Modern Design System
│   └── js/
│       └── app.js           # Frontend Logic & API Integration
│
├── run.sh                   # One-click Execution Script
└── README.md                # Documentation
```

## Setup & Execution

### Prerequisites
- Python 3.8+
- A modern web browser (Chrome, Firefox, Safari)

### Quick Start (Mac/Linux)

1.  Open your terminal.
2.  Navigate to the project directory.
3.  Run the automated startup script:

    ```bash
    sh run.sh
    ```

    *This script will automatically:*
    *   *Create a virtual environment (if missing)*
    *   *Install all dependencies*
    *   *Launch the Backend API (Port 8000)*
    *   *Launch the Frontend UI (Port 3000)*

4.  Open your browser to: **http://localhost:3000**

## Usage Guide

1.  **Upload**: Drag & drop your `Normal.csv` and `Master.csv` files.
2.  **Preview**: Verify the data and inferred column types in the preview table.
3.  **Map Columns**: Select which columns should be used for matching (e.g., Map `Name` in Normal to `Product Name` in Master). You can map multiple columns for higher precision.
4.  **Run Automation**: Click "Run". The system will process the data in the background.
5.  **Download**: Once complete, view the statistics and download the final CSV.

## Sample Input / Output

**Input (Normal):**
| Product Name | Category |
|--------------|----------|
| Widget A     | Tools    |
| Widget B     | Tools    |

**Input (Master):**
| Name     | variant_id      |
|----------|-----------------|
| Widget A | EXT-VAR-101     |

**Output (Result):**
| Product Name | Category | variant_id      |
|--------------|----------|-----------------|
| Widget A     | Tools    | EXT-VAR-101     | (Matched)
| Widget B     | Tools    | AUTO-VAR-000001 | (New Generated)

## Tech Stack
- **Backend**: FastAPI, Pandas, Uvicorn
- **Frontend**: HTML5, Vanilla CSS3, JavaScript (ES6+)
- **Analysis**: Pandas for high-performance Vectorized operations
