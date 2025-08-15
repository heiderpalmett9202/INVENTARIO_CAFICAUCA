import mysql.connector

def conectar_db():
    """Conecta a la base de datos MySQL y devuelve la conexión y el cursor."""
    try:
        conn = mysql.connector.connect(
            host="localhost",
            user="root",
            password="123456",
            database="inventario_caficauca_completo"
        )
        return conn
    except mysql.connector.Error as err:
        print(f"Error al conectar a la base de datos: {err}")
        return None

def desconectar_db(conn, cursor):
    """Cierra la conexión y el cursor de la base de datos."""
    if cursor:
        cursor.close()
    if conn:
        conn.close()