# PolyRoll 3D - Premium Dice Rolling & Analytics Simulator

PolyRoll 3D is a beautiful, interactive, and analytics-driven dice rolling simulator. The application utilizes a **Python (Flask)** backend with a **SQLite** database to manage history, and a responsive **HTML/CSS/JS** glassmorphic dashboard representing real 3D dice physics through hardware-accelerated CSS animations.

---

## 🌟 Key Features

*   **Interactive 3D CSS Rolling Arena:** Roll up to 10 dice simultaneously with full 3D spinning physics animations. D6 dice render as fully rotatable 3D cubes. Other polyhedrals (D4, D8, D10, D12, D20) render as elegant flat-3D vector models.
*   **Multi-Dice & Type Configurations:** Supports D4, D6, D8, D10, D12, and D20 dice shapes. Select quantity from 1 to 10.
*   **Real-time Analytics Dashboard:** Computes cumulative stats (Total rolls, sum total, average, minimum, and maximum rolls) alongside a dynamic horizontal histogram representing face value frequency.
*   **SQLite-Backed Session Memory:** All roll results, timestamps, and dice configs are persisted to a lightweight local SQLite database on the Flask server.
*   **Premium Glassmorphic Theme Engine:** Fluid responsive layout styled with deep dark themes, neon glow outlines, and four distinct visual presets (Cyber Blue, Hot Pink, Toxic Green, Sunset Glow).
*   **Keyboard Support:** Roll dice instantly using the `Space` bar.

---

## 📂 Project Structure

```text
├── app.py                # Flask Python Backend & SQLite Database Layer
├── requirements.txt      # Python Dependencies (Flask)
├── history.db            # SQLite database (auto-generated on startup)
├── static/
│   ├── app.js            # Frontend logic (Animation controllers, API sync)
│   └── style.css         # Glassmorphism design tokens & 3D CSS transforms
└── templates/
    └── index.html        # Main dashboard structure & SVG templates
```

---

## ⚙️ Requirements & Installation

1. **Python 3.8+** must be installed on your system.
2. Clone or place this repository into your workspace directory.
3. Open a terminal in the project directory and install the requirements:
   ```bash
   pip install -r requirements.txt
   ```

---

## 🚀 How to Run

Start the Flask application using Python:

```bash
python app.py
```

The application will start locally. Open your browser and navigate to:
👉 **[http://127.0.0.1:5000](http://127.0.0.1:5000)**

---

## 📡 REST API Reference

The backend provides a clean REST API interface to manage operations:

### 1. Roll Dice
*   **Endpoint:** `POST /api/roll`
*   **Payload:**
    ```json
    { "count": 2, "sides": 6 }
    ```
*   **Response:**
    ```json
    {
      "rolls": [3, 5],
      "total": 8,
      "timestamp": "2026-06-04 12:45:00",
      "count": 2,
      "sides": 6
    }
    ```

### 2. View History
*   **Endpoint:** `GET /api/history`
*   **Parameters:** `limit` (default: 20)
*   **Response:**
    ```json
    [
      {
        "id": 1,
        "timestamp": "2026-06-04 12:45:00",
        "count": 2,
        "sides": 6,
        "rolls": [3, 5],
        "total": 8
      }
    ]
    ```

### 3. Clear History
*   **Endpoint:** `DELETE /api/history`
*   **Response:**
    ```json
    { "message": "History cleared successfully" }
    ```

### 4. Fetch Analytical Stats
*   **Endpoint:** `GET /api/stats`
*   **Response:**
    ```json
    {
      "total_rolls": 1,
      "sum_total": 8,
      "min_total": 8,
      "max_total": 8,
      "avg_total": 8.0,
      "face_distribution": {
        "3": { "count": 1, "percentage": 50.0 },
        "5": { "count": 1, "percentage": 50.0 }
      }
    }
    ```
