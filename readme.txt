# Archivo de ejemplo para la ejecucion del proyecto 
# Variables de entorno, crear archivo .env y completar con tus datos

# ID del grupo de WhatsApp (obligatorio)
# Obtén este ID cuando el bot esté en el grupo
GRUPO_ID=tu_id_del_grupo@g.us

# Horario de ejecución en formato cron
# Formato: minuto hora dia mes diaSemana
# Ejemplos:
# "0 9 * * *"   -> Todos los días a las 09:00
# "30 12 * * *" -> Todos los días a las 12:30
# "0 8 * * 1-5" -> Lunes a viernes a las 08:00
HORARIO_PROGRAMADO=30 7 * * *

# Días que se mantienen los logs antes de eliminarlos
DIAS_MANTENER_LOGS=30

# Modo depuración (true/false) - Muestra información adicional
DEBUG_MODE=false

-------------------------------------------------------------------
\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\
-------------------------------------------------------------------

# Formato del archivo .json donde esta la data de usuarios
[
  {
    "nombre": "Maria",
    "fecha": "03-07",
    "imagen": "./imagenes/maria.jpg"
  },
  {
    "nombre": "Juan",
    "fecha": "21-11",
    "imagen": "./imagenes/juan.jpg"
  }
]