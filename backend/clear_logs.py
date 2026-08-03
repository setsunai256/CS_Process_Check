import sqlite3
DB_PATH = 'data/processcheck.sqlite3'

conn = sqlite3.connect(DB_PATH)
cursor = conn.cursor()
cursor.execute('DELETE FROM step_logs')
conn.commit()
print('Очищено step_logs')
conn.close()
