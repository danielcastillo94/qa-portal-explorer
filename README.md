# Explorador de portal (prueba express)

Captura el **HTML**, las **peticiones de red (HAR)** y un **trace** de un portal,
para generar casos de prueba automatizados después.

Usa el **Chrome que ya está instalado** (no descarga navegadores).

---

## Requisitos en la máquina con VPN

- **Node.js** instalado (LTS). Verifica con: `node --version`
- **Google Chrome** instalado.

## Pasos (Windows, PowerShell o CMD)

1. Copia esta carpeta a la máquina con VPN (al Escritorio, por ejemplo).
2. Abre una terminal **dentro de la carpeta**:
   ```
   cd %USERPROFILE%\Desktop\explorador-portal
   ```
3. Instala la dependencia (una sola vez):
   ```
   npm install
   ```
4. Ejecuta. **Modo manual** (recomendado para la primera prueba):
   ```
   node explore.js https://EL-PORTAL-AQUI manual
   ```
   - Se abre Chrome. **Haz login y navega** los flujos que quieras capturar.
   - Cuando termines, vuelve a la terminal y presiona **ENTER**.

   **Modo automático** (recorre solo, sin login):
   ```
   node explore.js https://EL-PORTAL-AQUI auto
   ```

## Resultado

Se crea una carpeta `captura-AAAA-MM-DD...` con:

- `network.har` — todas las peticiones (ábrelo en Chrome DevTools > Network > importar, o me lo pasas).
- `trace.zip` — DOM + screenshots. Para verlo: `npx playwright show-trace "trace.zip"`
- `paginas/*.html` — el HTML crudo de cada página visitada.

**Pásame esa carpeta** (o solo el `.har` y los `.html`) y con eso genero los casos de prueba.

---

### Nota de seguridad

- El script **no modifica datos**: en modo `auto` solo navega (GET), no envía formularios.
- Todo se guarda en **archivos locales**; la única red que toca es el portal objetivo.
- El `network.har` y el `trace.zip` **pueden contener tokens de sesión y datos sensibles**
  del ambiente. Trátalos con cuidado: no los subas a ningún lugar público.
