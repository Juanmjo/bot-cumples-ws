require('dotenv').config();
const { Client, LocalAuth, MessageMedia } = require('whatsapp-web.js');
const qrcode = require('qrcode-terminal');
const cron = require('node-cron');
const fs = require('fs');
const path = require('path');

const client = new Client({
    authStrategy: new LocalAuth()
});

// Configurar carpeta para logs
const LOGS_DIR = path.join(__dirname, 'logs');

// Crear carpeta de logs si no existe
if (!fs.existsSync(LOGS_DIR)) {
    fs.mkdirSync(LOGS_DIR, { recursive: true });
    console.log('Carpeta de logs creada:', LOGS_DIR);
}

// Escanear QR
client.on('qr', qr => {
    qrcode.generate(qr, { small: true });
});

// Bot listo
client.on('ready', async () => {
    console.log('Bot de cumpleaños iniciado');
    console.log('Zona horaria:', Intl.DateTimeFormat().resolvedOptions().timeZone);
    console.log('Hora actual:', new Date().toLocaleString());
    console.log('Directorio de logs:', LOGS_DIR);
    console.log('Modo depuración:', process.env.DEBUG_MODE === 'true' ? 'Activado' : 'Desactivado');

    // Validar configuración
    if (!process.env.GRUPO_ID) {
        console.error('ERROR: GRUPO_ID no está configurado en el archivo .env');
        console.error('Por favor, configura el ID del grupo en el archivo .env');
        process.exit(1);
    }

    //console.log('Grupo configurado:', process.env.GRUPO_ID);
    
    // Mostrar grupos disponibles (solo para verificar)
    /*try {
        const chats = await client.getChats();
        console.log('\n Grupos disponibles:');
        chats.forEach(chat => {
            if (chat.isGroup) {
                console.log(`   ${chat.name} - ID: ${chat.id._serialized}`);
                if (chat.id._serialized === process.env.GRUPO_ID) {
                    console.log(`Este es el grupo configurado en .env`);
                }
            }
        });
        console.log('-----------------------\n');
    } catch (error) {
        console.error('Error al obtener grupos:', error);
    }*/

    // Configuración de horario desde .env o usar valor por defecto
    const HORARIO_PROGRAMADO = process.env.HORARIO_PROGRAMADO || "0 6 * * *";
    const DIAS_MANTENER_LOGS = parseInt(process.env.DIAS_MANTENER_LOGS) || 60;
    
    console.log(`Horario programado: ${HORARIO_PROGRAMADO}`);
    console.log(`Logs se mantienen por: ${DIAS_MANTENER_LOGS} días`);
    
    // Ejecutar una vez al iniciar
    console.log('Ejecutando verificación inicial...');
    await enviarFelicitaciones(process.env.GRUPO_ID);
    console.log('Verificación inicial completada');
    console.log('');
    
    // Programar la tarea con cron
    cron.schedule(HORARIO_PROGRAMADO, async () => {
        console.log('=========================================');
        console.log(`Ejecutando tarea programada: ${new Date().toLocaleString()}`);
        console.log('=========================================');
        
        try {
            await enviarFelicitaciones(process.env.GRUPO_ID);
            console.log('Tarea programada completada exitosamente');
        } catch (error) {
            console.error('Error en tarea programada:', error);
        }
        
        console.log('=========================================\n');
    }, {
        timezone: Intl.DateTimeFormat().resolvedOptions().timeZone
    });
    
    console.log(`Bot programado para ejecutarse con el horario: ${HORARIO_PROGRAMADO}`);
    console.log('El bot está funcionando en segundo plano...');
    console.log('Para detenerlo, presiona Ctrl + C\n');
});

// Función para limpiar logs antiguos (opcional)
async function limpiarLogsAntiguos(diasMantener = 30) {
    try {
        const archivos = fs.readdirSync(LOGS_DIR);
        const ahora = new Date();
        let eliminados = 0;
        
        for (const archivo of archivos) {
            if (archivo.startsWith('enviados_') && archivo.endsWith('.log')) {
                const rutaArchivo = path.join(LOGS_DIR, archivo);
                const stats = fs.statSync(rutaArchivo);
                const fechaModificacion = new Date(stats.mtime);
                const diferenciaDias = (ahora - fechaModificacion) / (1000 * 60 * 60 * 24);
                
                if (diferenciaDias > diasMantener) {
                    fs.unlinkSync(rutaArchivo);
                    eliminados++;
                    if (process.env.DEBUG_MODE === 'true') {
                        console.log(` Eliminado log antiguo: ${archivo}`);
                    }
                }
            }
        }
        
        if (eliminados > 0) {
            console.log(`Se eliminaron ${eliminados} logs antiguos (más de ${diasMantener} días)`);
        }
    } catch (error) {
        console.error('Error al limpiar logs antiguos:', error);
    }
}

// Función principal para enviar felicitaciones
async function enviarFelicitaciones(grupoId) {
    try {
        // Obtener fecha actual en formato DIA-MES
        const hoy = new Date();
        const fechaHoy = `${String(hoy.getDate()).padStart(2, '0')}-${String(hoy.getMonth() + 1).padStart(2, '0')}`;
        
        console.log(`Fecha de hoy (DD-MM): ${fechaHoy}`);
        if (process.env.DEBUG_MODE === 'true') {
            console.log('Fecha completa: ' + hoy.toLocaleString());
        }

        // Verificar archivo de cumpleaños
        if (!fs.existsSync('./cumples.json')) {
            console.error('Archivo cumples.json no encontrado');
            return;
        }

        const data = JSON.parse(fs.readFileSync('./cumples.json', 'utf8'));
        
        // Verificar si ya se ejecutó hoy (usando la carpeta de logs)
        const fechaLog = fechaHoy.replace(/-/g, '');
        const logFile = path.join(LOGS_DIR, `enviados_${fechaLog}.log`);
        
        let enviadosHoy = [];
        if (fs.existsSync(logFile)) {
            enviadosHoy = fs.readFileSync(logFile, 'utf8').split('\n').filter(n => n.trim());
        }

        let cumpleañeros = 0;

        // Procesar cada persona
        for (const persona of data) {
            if (persona.fecha === fechaHoy) {
                cumpleañeros++;
                
                // Evitar enviar duplicados
                if (enviadosHoy.includes(persona.nombre)) {
                    console.log(`Ya se envió felicitación a ${persona.nombre} hoy`);
                    continue;
                }

                console.log(`Felicitando a: ${persona.nombre}`);
                
                try {
                    const mensaje = `🎉 *Feliz cumpleaños ${persona.nombre}!* 🥳\n\nQue tengas un día increíble lleno de alegría y bendiciones 🎂\n\n✨ ¡Disfruta tu día especial! ✨`;

                    // Verificar si existe imagen
                    if (persona.imagen && fs.existsSync(persona.imagen)) {
                        const media = MessageMedia.fromFilePath(persona.imagen);
                        await client.sendMessage(grupoId, media, {
                            caption: mensaje
                        });
                        console.log(`Mensaje CON imagen enviado a ${persona.nombre}`);
                        if (process.env.DEBUG_MODE === 'true') {
                            console.log(`Imagen utilizada: ${persona.imagen}`);
                        }
                    } else {
                        // Mensaje detallado cuando no se encuentra la imagen
                        if (!persona.imagen) {
                            console.log(`   No se especificó ruta de imagen para ${persona.nombre}`);
                            console.log(`   Enviando solo mensaje de texto...`);
                        } else if (!fs.existsSync(persona.imagen)) {
                            console.log(`   Imagen NO encontrada: ${persona.imagen}`);
                            console.log(`   Enviando solo mensaje de texto como alternativa...`);
                            if (process.env.DEBUG_MODE === 'true') {
                                console.log(`   Sugerencia: Verifica que la ruta de la imagen sea correcta`);
                            }
                        }
                        
                        await client.sendMessage(grupoId, mensaje);
                        console.log(`   Mensaje de texto enviado a ${persona.nombre} `);
                    }
                    
                    // Registrar envío en la carpeta de logs
                    fs.appendFileSync(logFile, `${persona.nombre}\n`);
                    if (process.env.DEBUG_MODE === 'true') {
                        console.log(`   Registro guardado en: ${logFile}`);
                    }
                    
                    // Pausa entre mensajes para evitar saturación
                    await new Promise(resolve => setTimeout(resolve, 2000));
                    
                } catch (error) {
                    console.error(`Error al enviar mensaje a ${persona.nombre}:`, error.message);
                }
            }
        }

        if (cumpleañeros === 0) {
            console.log('No hay cumpleaños para hoy');
        } else {
            console.log(`Proceso completado - ${cumpleañeros} cumpleaños procesados`);
        }
        
        // Limpiar logs antiguos usando el valor de .env
        const DIAS_MANTENER = parseInt(process.env.DIAS_MANTENER_LOGS) || 30;
        await limpiarLogsAntiguos(DIAS_MANTENER);

    } catch (error) {
        console.error('Error en el proceso:', error);
    }
}

// Manejo de eventos y errores
client.on('disconnected', (reason) => {
    console.log('Cliente desconectado:', reason);
    console.log('Reiniciando en 5 segundos...');
    setTimeout(() => {
        client.initialize();
    }, 5000);
});

client.on('auth_failure', (msg) => {
    console.error('Error de autenticación:', msg);
});

process.on('unhandledRejection', (error) => {
    console.error('Error no manejado:', error);
});

// Iniciar cliente
client.initialize();