# Limpieza y manejo de procesos Node.js en Windows

## 1. Detener todos los procesos Node.js

Abre PowerShell y ejecuta:

Get-Process -Name node | Stop-Process -Force

## 2. Verificar si el puerto 3000 está ocupado

netstat -ano | findstr :3000

Si ves una línea con LISTENING, anota el PID (última columna) y ejecuta:

Stop-Process -Id <PID> -Force

## 3. Iniciar el servidor en modo desarrollo

npm run dev

## 4. Iniciar el servidor en modo normal

npm start

---

Estos pasos aseguran que no queden procesos pegados y que el puerto esté libre antes de iniciar el servidor. Puedes guardar este archivo como referencia rápida.
