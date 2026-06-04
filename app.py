import os
import random
import sqlite3
import json
from datetime import datetime
from flask import Flask, jsonify, request, render_template

app = Flask(__name__, template_folder='templates', static_folder='static')

DB_PATH = 'history.db'

def get_db_connection():
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    return conn

def init_db():
    conn = get_db_connection()
    cursor = conn.cursor()
    cursor.execute('''
        CREATE TABLE IF NOT EXISTS rolls (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            timestamp TEXT NOT NULL,
            dice_count INTEGER NOT NULL,
            dice_sides INTEGER NOT NULL,
            roll_values TEXT NOT NULL,
            total INTEGER NOT NULL
        )
    ''')
    conn.commit()
    conn.close()

# Initialize DB on startup
init_db()

@app.route('/')
def index():
    return render_template('index.html')

@app.route('/api/roll', methods=['POST'])
def roll_dice():
    data = request.get_json() or {}
    count = int(data.get('count', 1))
    sides = int(data.get('sides', 6))
    
    # Validation
    if count < 1 or count > 10:
        return jsonify({'error': 'Dice count must be between 1 and 10'}), 400
    if sides not in [4, 6, 8, 10, 12, 20]:
        return jsonify({'error': 'Invalid dice sides. Must be 4, 6, 8, 10, 12, or 20'}), 400
        
    rolls = [random.randint(1, sides) for _ in range(count)]
    total = sum(rolls)
    timestamp = datetime.now().strftime('%Y-%m-%d %H:%M:%S')
    
    conn = get_db_connection()
    cursor = conn.cursor()
    cursor.execute(
        'INSERT INTO rolls (timestamp, dice_count, dice_sides, roll_values, total) VALUES (?, ?, ?, ?, ?)',
        (timestamp, count, sides, json.dumps(rolls), total)
    )
    conn.commit()
    conn.close()
    
    return jsonify({
        'rolls': rolls,
        'total': total,
        'timestamp': timestamp,
        'count': count,
        'sides': sides
    })

@app.route('/api/history', methods=['GET'])
def get_history():
    limit = request.args.get('limit', 20, type=int)
    conn = get_db_connection()
    cursor = conn.cursor()
    cursor.execute('SELECT * FROM rolls ORDER BY id DESC LIMIT ?', (limit,))
    rows = cursor.fetchall()
    conn.close()
    
    history = []
    for row in rows:
        history.append({
            'id': row['id'],
            'timestamp': row['timestamp'],
            'count': row['dice_count'],
            'sides': row['dice_sides'],
            'rolls': json.loads(row['roll_values']),
            'total': row['total']
        })
        
    return jsonify(history)

@app.route('/api/history', methods=['DELETE'])
def clear_history():
    conn = get_db_connection()
    cursor = conn.cursor()
    cursor.execute('DELETE FROM rolls')
    conn.commit()
    conn.close()
    return jsonify({'message': 'History cleared successfully'})

@app.route('/api/stats', methods=['GET'])
def get_stats():
    conn = get_db_connection()
    cursor = conn.cursor()
    
    # General aggregates
    cursor.execute('SELECT COUNT(*) as count, SUM(total) as sum_total, MIN(total) as min_total, MAX(total) as max_total FROM rolls')
    aggregates = cursor.fetchone()
    
    # Calculate distribution
    # Let's count how many times each face was rolled (individually)
    cursor.execute('SELECT roll_values FROM rolls')
    rows = cursor.fetchall()
    conn.close()
    
    total_rolls_count = aggregates['count'] if aggregates['count'] else 0
    min_total = aggregates['min_total'] if aggregates['min_total'] is not None else 0
    max_total = aggregates['max_total'] if aggregates['max_total'] is not None else 0
    sum_total = aggregates['sum_total'] if aggregates['sum_total'] is not None else 0
    avg_total = round(sum_total / total_rolls_count, 2) if total_rolls_count > 0 else 0
    
    # Individual face values tally
    face_counts = {}
    total_individual_dice = 0
    for row in rows:
        vals = json.loads(row['roll_values'])
        for v in vals:
            face_counts[v] = face_counts.get(v, 0) + 1
            total_individual_dice += 1
            
    # Calculate percentage for each face value
    face_distribution = {}
    for face, count in face_counts.items():
        face_distribution[face] = {
            'count': count,
            'percentage': round((count / total_individual_dice) * 100, 1) if total_individual_dice > 0 else 0
        }
        
    return jsonify({
        'total_rolls': total_rolls_count,
        'sum_total': sum_total,
        'min_total': min_total,
        'max_total': max_total,
        'avg_total': avg_total,
        'face_distribution': face_distribution
    })

if __name__ == '__main__':
    # Ensure templates and static directories exist
    os.makedirs('templates', exist_ok=True)
    os.makedirs('static', exist_ok=True)
    app.run(debug=True, port=5001)
