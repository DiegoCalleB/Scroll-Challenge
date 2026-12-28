# Scroll Challenge

El deporte de scroll definitivo: un juego de física, inercia y precisión en el que todo se juega con el dedo. 100 % local, sin cuentas y sin conexión.

**Jugar en el navegador: [scroll-challenge-web-production.up.railway.app](https://scroll-challenge-web-production.up.railway.app)** · También publicado en Google Play.

## Características (100 % local)

- **Modo Libre:** 1 swipe brutal para ver cuánta distancia alcanzas.
- **Sprint 15s:** Consigue la máxima distancia en 15 segundos sin "quemar" el sistema.
- **Objetivo:** Frena en el punto exacto (3 intentos).
- **Multijugador local:** Juega con hasta 20 amigos en el mismo dispositivo.
- **Rankings locales:** Tus récords se guardan en el navegador.
- **Modos extra:** golf y modo fiesta, con sus propias reglas y celebraciones.

## Stack

React + TypeScript + Vite · Capacitor (app Android) · Vitest para la lógica de juego (física, modos y récords), con suite ejecutada en cada cambio.

## Ejecución local

Requisitos: Node.js

1. Instalar dependencias: `npm install`
2. Ejecutar la app: `npm run dev`

## Estado

Publicado en Google Play (v1.3.0) y jugable en web. La app Android se genera con Capacitor desde este mismo código.
