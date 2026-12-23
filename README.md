<p align="center"><img src="public/assets/logo.webp" width="220" alt="Falanther"></p>
<h1 align="center">Falanther · Respira antes de hacer clic</h1>
<p align="center"><img src="public/assets/mascota-feliz.webp" width="110" alt="Mascota de Falanther"></p>

Una extensión para Chrome y Opera que acompaña a personas adultas: pone una pausa amable entre el impulso y el clic. Sin anuncios, sin telemetría y sin vigilar a nadie.

![Aviso antes de pagar](docs/aviso-de-pago.png)

## Qué hace
| | |
|---|---|
| 🛒 **Compras** | Doble confirmación antes de pagar, consejos al entrar a tiendas y opción de esperar a mañana |
| 🎣 **Fraudes** | Lista pública de phishing, imitaciones de tus sitios de confianza, falsos virus y control remoto |
| 🌀 **Scroll** | Pausas al deslizar, límite diario y modo sin Shorts ni Reels |
| 🤖 **IA** | Avisa si encuentra etiquetas de IA y lee credenciales de contenido (C2PA) |
| 🔊 **Narrador** | Lee los avisos con voz aguda, según las voces de tu equipo |
| 🆘 **Ayuda** | Guía "Ya caí" y mensaje para preguntar a alguien de confianza |

## Instalar en 1 minuto
1. En [Releases](../../releases) descarga `falanther-v3.1-instalar.zip` y descomprímelo.
2. Abre `chrome://extensions` u `opera://extensions`.
3. Activa **Modo desarrollador**, pulsa **Cargar descomprimida** y elige la carpeta.

No borres esa carpeta: el navegador la usa. Para actualizar, reemplaza su contenido y pulsa recargar.

## Restricciones de la versión 3.1
- Es una versión temprana. Las pruebas automáticas usan páginas simuladas; puede fallar o avisar de más en sitios reales.
- **No es un antivirus** ni sustituye la protección del navegador. La lista no incluye todos los fraudes y la página puede empezar a cargar antes del aviso.
- **No detecta todo el contenido de IA**, solo señales declaradas. Muchas redes borran las credenciales.
- No ve botones de pago dentro de marcos de otros dominios.
- La voz depende del sistema; puede no sonar o no cambiar de tono.
- "Sin Shorts" y los adaptadores pueden romperse cuando los sitios cambien.
- Solo computadora (no móvil) y solo en español.
- El PIN no impide desinstalarla: no es control parental.

## Permisos y privacidad
Necesita leer las páginas para detectar riesgos; lo hace en tu equipo. Detalles en [PRIVACY.md](PRIVACY.md).

## Para desarrolladores
`npm install`, `npm test`, `npm run build` y carga `dist/`. Para colaborar, lee [CONTRIBUTING.md](CONTRIBUTING.md).

## Licencias
Código bajo [MIT](LICENSE). Recursos de terceros en [assets/CREDITS.md](assets/CREDITS.md).
