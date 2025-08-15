# app.py: Este es el archivo principal de tu aplicación Flask.

from flask import Flask, render_template, request, jsonify, g
import mysql.connector
import os

app = Flask(__name__)

# Configuración de la base de datos, con los datos de la imagen que proporcionaste.
DB_CONFIG = {
    'user': 'root',
    'password': '123456',
    'host': '127.0.0.1',
    'database': 'inventario_caficauca_completo'
}

# Configuración de las carpetas para subir archivos, asegurándose de que existan.
UPLOAD_FOLDER_IMAGES = 'static/uploads/images'
UPLOAD_FOLDER_PDFS = 'static/uploads/pdfs'
if not os.path.exists(UPLOAD_FOLDER_IMAGES):
    os.makedirs(UPLOAD_FOLDER_IMAGES)
if not os.path.exists(UPLOAD_FOLDER_PDFS):
    os.makedirs(UPLOAD_FOLDER_PDFS)

def get_db_connection():
    """Establece una conexión a la base de datos y la almacena en el contexto de la aplicación."""
    if 'db' not in g:
        try:
            g.db = mysql.connector.connect(**DB_CONFIG)
        except mysql.connector.Error as err:
            print(f"Error de conexión a la base de datos: {err}")
            raise
    return g.db

@app.teardown_appcontext
def close_db_connection(exception):
    """Cierra la conexión a la base de datos al finalizar la solicitud."""
    db = g.pop('db', None)
    if db is not None and db.is_connected():
        db.close()

# Rutas principales de la aplicación para renderizar las páginas HTML
@app.route('/')
def dashboard():
    return render_template('dashboard.html')

@app.route('/activos')
def activos():
    return render_template('activos.html')

@app.route('/responsables')
def responsables():
    return render_template('responsables.html')

@app.route('/ubicaciones')
def ubicaciones():
    return render_template('ubicaciones.html')

# Rutas de la API para la gestión de activos
@app.route('/api/activos', methods=['GET', 'POST', 'PUT', 'DELETE'])
def gestionar_activos():
    conn = None
    cursor = None
    try:
        conn = get_db_connection()
        cursor = conn.cursor(dictionary=True)

        if request.method == 'GET':
            search_term = request.args.get('search', '').strip()
            query = """
                SELECT a.*, r.nombre_completo AS responsable, u.nombre_ubicacion AS ubicacion
                FROM activos a
                LEFT JOIN responsables r ON a.id_responsable_fk = r.id_responsable
                LEFT JOIN ubicaciones u ON a.id_ubicacion_fk = u.id_ubicacion
            """
            if search_term:
                search_like = f"%{search_term}%"
                query += """
                    WHERE a.nombre_activo LIKE %s OR 
                          a.numero_placa LIKE %s OR 
                          a.numero_serie LIKE %s OR 
                          r.nombre_completo LIKE %s OR 
                          u.nombre_ubicacion LIKE %s
                """
                cursor.execute(query, (search_like, search_like, search_like, search_like, search_like))
            else:
                cursor.execute(query)
            activos_data = cursor.fetchall()
            return jsonify(activos_data), 200

        elif request.method == 'POST':
            data = request.form
            
            imagen_path = None
            if 'imagen' in request.files and request.files['imagen'].filename != '':
                imagen = request.files['imagen']
                imagen_path = os.path.join(UPLOAD_FOLDER_IMAGES, imagen.filename)
                imagen.save(imagen_path)
                imagen_path = imagen_path.replace('static/', '')
            
            factura_path = None
            if 'factura' in request.files and request.files['factura'].filename != '':
                factura = request.files['factura']
                factura_path = os.path.join(UPLOAD_FOLDER_PDFS, factura.filename)
                factura.save(factura_path)
                factura_path = factura_path.replace('static/', '')
            
            sql = """
                INSERT INTO activos (nombre_activo, numero_placa, numero_serie, estado, valor_adquisicion, id_responsable_fk, id_ubicacion_fk, imagen_path, factura_path, marca, modelo)
                VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s)
            """
            values = (
                data.get('nombre_activo'), 
                data.get('numero_placa'), 
                data.get('numero_serie'), 
                data.get('estado'), 
                data.get('valor_adquisicion'), 
                data.get('id_responsable_fk'), 
                data.get('id_ubicacion_fk'), 
                imagen_path, 
                factura_path, 
                data.get('marca'), 
                data.get('modelo')
            )
            cursor.execute(sql, values)
            conn.commit()
            return jsonify({"message": "Activo agregado con éxito", "id_activo": cursor.lastrowid}), 201

        elif request.method == 'PUT':
            data = request.form
            id_activo = data.get('id_activo')

            cursor.execute("SELECT imagen_path, factura_path FROM activos WHERE id_activo = %s", (id_activo,))
            current_paths = cursor.fetchone()
            imagen_path = current_paths['imagen_path']
            factura_path = current_paths['factura_path']
            
            if 'imagen' in request.files and request.files['imagen'].filename != '':
                imagen = request.files['imagen']
                imagen_path = os.path.join(UPLOAD_FOLDER_IMAGES, imagen.filename)
                imagen.save(imagen_path)
                imagen_path = imagen_path.replace('static/', '')
            
            if 'factura' in request.files and request.files['factura'].filename != '':
                factura = request.files['factura']
                factura_path = os.path.join(UPLOAD_FOLDER_PDFS, factura.filename)
                factura.save(factura_path)
                factura_path = factura_path.replace('static/', '')

            sql = """
                UPDATE activos SET nombre_activo=%s, numero_placa=%s, numero_serie=%s, estado=%s,
                valor_adquisicion=%s, id_responsable_fk=%s, id_ubicacion_fk=%s,
                imagen_path=%s, factura_path=%s, marca=%s, modelo=%s WHERE id_activo=%s
            """
            values = (
                data.get('nombre_activo'),
                data.get('numero_placa'),
                data.get('numero_serie'),
                data.get('estado'),
                data.get('valor_adquisicion'),
                data.get('id_responsable_fk'),
                data.get('id_ubicacion_fk'),
                imagen_path,
                factura_path,
                data.get('marca'),
                data.get('modelo'),
                id_activo
            )
            cursor.execute(sql, values)
            conn.commit()
            return jsonify({"message": "Activo actualizado con éxito"}), 200

        elif request.method == 'DELETE':
            data = request.get_json()
            cursor.execute("DELETE FROM activos WHERE id_activo = %s", (data['id_activo'],))
            conn.commit()
            return jsonify({"message": "Activo eliminado con éxito"}), 200

    except Exception as e:
        print(f"Error en gestionar_activos: {e}")
        return jsonify({"error": str(e)}), 500
    finally:
        if cursor:
            cursor.close()
        if conn and conn.is_connected():
            conn.close()

# Rutas de la API para la gestión de responsables
@app.route('/api/responsables', methods=['GET', 'POST', 'PUT', 'DELETE'])
def gestionar_responsables():
    conn = None
    cursor = None
    try:
        conn = get_db_connection()
        cursor = conn.cursor(dictionary=True)

        if request.method == 'GET':
            cursor.execute("SELECT * FROM responsables")
            responsables_data = cursor.fetchall()
            return jsonify(responsables_data), 200

        elif request.method == 'POST':
            data = request.get_json()
            sql = "INSERT INTO responsables (nombre_completo, cargo, departamento, contacto_email, contacto_telefono) VALUES (%s, %s, %s, %s, %s)"
            values = (data.get('nombre_completo'), data.get('cargo'), data.get('departamento'), data.get('contacto_email'), data.get('contacto_telefono'))
            cursor.execute(sql, values)
            conn.commit()
            return jsonify({"message": "Responsable agregado con éxito"}), 201
        
        elif request.method == 'PUT':
            data = request.get_json()
            sql = "UPDATE responsables SET nombre_completo=%s, cargo=%s, departamento=%s, contacto_email=%s, contacto_telefono=%s WHERE id_responsable=%s"
            values = (data.get('nombre_completo'), data.get('cargo'), data.get('departamento'), data.get('contacto_email'), data.get('contacto_telefono'), data.get('id_responsable'))
            cursor.execute(sql, values)
            conn.commit()
            return jsonify({"message": "Responsable actualizado con éxito"}), 200

        elif request.method == 'DELETE':
            data = request.get_json()
            cursor.execute("DELETE FROM responsables WHERE id_responsable = %s", (data['id_responsable'],))
            conn.commit()
            return jsonify({"message": "Responsable eliminado con éxito"}), 200

    except Exception as e:
        print(f"Error en gestionar_responsables: {e}")
        return jsonify({"error": str(e)}), 500
    finally:
        if cursor:
            cursor.close()
        if conn and conn.is_connected():
            conn.close()

# Rutas de la API para la gestión de ubicaciones
@app.route('/api/ubicaciones', methods=['GET', 'POST', 'PUT', 'DELETE'])
def gestionar_ubicaciones():
    conn = None
    cursor = None
    try:
        conn = get_db_connection()
        cursor = conn.cursor(dictionary=True)

        if request.method == 'GET':
            cursor.execute("SELECT * FROM ubicaciones")
            ubicaciones_data = cursor.fetchall()
            return jsonify(ubicaciones_data), 200

        elif request.method == 'POST':
            data = request.get_json()
            sql = "INSERT INTO ubicaciones (nombre_ubicacion, descripcion) VALUES (%s, %s)"
            values = (data.get('nombre_ubicacion'), data.get('descripcion'))
            cursor.execute(sql, values)
            conn.commit()
            return jsonify({"message": "Ubicación agregada con éxito"}), 201

        elif request.method == 'PUT':
            data = request.get_json()
            sql = "UPDATE ubicaciones SET nombre_ubicacion=%s, descripcion=%s WHERE id_ubicacion=%s"
            values = (data.get('nombre_ubicacion'), data.get('descripcion'), data.get('id_ubicacion'))
            cursor.execute(sql, values)
            conn.commit()
            return jsonify({"message": "Ubicación actualizada con éxito"}), 200

        elif request.method == 'DELETE':
            data = request.get_json()
            cursor.execute("DELETE FROM ubicaciones WHERE id_ubicacion = %s", (data['id_ubicacion'],))
            conn.commit()
            return jsonify({"message": "Ubicación eliminada con éxito"}), 200

    except Exception as e:
        print(f"Error en gestionar_ubicaciones: {e}")
        return jsonify({"error": str(e)}), 500
    finally:
        if cursor:
            cursor.close()
        if conn and conn.is_connected():
            conn.close()

# Ruta de la API para el resumen del dashboard
@app.route('/api/dashboard/summary', methods=['GET'])
def get_dashboard_summary():
    conn = None
    cursor = None
    try:
        conn = get_db_connection()
        cursor = conn.cursor(dictionary=True)

        cursor.execute("SELECT COUNT(*) AS total_activos FROM activos")
        total_activos = cursor.fetchone()['total_activos']
        
        cursor.execute("SELECT COUNT(*) AS activos_operativos FROM activos WHERE estado = 'Operativo'")
        activos_operativos = cursor.fetchone()['activos_operativos']

        cursor.execute("SELECT COUNT(*) AS activos_mantenimiento FROM activos WHERE estado = 'En mantenimiento'")
        activos_mantenimiento = cursor.fetchone()['activos_mantenimiento']

        cursor.execute("SELECT SUM(valor_adquisicion) AS valor_total FROM activos")
        valor_total = cursor.fetchone()['valor_total']

        summary = {
            'total_activos': total_activos,
            'activos_operativos': activos_operativos,
            'activos_mantenimiento': activos_mantenimiento,
            'valor_total': float(valor_total) if valor_total else 0.00
        }
        return jsonify(summary), 200

    except Exception as e:
        print(f"Error en get_dashboard_summary: {e}")
        return jsonify({"error": "Error al cargar el resumen del dashboard"}), 500
    finally:
        if cursor:
            cursor.close()
        if conn and conn.is_connected():
            conn.close()

if __name__ == '__main__':
    app.run(debug=True, port=8080)
